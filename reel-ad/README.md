# Flora Boutique — Instagram Reel ad (1080×1920)

`flora-reel-v2.mp4` (27 s) is the current video: a turning stage in the logo's plum, clear products only. `flora-reel.mp4` is the first, dark version; its source is in the git history.

- `src/engine.ts` — the five scenes, cameras, cuts (Three.js); `src/glsl.ts` — plum studio, round stages, crystal twinkle, transitions.
- `src/index.tsx` — Remotion composition and all Arabic text with its timing.
- `tools/` — `stab.py`, `neck.py`, `boxes.py`, `lid.py`, `prep.py`, `watchmask.py` isolate and stabilise the products from the original footage; `audio.py` synthesises the sound design.

The original videos and the extracted product frames (`public/`) are not in the repository; the tools use the paths of the session they were written in.
