# Figures from outside

- `detective.*`: "Free - Blonde-Bob Cyber Detective (Rigged)" by Nilo AI (NiloJoe on Sketchfab), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/),
  https://sketchfab.com/3d-models/free-blonde-bob-cyber-detective-rigged-14b7052dad544a529b6a0f6487558fd8 (downloaded 2026-12-24).
  Changed: moved into the rest pose of the game, scaled, hands taken off, only the colour texture kept (`tools/fit.mjs`); the coat made slimmer and its back painted lighter (`tools/coat.mjs`). Made with AI by its author.
- `astronaut.*`: "Dark Astronaut" by Charles Cloutier (Allastar on Sketchfab), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/),
  https://sketchfab.com/3d-models/dark-astronaut-1b2d325edc814d068e920add2ecc8a32 (downloaded 2026-12-25).
  Her helmet: "Sci fi Dome Helm" by infectedfury, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/),
  https://sketchfab.com/3d-models/sci-fi-dome-helm-25461fb372fe4ed0887fca7a1de20f01 (downloaded 2026-12-25).
  Changed: her own round helmet, head and hair taken off, the other helmet put on with a plain dark visor, everything red painted amber, no light of its own (`tools/dress.mjs`); hands taken off, moved into the rest pose of the game, scaled (`tools/fit.mjs`).
- `andromeda.*`: "T-34 'Andromeda' Robot" by Joe-Louis (Dikkiedik on Sketchfab), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/),
  https://sketchfab.com/3d-models/t-34-andromeda-robot-96f278b80cd34e6ca5722874c344d305 (downloaded 2026-12-25).
  Changed: joints added, relief and shade painted into the colours (`tools/dress.mjs`); hands taken off, moved into the rest pose of the game, scaled (`tools/fit.mjs`).

# Movement from outside

- `js/core/climbs.js` (`tools/climbs.mjs`), a body of 15 joints, scaled to ours; hands and feet are led to the real edge by `js/figure.js`:
  - `up`: the clip ClimbUp_1m_RM of the "Universal Animation Library 2" by Quaternius, [CC0](https://creativecommons.org/publicdomain/zero/1.0/), https://quaternius.com
  - `pull`: the clip Ledge Climb Up of Mesh2Motion, [CC0](https://creativecommons.org/publicdomain/zero/1.0/), https://github.com/Mesh2Motion/mesh2motion-app

- `js/strides.js`: "The 100STYLE Dataset" by Ian Mason, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), https://www.ianxmason.com/100style/
  (files from https://zenodo.org/records/8127870, downloaded 2026-12-24). Changed: the mean of the straight strides of Neutral, SwingShoulders and Proud running and of SwingShoulders walking,
  left and right alike, kept as a few waves for hips, shoulders and arms (`tools/moves.mjs`).

- The vault (`vault` in `js/core/climbs.js`): "0012_SpeedVault002" of the SFU Motion Capture Database (mocap.cs.sfu.ca), Simon Fraser University and National University of Singapore. Its terms: free for research, not for commercial products or resale.
