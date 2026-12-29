# Little Learners (ages 3–10)

Phaser 3 + TypeScript + Vite learning games, served by the Avianaa site at **/little-learners/**
and linked from the site header.

- The page opens with an age picker in the middle of the screen: **Little (3–5)** or **Big (6–10)**.
  After that the games appear, with a "Change age" button.
- Little explorers play as the boy explorer. Big explorers (6–10) choose **boy or girl** and type their **name**
  (kept only on this device). The girl explorer has a high ponytail and a lavender sweater; her round portrait is
  `src/assets/girl-avatar.webp`. The name is shown on the home screen and the Meadow, and the voice cheers them on
  by name ("Level up, Aviana!").
- Seven games: Magic Meadow, Bubble Letters, Apple Orchard, Memory Match, Spell It, Shape Patterns and Tick Tock Time,
  plus **Brave Heart Theater** and **Clue Club** (20 voiced detective cases) for Big explorers only.
- **Brave Heart Theater** (Big, 6–10): sixteen short stories about feelings and good choices, each one a **narrated
  video** with real human-style voices: a narrator plus one voice per character (Sam, Gigi the Goat, Dot the Duck, Dad…).
  The videos star made-up characters only: the hero is **Sagana** (she/her), never the child's own name.
  - Each story has two parts. Part 1 stops at the choice ("What should Sagana do?"). The child picks an answer and hears
    why it is or isn't a good choice; a poor choice is gently explained and they try again; the good choice plays part 2.
    Then comes a lesson to remember and a practice game on the stage.
  - The player (`src/film/player.ts`, `film.css`) is an HTML screen over the sleeping canvas: play/pause (tap the
    picture, Space or K), back 5 s and ←/→, a scrubber, large captions (CC or C, on by default and remembered), full screen
    (F; on iPhone the video's own full screen with its captions), ✕ or Esc back to the stories, and number keys for the
    choice. The background music is silenced while a video plays. If a browser can't play the video, the story is acted
    out live on the stage instead (the animated version below, which uses the player's own name).
  - The videos are in `public/stories/` (about 1 MB a story: `<id>-1.mp4`, `<id>-2.mp4`, `.vtt` captions, a `.jpg`
    poster and `<id>-why-<n>.mp3` for each choice). They are made offline from the story data by `tools/film`, with no
    online service and nothing sent anywhere:
    1. `npx vite-node little-learners/tools/film/print-script.ts > WORK/script.json`: the narration script
       (`tools/film/script.ts` splits each line into narration and quotes and picks who is speaking).
    2. `python little-learners/tools/film/narrate.py WORK/script.json WORK/audio --model kokoro-v1.0.onnx --voices voices-v1.0.bin`
       records the voices with [Kokoro](https://github.com/thewh1teagle/kokoro-onnx), an open-source (Apache-2.0)
       speech model that runs on the computer (`pip install kokoro-onnx soundfile`).
    3. Build and serve the site, then `node little-learners/tools/film/render.cjs --url http://localhost:4173/little-learners/ --work WORK --out little-learners/public/stories`
       (add `--only tower,swim` for some stories). It opens the Theater in film mode in headless Chromium, steps the game
       one frame at a time in time with the voices (so the animation is smooth and matches the words), and ffmpeg makes
       the MP4 (H.264, 960×540) and the choice sounds. Set `CHROME=/path/to/chrome` to use an installed Chrome.
  - Tests: `tests/unit/brave-heart-film.test.ts` (made-up names only, every quote in the right voice, captions match the
    words) and `tests/e2e/brave-heart-film.spec.ts` (files present, choice → part 2 → lesson, keyboard, small screens).
  - The **animated version** (the fallback, and `startEpisode(i, true)` in tests): the player's own explorer and the
    meadow animals on a little curtain stage, with spoken narration and captions (pause, replay, skip).
  - The Tumbling Tower (anger: Stop · Breathe · Think · Talk), The Rainy Picnic (staying flexible: big or little problem?),
    Wait for It! (self-control: first wait, then treat), Whole Body Listening (respect), The Big Race (being a good sport),
    Oops, I'm Sorry (honesty), Tricky Shoelaces (never give up: "I can't do it… yet!"), The New Friend (kindness),
    Screen Time Stop (self-discipline), Brave First Swim (worry and courage).
  - Practice games: press-and-hold balloon breathing, "big problem or little problem?", red light / green light
    (waiting for green), and quick "which is the respectful / honest / growth-mindset choice?" questions.
  - The stories are plain data in `src/stories.ts`; `{N}` and `{he}`/`{his}`/`{him}`/`{self}` are filled with the player's
    name and explorer.
- **Clue Club** (Big, 6–10; written for ages 8–12): voiced detective cases. Each case is one illustrated scene, a bold
  question ("Who ate the cookies?", "Who broke the vase?") and 4–5 numbered suspects. One small detail in the picture (or,
  in the top tier, a logic rule) gives the culprit away; the others are innocent, often with a tempting red herring.
  - **20 cases in four tiers** that open one after another: **Rookie** (one big clue: crumbs, a puddle, blue paint,
    muddy paws, shin guards), **Detective** (small details: a hamster in a hood, a bite mark with a gap, pollen, one lost
    mitten, an upside-down book), **Master** (several clues that must all match, and stories that don't fit the picture)
    and **Mastermind** (logic: "Only ONE of them is telling the truth", "X is lying", stories checked against the picture,
    and in the last two cases the picture and the statements are both needed). Kid-safe stories only; all art is original
    SVG drawn in code, and every name is made up.
  - **The case film**: each case opens with a start card, "▶ Play the case" (13–33 seconds) or "Skip, I'll just look".
    The film plays over the picture: Chief Hart (the host) sets the scene, each suspect gives their alibi in their own
    human-style voice, and the camera glides to whoever is talking (or to the clue in the room), with large captions under
    the picture. Pause (button, tap the picture, Space or K), Skip, and "Replay the case" any time. Once a child plays a
    film, later films start by themselves and the hints, wrong-guess reasons and the reveal are spoken too; if they skip,
    everything stays as text. The background music is silenced while a voice speaks. Reduced motion: no camera moves.
  - **Answer cards** under the picture: a small face, the suspect's number and name, and their own words. On statement
    cases a "Note" button marks each statement ✓ True / ✗ False, like a detective's notebook.
  - Loop: watch, look (🔍 magnifier), read the free 💡 hint if needed, pick a suspect (card, picture or number key) and
    press **Accuse**. A wrong guess rules that suspect out with a specific reason. After two misses "Show me the answer" is
    offered. A right accusation: the culprit owns up, then **Prove it!** asks which of three clues proves it (keys 1–3).
    The reveal dims the picture and spotlights each clue with a label, explains it, and on statement cases shows which
    statements were true.
  - Stars: 3 first try, 2 after one miss, 1 after two misses or "Show me" (60 in all). The first solve counts saved misses
    (leaving and coming back does not reset them); replays can raise the best stars but never lower them. Proving it on the
    first try earns a 🔎 seal on the level map.
  - It is an HTML screen over the canvas (real buttons, keyboard and screen readers, with "Describe the picture and read
    the case": every visible clue and the whole case script as text), opened from its card in the catalog. Links:
    `/little-learners/#clue-club` (level map) and `#clue-club/level-1` … `level-20`; a locked level or an old
    `#clue-club/case-N` link opens the map. Direct links, refresh and browser Back work. While it is open the Phaser loop
    sleeps and its keyboard is off. A direct link can't play sound before a tap, so the start card waits for one.
  - Files: `src/clue/people.ts` (characters and dogs drawn from a description; every visible detail is a named feature),
    `src/clue/rooms.ts` (rooms and clue props), `src/clue/levels.ts` (the 20 levels; `solve()` works the answer out from
    the features, the story checks and the logic rule, so a level can't ship with two culprits), `src/clue/story.ts` (the
    case films, culprit replies and "Prove it!" clues), `src/clue/voice.ts` (plays the clips), `src/clue/scene.ts`,
    `src/clue/progress.ts` (saved record `avianaa-clue-club-v2`: misses, "Show me", best stars, proof seal per level),
    `src/clue/app.ts` and `clue.css` (the screen).
  - **Voices** are recorded offline with Kokoro (the same open-source model as the Theater; nothing is sent anywhere) into
    `public/clue/<level>/` (about 9 MB of small MP3s), with `src/clue/voice-lengths.json` for caption timing:
    1. `npx vite-node little-learners/tools/clue/print-script.ts > WORK/clue.json` (casting is in `tools/clue/cast.ts`).
    2. `python little-learners/tools/clue/narrate.py WORK/clue.json little-learners/public/clue --model kokoro-v1.0.onnx --voices voices-v1.0.bin`
       (add `--only cookies,rain` to redo some cases).
  - Tests: `tests/unit/clue-club.test.ts` (exactly one culprit per level, the logic solver, every film line spoken by a
    real suspect with the camera on something drawn, statements word for word, every clip recorded, spotlights, stars,
    proof seal and unlocking) and `tests/e2e/clue-club.spec.ts` (the film, cards, Prove it!, all 20 cases, keyboard,
    small phones).
- In the **Magic Meadow**, Big explorers also get helping quests: a friend shows a feeling (sad, worried, lonely,
  frustrated, scared…) with a bubble over its head and an arrow at the screen edge pointing the way. Tap the friend and choose
  a kind thing to say; calm a grumpy friend with dragon breathing; or plant flowers to cheer a friend up.
- Every game (except the Meadow, which has its own quests) has **levels**: 5 rounds per level, a level-up party and
  3 bonus stars, and new kinds of rounds as the level grows. Levels are kept per game and per age.
  - Bubble Letters: letters, numbers, vowels, sight words; for Big also rhymes, opposites, even/odd, multiples and spotting the right spelling.
  - Apple Orchard: counting into the basket, "how many?", first sums; for Big + − within 10/20/100/1000, times tables, ÷, missing numbers, fractions of a number and story problems.
  - Memory Match: pictures, big/small letters, numbers and dots; for Big word↔picture, sums, times tables, ÷ and opposites (up to 10 pairs).
  - Spell It: 3-letter words up to 11-letter words, decoy letters and, for older spellers, riddles with a picture hint.
  - Shape Patterns: shapes and colours, AB/ABC patterns, counting; for Big number sequences, skip counting, growing and doubling patterns, sides and corners.
  - Tick Tock Time: o'clock, half past, quarters, five-minute and one-minute times, "find the clock" and "what time will it be in…".
- All sound is made in the browser (Web Audio music and effects, speech synthesis for the voice). On iPhone the
  page asks iOS for the media audio channel (`navigator.audioSession`, or a silent `<audio>` loop on older iOS) so
  music plays even when the ring/silent switch is on silent, and every tap re-unlocks sound after the phone was locked.
- Progress is saved in localStorage (`avianaa-little-learners-v1`).

This is its own npm package so Phaser and Vite never touch the main Next.js app.

```bash
npm --prefix little-learners ci
npm --prefix little-learners run dev     # http://localhost:5173/little-learners/
npm run build                            # root build: "prebuild" builds this into public/little-learners/, then next build
```

The build output `public/little-learners/` is generated and git-ignored.
