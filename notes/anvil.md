# The shot of the Anvil

Measured in the owner's recording of ARC Raiders (60 pictures a second, five shots at 29–47 s, all aimed), 2026-12-24. Nothing of the recording is in the project. H is the height of the picture; times count from the first picture of the fire.

| What | Measured | Ours |
|---|---|---|
| View goes up | 4.5–5.0° at once, 5.9° ±0.3 by 0.2 s, 0 to 0.25° aside | `kick` .103, `side` .003 |
| View afterwards | stays up, at least 1.28 s; the player pulls it down | `stay: true` in `GUNS`; needs player.js and engine.js to act on it |
| Shake | rolls ±0.55° at 14.5 Hz, gone by 0.3 s | `ring` in scene.js |
| Circle of the reticle | radius 0.9 % to 4.9 % of H at once, closed at 1.2 s | `RING`, `open` in recoil.js |
| Gun | level for 50 ms, top at 83 ms, about 75° ±10, stands to 0.25 s, half at 0.37 s, level at 0.62 s, no dip | `THROW` |
| Hammer | barrel nods 35–40° at 0.83–1.13 s, not with an empty cylinder | `COCK` |
| Length, grip to muzzle | about 0.32 m ±0.04 | `anvil()` in models.js, .33 |
| Fire | 50 ms ±8; white core 0.40 H, halo 0.65 H | `POWDER.fire`, `wide` |
| Smoke | thin veil for 0.3 s; a cloud 0.42 H wide at 2 s that hides 55–70 % in its middle, gone after 2.2–3.9 s | `veil`, `cloud` in powder.js |
| Where it strikes | grey dust 0.2 H wide for 0.6–1 s | `dust` |
| Case | flies to the right at about 3.5 m/s | scene.js |
| Reload | first round counted at 1.93 s, then one every 0.70 s, shut 0.2 s after the last; about 5.6 s from empty; loaded rounds are kept | `reload`, `rounds` |
| Sound | dry crack 0–14 ms, dip to 20 ms, boom, a flat echo to 0.7 s, gone by 2 s; the hit is heard 0.12–0.21 s after the shot | `course`, `tones` in sounds.json, `behind` in audio.js |

Not measured: a shot from the hip, crouched, the shortest time between two shots (the owner's fastest was 2.02 s, ours stays 1.5), the hit marker. The speed of the smoke is a rough guess.

The smoke is picture only: it hides nobody from anybody. The kick turns the aim, as recoil may; the shake and the push do not. Since 2026-12-25 the Stitcher, the enemies and the other player have a smaller ball of the same fire and throw more light around (`POWDER.small`; the owner did not notice their flashes); half the size when aiming, so that a burst does not hide the target. No smoke from them.
