# Life-skill cartoons (Superpower Academy videos)

One short cartoon for every Superpower Academy power (`/powers/`), made entirely offline with our own drawings and open-source voices. Each video's id is its power id.

| File | What it does |
|---|---|
| `script.mjs` | Voices, and the first five cartoons (hands, road, money, sorry, teeth): scenes, who stands where, poses, moods, props, step cards and every spoken line |
| `powers-a.mjs`, `powers-b.mjs` | The other seventeen cartoons, one per power, in the same format |
| `narrate.py` | Records each line with Kokoro (Apache-2.0), raises children's voices a little, evens out loudness, and saves a mouth-movement track |
| `engine.jsx` | Draws any moment of a cartoon in SVG (characters, lip-sync, blinking, walking, camera moves, props, effects) |
| `render.cjs` | Steps the engine frame by frame in headless Chromium and makes the MP4, captions (VTT) and thumbnail |

Characters and names are made up: Sagana, Sam, Quizzy (the Avianaa robot), Mom, Dad, Grandpa, Auntie, Ms. Rivera, a store helper, a grown-up at the park, and kids Leo, Maya and Max.
When a beat moves to a new place (`bg`), only the people it names are there and no props carry over.
Objects can be placed anywhere with `props: { name: { kind, x, y, s, pop, front } }`; see `THINGS` in `engine.jsx`.

```bash
W=/tmp/cartoons            # any work folder
node content-tools/cartoons/export-script.mjs > $W/script.json
python content-tools/cartoons/narrate.py $W/script.json $W/audio --model kokoro-v1.0.onnx --voices voices-v1.0.bin
node content-tools/cartoons/render.cjs --work $W --out public/videos     # add --only calm-turtle to make one
```

`render.cjs --stills beats` saves one frame per scene for checking, and `--posters` only remakes thumbnails.
Use `CHROME=/path/to/chrome` if Playwright's own browser is missing.
The quick-check questions, "Remember" points and missions live with each power in `src/content/powers/`.
Rendering also rewrites `src/content/powers/videos.ts` with each video's length.
