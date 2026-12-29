# Life-skill cartoons (Watch & Learn)

Six short cartoons for `/watch/`, made entirely offline with our own drawings and open-source voices.

| File | What it does |
|---|---|
| `script.mjs` | The cartoons: scenes, who stands where, poses, moods, props, step cards and every spoken line |
| `narrate.py` | Records each line with Kokoro (Apache-2.0), raises children's voices a little, evens out loudness, and saves a mouth-movement track |
| `engine.jsx` | Draws any moment of a cartoon in SVG (characters, lip-sync, blinking, walking, camera moves, props, effects) |
| `render.cjs` | Steps the engine frame by frame in headless Chromium and makes the MP4, captions (VTT) and thumbnail |

Characters and names are made up: Sagana, Sam, Quizzy (the Avianaa robot) and Mom.

```bash
W=/tmp/cartoons            # any work folder
node content-tools/cartoons/export-script.mjs > $W/script.json
python content-tools/cartoons/narrate.py $W/script.json $W/audio --model kokoro-v1.0.onnx --voices voices-v1.0.bin
node content-tools/cartoons/render.cjs --work $W --out public/watch      # add --only hands to make one
```

`render.cjs --stills beats` saves one frame per scene for checking, and `--posters` only remakes thumbnails.
Use `CHROME=/path/to/chrome` if Playwright's own browser is missing.
Quiz questions, steps and "Try it today" tips live in `src/content/cartoons.ts`; update `duration` there if a video's length changes.
