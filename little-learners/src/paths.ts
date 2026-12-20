import type { Age } from "./config";

/**
 * The learning path of each game: what every level teaches, for each age. Ten levels each (levels
 * 1–10 on screen), matching the content the game builds for that level. Children see the path when
 * they tap the level box, and the name of a new level when they reach it.
 */
export const PATHS: Record<string, Record<Age, string[]>> = {
  Orchard: {
    little: [
      "Count to 5", "Count to 7", "Count & add to 5", "Count & add to 10", "Take away",
      "Count, add & take away", "Bigger baskets", "Mixed apples", "Mixed apples", "Apple champion",
    ],
    big: [
      "Add & subtract to 20", "Tens & ones", "Times tables 2, 5, 10", "Add & subtract to 100", "All times tables",
      "Sharing (÷) & missing numbers", "Story problems", "Fractions of a number", "Hundreds (to 1000)", "Maths champion",
    ],
  },
  Clock: {
    little: [
      "O'clock", "O'clock", "Half past", "Find the clock", "Quarter past & to",
      "Quarters", "Quarters", "Quarters", "Quarters", "Clock champion",
    ],
    big: [
      "Quarter past & quarter to", "Five-minute times", "What time will it be?", "Time in words", "Every minute",
      "What time was it?", "How long?", "24-hour clock", "Longer times", "Time champion",
    ],
  },
  Bubbles: {
    little: [
      "Capital letters", "Numbers", "Small letters", "Vowels", "First words",
      "Faster bubbles", "Faster bubbles", "Faster bubbles", "Speedy bubbles", "Bubble champion",
    ],
    big: [
      "Sight words, rhymes & even numbers", "Opposites & odd numbers", "Multiples & spelling", "Harder mix", "Even & odd to 50",
      "Faster bubbles", "Bigger multiples", "Speedy mix", "Speedy mix", "Bubble champion",
    ],
  },
  Patterns: {
    little: [
      "Shapes", "Colours & shapes", "AB patterns", "Longer patterns", "ABC patterns & counting",
      "Mixed patterns", "Mixed patterns", "Mixed patterns", "Mixed patterns", "Pattern champion",
    ],
    big: [
      "Patterns & adding on", "Counting back", "Sides of shapes", "Skip counting & corners", "Bigger steps",
      "Growing & doubling", "Mixed puzzles", "Mixed puzzles", "Mixed puzzles", "Puzzle champion",
    ],
  },
  Memory: {
    little: [
      "Matching pictures", "More cards", "Big & small letters", "Counting pairs", "Word pairs",
      "More cards", "More cards", "Mixed pairs", "Mixed pairs", "Memory champion",
    ],
    big: [
      "Pictures & words", "Sums", "Opposites", "Times tables", "Bigger sums",
      "Sharing (÷)", "More cards", "Mixed pairs", "Mixed pairs", "Memory champion",
    ],
  },
  Spell: {
    little: [
      "3-letter words", "3-letter words", "4-letter words", "4-letter words", "Longer words & extra letters",
      "Longer words", "Longer words", "Longer words", "Mixed words", "Spelling champion",
    ],
    big: [
      "Short words", "Short words", "Longer words", "Longer words", "Riddle words",
      "Riddle words", "Big words", "Big words", "Mixed riddles", "Spelling champion",
    ],
  },
};

/** The name of a level (0-based) for a game and age, or "" when the game has no path. */
export function levelName(game: string, age: Age, level: number) {
  const p = PATHS[game]?.[age];
  return p ? p[Math.min(level, p.length - 1)] : "";
}
