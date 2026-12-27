# Flora Boutique — Instagram Reel ad (1080×1920)

`flora-reel-v7.mp4` (36 s) is the current video: it opens on the crystal watch, then complete jewellery sets cut out of the shop's own photos (original pixels, only light added), on a turning stage before a very dark sculpted 3D flower, gliding to a rest at every piece, with glints placed on the real stones (`tools/stones.py`) and a barely audible veil with soft harp notes, no beat (`tools/audio.py`). `flora-reel-v6.mp4` (and `-pulse`), `flora-reel-v5.mp4`, `flora-reel-v4.mp4`, `flora-reel-v3.mp4`, `flora-reel-v2.mp4` and `flora-reel.mp4` are earlier versions; their sources are in the git history.

- `src/engine.ts` — the six scenes, cameras, cuts (Three.js); `src/glsl.ts` — plum studio, round stages, crystal twinkle, transitions.
- `src/index.tsx` — Remotion composition and all Arabic text with its timing.
- `tools/` — `stab.py`, `neck.py`, `boxes.py`, `lid.py`, `prep.py`, `watchmask.py`, `join.py`, `patch.py` isolate and stabilise the products from the original footage; `audio.py` synthesises the sound design.

The original videos and the extracted product frames (`public/`) are not in the repository; the tools use the paths of the session they were written in.
