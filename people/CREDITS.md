# Figures from outside

- `detective.*`: "Free - Blonde-Bob Cyber Detective (Rigged)" by Nilo AI (NiloJoe on Sketchfab), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/),
  https://sketchfab.com/3d-models/free-blonde-bob-cyber-detective-rigged-14b7052dad544a529b6a0f6487558fd8 (downloaded 2026-12-24).
  Changed: moved into the rest pose of the game, scaled, hands taken off, only the colour texture kept (`tools/fit.mjs`); the coat made slimmer and its back painted lighter (`tools/coat.mjs`). Made with AI by its author.

# Movement from outside

- `js/core/climbs.js` (`tools/climbs.mjs`), a body of 15 joints, scaled to ours; hands and feet are led to the real edge by `js/figure.js`:
  - `up`: the clip ClimbUp_1m_RM of the "Universal Animation Library 2" by Quaternius, [CC0](https://creativecommons.org/publicdomain/zero/1.0/), https://quaternius.com
  - `pull`: the clip Ledge Climb Up of Mesh2Motion, [CC0](https://creativecommons.org/publicdomain/zero/1.0/), https://github.com/Mesh2Motion/mesh2motion-app

- `js/strides.js`: "The 100STYLE Dataset" by Ian Mason, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), https://www.ianxmason.com/100style/
  (files from https://zenodo.org/records/8127870, downloaded 2026-12-24). Changed: the mean of the straight strides of Neutral, WiggleHips, Proud and Elated running,
  left and right alike, kept as a few waves for hips, shoulders and arms (`tools/moves.mjs`).
