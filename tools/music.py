#!/usr/bin/env python3
"""The music of the game, made by Lyria 4 of the Gemini API ($0.10 a request) and cut into loops here.

  python3 tools/music.py ask NAME          make the take NAME of tools/music.json (skips one that is there; the game never needs this)
  VENV/python tools/music.py look NAME BPM its tempo and how level it is; VENV: any Python with numpy
  VENV/python tools/music.py cut           all loops of tools/music.json into sounds/music/*.ogg

A take: {"prompt": …} or {"from": another take, "prompt": what to change}. Takes stay in .music/ (not in git). The key comes from .env (.env.example)."""
import base64, json, os, subprocess, sys, urllib.error, urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
RAW, BOOK, OUT = ROOT / ".music", ROOT / "tools/music.json", ROOT / "sounds/music"
URL, MOST = "https://generativelanguage.googleapis.com/v1beta/interactions", 15   # MOST: requests in all, a guard for the purse


def key():
    if os.environ.get("GEMINI_API_KEY"):
        return os.environ["GEMINI_API_KEY"]
    for line in (ROOT / ".env").read_text().splitlines():
        if line.startswith("GEMINI_API_KEY="):
            return line.split("=", 1)[1].strip().strip("'\"")
    sys.exit("no GEMINI_API_KEY in .env")


def ask(name):
    take, wav, note = json.loads(BOOK.read_text())["takes"][name], RAW / f"{name}.wav", RAW / f"{name}.json"
    RAW.mkdir(exist_ok=True)
    if wav.exists():
        return print(name, "is there")
    count = RAW / "requests"
    n = int(count.read_text()) if count.exists() else 0
    if n >= MOST:
        sys.exit(f"{n} requests made, the limit is {MOST}")
    body = {"model": "lyria-4", "input": take["prompt"], "response_format": {"type": "audio", "mime_type": "audio/wav"}}
    if "from" in take:
        body["previous_interaction_id"] = json.loads((RAW / f"{take['from']}.json").read_text())["id"]
    q = urllib.request.Request(URL, json.dumps(body).encode(), {"x-goog-api-key": key(), "Content-Type": "application/json", "Api-Revision": "2026-05-20"})
    count.write_text(str(n + 1))
    try:
        with urllib.request.urlopen(q, timeout=400) as r:
            answer = json.load(r)
    except urllib.error.HTTPError as e:
        sys.exit(f"{name}: {e.code} {e.read().decode()[:600]}")
    parts = [c for s in answer.get("steps", []) if s.get("type") == "model_output" for c in s.get("content", [])]
    sound = [c for c in parts if c.get("type") == "audio"]
    if not sound:
        sys.exit(f"{name}: no sound came: {json.dumps(answer)[:600]}")
    wav.write_bytes(base64.b64decode(sound[-1]["data"]))
    note.write_text(json.dumps({"id": answer["id"], "text": [c.get("text") for c in parts if c.get("type") == "text"]}, indent=1))
    print(name, f"{wav.stat().st_size / 1e6:.1f} MB, request {n + 1} of {MOST}")


LEVEL, EDGE = .1, .2   # how loud a loop is in the mean; seconds of itself it carries on both ends (EDGE of js/samples.js), so that no codec is heard at the seam


def load(name):
    import wave
    import numpy as np
    with wave.open(str(RAW / f"{name}.wav")) as w:
        return np.frombuffer(w.readframes(w.getnframes()), "<i2").reshape(-1, w.getnchannels()).astype(float) / 32768, w.getframerate()


def flux(a, rate, hop=480, n=2048):
    """how much new sound starts, a hundred times a second"""
    import numpy as np
    m, win = a.mean(1), np.hanning(n)
    s = np.log1p(50 * np.stack([np.abs(np.fft.rfft(m[i:i + n] * win)) for i in range(0, len(m) - n, hop)]))
    return np.maximum(np.diff(s, axis=0), 0).sum(1)


def look(name, bpm):
    import numpy as np
    a, rate = load(name)
    f = flux(a, rate)
    f, t, best = f - f.mean(), np.arange(len(f)) / (rate / 480), []
    for b in np.arange(bpm - 6, bpm + 6, .02):
        best.append((abs(np.exp(-2j * np.pi * t * b / 60) @ f), b))
    n = int(240 / bpm * rate)
    print(name, f"{len(a) / rate:.1f} s, tempo {max(best)[1]:.2f}, dB a bar:", *[round(20 * np.log10(np.sqrt((a[i:i + n] ** 2).mean()) + 1e-6)) for i in range(0, len(a) - n, n)])


def cut():
    import numpy as np
    OUT.mkdir(parents=True, exist_ok=True)
    for name, q in json.loads(BOOK.read_text())["loops"].items():
        a, rate = load(q["take"])
        bar = round(240 / q["bpm"] * rate)
        early = round(.04 * rate) if q["fade"] < 1 else 0   # the seam lies just before a beat, never on it
        s, n, x = q["start"] * bar - early, q["bars"] * bar, round(q["fade"] * rate)
        if q.get("low"):
            spec, f = np.fft.rfft(a, axis=0), np.fft.rfftfreq(len(a), 1 / rate)
            a = np.fft.irfft(spec / np.sqrt(1 + (f[:, None] / q["low"]) ** 8), len(a), axis=0)
        if q.get("soft"):   # whatever starts suddenly is ducked under: in a quiet place a knock would pass for an enemy
            f = flux(a, rate)
            g = np.ones(len(a))
            for i in np.flatnonzero(f > np.median(f) + 5 * np.std(f)):
                m, w = i * 480 + 1500, round(.35 * rate)
                k = np.arange(max(0, m - w), min(len(a), m + w))
                g[k] = np.minimum(g[k], .12 + .88 * np.sin((k - m) / w * np.pi / 2) ** 2)
            a = a * g[:, None]
        loop = a[s:s + n].copy()
        up = np.sin(np.linspace(0, np.pi / 2, x))[:, None]   # what would have come next fades out over the beginning
        loop[:x] = loop[:x] * up + a[s + n:s + n + x] * up[::-1]
        loop = np.roll(loop, -early, axis=0)                 # and the loop itself begins on the beat
        loop *= LEVEL / np.sqrt((loop ** 2).mean())
        e = round(EDGE * rate)
        full = np.concatenate([loop[-e:], loop, loop[:e]])
        raw = np.clip(full, -1, 1).astype("<f4").tobytes()
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(rate), "-ac", "2", "-i", "-", "-map_metadata", "-1", "-metadata", "comment=Made with Lyria 4 (Google), cut by tools/music.py", "-c:a", "libopus", "-b:a", "112k", str(OUT / f"{name}.ogg")], input=raw, check=True)
        k = np.abs(loop[1:] - loop[:-1]).max(1)
        print(f"{name}: {n / rate:.1f} s, peak {np.abs(loop).max():.2f}, step at the seam {np.abs(loop[0] - loop[-1]).max():.4f} (99.9 % of all: {np.quantile(k, .999):.4f}), {(OUT / f'{name}.ogg').stat().st_size / 1e6:.2f} MB")


if __name__ == "__main__":
    what, *rest = sys.argv[1:] or ["help"]
    if what == "ask" and rest:
        for n in rest:
            ask(n)
    elif what == "look" and len(rest) == 2:
        look(rest[0], float(rest[1]))
    elif what == "cut":
        cut()
    else:
        print(__doc__)
