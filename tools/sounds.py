"""Makes the recorded-like sounds in ../sounds with Stable Audio 3 (small-sfx), which runs on this Mac.

The model lives outside the project, in ~/.local/share/stable-audio-3 (its GitHub repository, a .venv in
optimized/mlx, the weights in weights/). Run this with its Python:

    PY=~/.local/share/stable-audio-3/optimized/mlx/.venv/bin/python
    $PY tools/sounds.py takes DIR [name ...]    several takes of every sound as WAV, with measurements
    $PY tools/sounds.py make  [name ...]        the chosen takes, cut and levelled, into ../sounds

sounds.json says everything: what is asked for, which seeds were chosen, how they are cut. The same seed gives the same take.
A gunshot is layered (`layers`): a dry hit near by, the echo of a hall, a thump of lows; they start together, in stereo.
A pick is then one seed per layer. A layer may start later (`at`, seconds), lose its lows (`above`, Hz), be bent by `eq` (points of [Hz, dB]) and be cut short (`shape`,
points of [seconds, dB]). Then the whole can be bent to numbers measured elsewhere: `tones` says how loud every one of BANDS is in a
stretch of time, `course` how loud the whole is at a time, in dB. The Anvil gets those of notes/anvil.md that way.
"""
import json
import math
import os
import sys
from pathlib import Path

HOME = Path.home() / ".local/share/stable-audio-3"
os.environ.setdefault("HF_HOME", str(HOME / "weights"))
os.environ.setdefault("HF_HUB_DISABLE_TELEMETRY", "1")
sys.path[:0] = [str(HOME / "optimized/mlx"), str(HOME / "optimized/mlx/scripts")]
import numpy as np  # noqa: E402

RATE = 44100
OUT = Path(__file__).resolve().parent.parent / "sounds"
RECIPES = json.loads((Path(__file__).resolve().parent / "sounds.json").read_text())


class Model:
    """One load for many takes; the steps are those of scripts/sa3_mlx.py."""

    def __init__(self):
        import mlx.core as mx
        import sa3_mlx as sa
        self.mx, self.sa, self.dits = mx, sa, {}
        self.ckpt = str(sa.ensure_local(sa.DIT_CHOICES["sm-sfx"]["ckpt"]))
        self.text = sa.T5Gemma.from_npz(str(sa.ensure_local(sa.T5GEMMA_NPZ_REL)))
        self.pad, self.secs = sa.load_conditioner_from_npz(self.ckpt, prefix="cond.")
        self.decoder, self.chunks, (self.chunk, self.over) = sa.load_decoder("same-s", mx.float32)

    def take(self, prompt, seconds, seed, steps=8):
        mx, sa, half = self.mx, self.sa, self.mx.float16
        frames = math.ceil(seconds * RATE / sa.SAMPLES_PER_LATENT)
        frames += frames % 2
        if frames not in self.dits:
            self.dits[frames] = sa.load_dit("sm-sfx", T_lat=frames, dtype=half)[0]
        words, mask = self.text.encode([prompt], max_len=256)
        length = self.secs(seconds).astype(half)
        cross = mx.concatenate([sa.apply_prompt_padding(words.astype(half), mask, self.pad.astype(half)), length], axis=1)
        noise = mx.random.normal((1, 256, frames), dtype=half, key=mx.random.key(seed))
        sigmas = sa.build_pingpong_schedule(steps, sigma_max=1.0, use_logsnr_shift=True)
        latents = sa.sample_flow_pingpong(lambda x, t: self.dits[frames](x, t, cross, length[:, 0, :], local_add_cond=None),
                                          noise, sigmas, seed=seed + 1)
        return self.sound(latents)[:, :int(seconds * RATE)]

    def sound(self, latents):
        z = latents.astype(self.mx.float32)
        long = z.shape[-1] > self.chunk + 2 * self.over
        patches = self.chunks(self.decoder, z, self.chunk, self.over) if long else self.decoder(z)
        return np.array(self.sa.patched_decode(patches, patch_size=256, channels=2).astype(self.mx.float32))[0]


def envelope(x, ms=1.0):
    n = max(1, int(RATE * ms / 1000))
    k = len(x) // n
    return np.sqrt((x[:k * n].reshape(k, n) ** 2).mean(1) + 1e-12)


def onset(x):
    """First sample that reaches a tenth of the peak, a little before it."""
    return max(0, int(np.argmax(np.abs(x) > np.abs(x).max() * .1)) - int(.0007 * RATE))


def measure(x):
    """What can be read off a take without ears: how fast it hits, how long it rings, how much is low, how many hits there are."""
    x = x / (np.abs(x).max() + 1e-9)
    s = onset(x)
    e = envelope(x[s:])
    peak = int(np.argmax(e))
    rest = np.nonzero(e > e.max() * .03)[0]
    spec = np.abs(np.fft.rfft(x[s:s + RATE // 2])) ** 2
    f = np.fft.rfftfreq(len(x[s:s + RATE // 2]), 1 / RATE)
    slow = envelope(x[s:], 20)
    hits = 1 + int(sum(slow[i] > .35 * slow.max() and slow[i] > 2.2 * slow[max(0, i - 3):i].min() for i in range(3, len(slow))))
    return {"start": round(s / RATE, 3), "rise_ms": peak, "ring": round(rest[-1] / 1000, 2), "hits": hits,
            "low": round(float(spec[f < 200].sum() / spec.sum()), 2), "high": round(float(spec[f > 2500].sum() / spec.sum()), 2)}


def save(path, x):
    import soundfile
    path.parent.mkdir(parents=True, exist_ok=True)
    soundfile.write(str(path), x.T if x.ndim > 1 else x, RATE, subtype="PCM_16")


def loudness(x):
    """Of its strongest 50 ms; both channels together."""
    x = np.sqrt((np.atleast_2d(x) ** 2).mean(0))
    return envelope(x, 50).max() if len(x) > RATE // 10 else envelope(x, 10).max()


def below(x, top):
    """Only what is lower than `top` Hz."""
    f = np.fft.rfftfreq(x.shape[-1], 1 / RATE)
    return np.fft.irfft(np.fft.rfft(x) / (1 + (f / top) ** 4), x.shape[-1])


def stack(takes, r):
    """The layers of one shot on top of each other, each from its own hit on."""
    n = int(r["length"] * RATE)
    out = np.zeros((2, n))
    for x, layer in zip(takes, r["layers"]):
        x = tilted(x, layer["eq"]) if "eq" in layer else x
        x = x[:, onset(x.mean(0)):][:, :n].copy()
        x = below(x, layer["below"]) if "below" in layer else x
        x = x - below(x, layer["above"]) if "above" in layer else x
        x = x * layer["gain"] / loudness(x)
        x = x * curve(layer["shape"], x.shape[1]) if "shape" in layer else x
        s = int(layer.get("at", 0) * RATE)
        out[:, s:s + x.shape[1]] += x[:, :n - s]
    out = toned(out, r["tones"]) if "tones" in r else out
    return bent(out, r["course"]) if "course" in r else out


def tilted(x, points):
    """Points of [Hz, dB]: takes away or lifts what lies there, evenly between them."""
    f, (hz, db) = np.fft.rfftfreq(x.shape[-1], 1 / RATE), zip(*points)
    return np.fft.irfft(np.fft.rfft(x) * 10 ** (np.interp(np.log(np.maximum(f, 1)), np.log(hz), db) / 20), x.shape[-1])


def curve(points, n):
    """Points of [seconds, dB] as a factor for every sample."""
    t, db = zip(*points)
    return 10 ** (np.interp(np.arange(n) / RATE, t, db) / 20)


BANDS = [20, 80, 200, 500, 1200, 3000, 7000, 16000]


def toned(x, stretches):
    """Every stretch [from, to, dB of every band] gets these shares of its loudness; two neighbours are blended over 10 ms."""
    n, out = x.shape[1], np.zeros_like(x)
    f = np.fft.rfftfreq(n, 1 / RATE)
    mids = [math.log(math.sqrt(a * b)) for a, b in zip(BANDS, BANDS[1:])]
    for i, (a, b, want) in enumerate(stretches):
        part = x[:, int(a * RATE):int(b * RATE)].mean(0)
        power, g = np.abs(np.fft.rfft(part * np.hanning(len(part)))) ** 2, np.fft.rfftfreq(len(part), 1 / RATE)
        have = np.array([power[(g >= p) & (g < q)].sum() + 1e-12 for p, q in zip(BANDS, BANDS[1:])])
        gain = np.clip(np.array(want) - 10 * np.log10(have / have.sum()), -18, 18)
        y = np.fft.irfft(np.fft.rfft(x) * 10 ** (np.interp(np.log(np.maximum(f, 1)), mids, gain) / 20), n)
        t, last = np.arange(n) / RATE, i == len(stretches) - 1
        out += y * (np.clip((t - a) / .01 + .5, 0, 1) if i else 1) * (1 if last else np.clip((b - t) / .01 + .5, 0, 1))
    return out


def bent(x, points):
    """Its own loudness evened out and the asked one put in its place: in steps of 5 ms at the start, of 40 ms after .1 s."""
    edges = np.concatenate([np.arange(0, .1, .005), np.arange(.1, x.shape[1] / RATE, .04)])
    mids, gain = (edges[:-1] + edges[1:]) / 2, []
    for a, b, m in zip(edges, edges[1:], mids):
        have = 10 * np.log10((x[:, int(a * RATE):int(b * RATE)] ** 2).mean() + 1e-10)
        gain.append(np.clip(np.interp(m, *zip(*points)) - have, -40, 40))
    return x * 10 ** (np.interp(np.arange(x.shape[1]) / RATE, mids, gain) / 20)


def cut(x, r):
    """From the hit on, faded out and brought to the level the recipe asks for. Layers stay stereo, the rest is mono."""
    if r.get("loop"):
        x = x.mean(0)
        over, n = int(1.5 * RATE), int(r["loop"] * RATE)
        s = int(r.get("from", .5) * RATE)
        x = x[s:s + n + over].copy()
        ramp = np.sin(np.linspace(0, np.pi / 2, over))
        x[:over] = x[:over] * ramp + x[n:n + over] * ramp[::-1]
        x = x[:n]
        x = np.concatenate([x[-RATE // 5:], x, x[:RATE // 5]])        # .2 s more on both sides: the player loops inside
    else:
        if "layers" not in r:
            x = x.mean(0)
            x = x - below(x, r["above"]) if "above" in r else x         # a rustle without the rumble under it
            x = x[onset(x):][:int(r["length"] * RATE)].copy()
        n = min(x.shape[-1], int(r.get("fade", .25) * RATE))
        x[..., -n:] *= np.linspace(1, 0, n) ** 2
        x[..., :16] *= np.linspace(0, 1, 16)
    x = x.mean(0) if r.get("mono") else x                               # what has a place in the game gets its two ears there
    x = x * r.get("level", .2) / loudness(x)
    top = np.abs(x).max()
    if top > .98:                                                       # rounds the peaks off instead of cutting them
        x = np.tanh(x * 1.2) / np.tanh(max(1.2, top * 1.2)) * .98
    return x


def main():
    what, args = sys.argv[1], sys.argv[2:]
    model = Model()
    if what == "takes":
        out, names = Path(args[0]), args[1:] or list(RECIPES)
        for name in names:
            r = RECIPES[name]
            for i, layer in enumerate(r.get("layers", [r]), 1):
                for seed in range(1, r.get("takes", 10) + 1):
                    x = model.take(layer["prompt"], layer["seconds"], seed)
                    title = f"{name}-layer{i}-{seed}" if "layers" in r else f"{name}-{seed}"
                    save(out / f"{title}.wav", x)
                    print(title, json.dumps(measure(x.mean(0))), flush=True)
    elif what == "make":
        for name in args or list(RECIPES):
            r = RECIPES[name]
            for i, pick in enumerate(r["picks"], 1):
                if "layers" in r:
                    x = cut(stack([model.take(q["prompt"], q["seconds"], seed) for q, seed in zip(r["layers"], pick)], r), r)
                else:
                    x = cut(model.take(r["prompt"], r["seconds"], pick), r)
                path = OUT / f"{name}-{i}.flac"
                save(path, x)
                print(path.name, round(x.shape[-1] / RATE, 2), "s", path.stat().st_size // 1024, "KB", flush=True)


if __name__ == "__main__":
    main()
