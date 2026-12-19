# Little Learners (ages 3–10)

Phaser 3 + TypeScript + Vite learning games, served by the Avianaa site at **/little-learners/**
and linked from the site header.

- The page opens with an age picker in the middle of the screen: **Little (3–5)** or **Big (6–10)**.
  After that the games appear, with a "Change age" button.
- Little explorers play as the boy explorer. Big explorers (6–10) choose **boy or girl** and type their **name**
  (kept only on this device). The girl explorer has braided pigtails and a lavender sweater; her round portrait is
  `src/assets/girl-avatar.webp`. The name is shown on the home screen and the Meadow, and the voice cheers them on
  by name ("Level up, Aviana!").
- Seven games: Magic Meadow, Bubble Letters, Apple Orchard, Memory Match, Spell It, Shape Patterns and Tick Tock Time.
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
