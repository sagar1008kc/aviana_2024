/**
 * Little Learners awards. The games run in their own app at /little-learners/ and save progress in
 * localStorage; a child earns a game's award by finishing AWARD_LEVELS levels of it by playing.
 * Keep the ids, the save key and AWARD_LEVELS in step with little-learners/src/config.ts.
 */
export const LL_SAVE_KEY = "avianaa-little-learners-v1";
export const AWARD_LEVELS = 2;

export type LLAge = "little" | "big";
export const LL_AGE_LABEL: Record<LLAge, string> = { little: "Little · 3–5", big: "Big · 6–10" };

export interface LLGame {
  id: string;
  name: string;
  emoji: string;
  short: string;
  learned: Record<LLAge, string>;
}

export const LL_GAMES: LLGame[] = [
  {
    id: "Orchard", name: "Apple Orchard", emoji: "🍎", short: "APPLES",
    learned: {
      little: "Counted apples into the basket, said how many there are, and added a few more or took some away.",
      big: "Added and subtracted bigger numbers, practised times tables and sharing, and solved apple story problems step by step.",
    },
  },
  {
    id: "Bubbles", name: "Bubble Letters", emoji: "🫧", short: "LETTERS",
    learned: {
      little: "Found capital and small letters, numbers and vowels in the bubbles, and read first little words.",
      big: "Popped sight words, rhymes, opposites and the right spellings, and spotted even, odd and multiple numbers.",
    },
  },
  {
    id: "Memory", name: "Memory Match", emoji: "🃏", short: "MEMORY",
    learned: {
      little: "Remembered where the cards were hiding and matched pictures, big and small letters, and dots with numbers.",
      big: "Matched words with pictures, sums with answers, opposites and times tables, and trained a strong memory.",
    },
  },
  {
    id: "Spell", name: "Spell It", emoji: "🔤", short: "SPELLING",
    learned: {
      little: "Listened to the sounds in short words and put the letters in the right order to spell them.",
      big: "Spelled longer and trickier words, skipped the extra letters, and solved word riddles with picture hints.",
    },
  },
  {
    id: "Patterns", name: "Shape Patterns", emoji: "🔷", short: "PATTERNS",
    learned: {
      little: "Named shapes and colours, finished AB and ABC patterns, and counted what comes next.",
      big: "Worked out number sequences, skip counting, growing and doubling patterns, and the sides and corners of shapes.",
    },
  },
  {
    id: "Clock", name: "Tick Tock Time", emoji: "⏰", short: "TIME",
    learned: {
      little: "Read o'clock and half past on a clock face, and found the clock that shows the right time.",
      big: "Told the time to five minutes and to the minute, used quarter past and quarter to, and worked out what time it will be.",
    },
  },
];

export interface LLWin {
  count: number;
  top: number;
  at?: number;
}
export interface LLSave {
  age?: LLAge;
  player?: { kind: "boy" | "girl"; name: string };
  wins?: Record<string, LLWin>;
}

/** Read the Little Learners save on this device. Returns an empty save when there is none. */
export function readLLSave(): LLSave {
  try {
    const raw = typeof localStorage === "undefined" ? null : localStorage.getItem(LL_SAVE_KEY);
    const s = raw ? (JSON.parse(raw) as LLSave) : {};
    return s && typeof s === "object" ? s : {};
  } catch {
    return {};
  }
}

export interface LLAward {
  game: LLGame;
  age: LLAge;
  win: LLWin;
  earned: boolean;
}

/** Every game for each age the child has played, earned ones first. */
export function llAwards(s: LLSave): LLAward[] {
  const ages: LLAge[] = (["little", "big"] as LLAge[]).filter((a) => a === s.age || Object.keys(s.wins ?? {}).some((k) => k.endsWith(`:${a}`)));
  if (!ages.length) ages.push("little");
  const all = ages.flatMap((age) =>
    LL_GAMES.map((game) => {
      const w = s.wins?.[`${game.id}:${age}`];
      const win = w && typeof w.count === "number" && typeof w.top === "number" ? w : { count: 0, top: 0 };
      return { game, age, win, earned: win.count >= AWARD_LEVELS };
    }),
  );
  return [...all.filter((a) => a.earned), ...all.filter((a) => !a.earned)];
}
