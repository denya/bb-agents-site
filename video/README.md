# The film

27 seconds, 30 fps, in two cuts: wide (1920×1080) and tall (1080×1350, phones).
It is not a screen recording. The page mounts the plugin's own chat and agent
list (version 0.11.4) with made-up data and draws every frame at its exact time.

| File | What it is |
|---|---|
| `story.ts` | The made-up team, the question, the replies and the answer |
| `sdk.tsx` | A stand-in for the BB plugin SDK: it answers from `story.ts` |
| `stage.tsx`, `film.html` | The page with the plugin's components and the film clock |
| `film.js` | The cut: titles, camera, pointer, end card. `seek(t)` draws second `t` |
| `sound.py` | Synthesised sound |
| `build.sh`, `encode.sh` | Bundle the page; turn frames and sound into `src/v` and `src/f` |

To make it again:

1. `PLUGIN=<bb-plugin-agents checkout with node_modules and dist> BB_CSS=<BB app stylesheet> OUT=<folder> ./build.sh`
2. Serve `OUT` locally and open `film.html` (wide) or `film.html#tall` in headless Chrome.
   Call `start()`, then for frame `i` from 0 to 809 `await seek(i / 30)` and save a
   screenshot as `FRAMES/wide/%04d.jpg` or `FRAMES/tall/%04d.jpg`.
3. `uv run sound.py FRAMES/sound.wav`, then `FRAMES=<folder> ./encode.sh`.
