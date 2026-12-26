// Shared constants for the Magic Meadow.

/** Art is rasterised at this multiple of its logical size, then scaled down, so it stays sharp when zoomed. */
export const RES = 2;

/** Logical world size. The view always shows the full height of the meadow. */
export const WORLD_W = 4400;
export const WORLD_H = 720;
/** Where the hero's feet rest. */
export const GROUND_Y = 640;
/** Top edge of the grass (anything tapped below this, on empty grass, plants a flower). */
export const GRASS_TOP = 598;

/** Device pixel ratio used for the canvas (capped for speed on big phones). */
export const DPR = Math.min(2, Math.max(1, window.devicePixelRatio || 1));

export const FONT = '"Fredoka Variable", "Fredoka", "Nunito", system-ui, sans-serif';

export const BRAND_GREEN = 0x22b573;

/** Touch / on-screen control state, written by the UI scene and read by the World scene. */
export const controls = { left: false, right: false, jump: false };

export type ColorName = "red" | "orange" | "yellow" | "green" | "blue" | "purple" | "pink" | "white" | "brown";

export const COLOR_HEX: Record<ColorName, string> = {
  red: "#e53935",
  orange: "#fb8c00",
  yellow: "#fdd835",
  green: "#43a047",
  blue: "#1e88e5",
  purple: "#8e24aa",
  pink: "#ec407a",
  white: "#ffffff",
  brown: "#8d6e63",
};

/** Things a child can tap to learn about. */
export interface Learnable {
  kind: "animal" | "flower" | "butterfly" | "tree" | "island" | "bush" | "sky" | "land" | "water" | "hero";
  name: string; // "Goat"
  colors: ColorName[]; // what colors a child could call it
  sound?: string; // "Maa maa"
  lines: string[]; // spoken in turn, one per tap
}

export function vibrate(ms = 12) {
  try {
    navigator.vibrate?.(ms);
  } catch {
    /* not supported */
  }
}

const SAVE_KEY = "avianaa-little-learners-v1";
export type Age = "little" | "big";
export interface Save {
  stars: number;
  quests: number;
  music: boolean;
  age: Age;
  played: Record<string, number>; // rounds finished per game
  /** Level and rounds into that level, per game and age, e.g. "Orchard:big". */
  /** Per game and age: current level and round, and the highest level reached (`best`). */
  progress: Record<string, { level: number; round: number; best?: number }>;
  /** Big explorers (6–10) choose who they play as and type their name. Kept only on this device. */
  player?: { kind: "boy" | "girl"; name: string };
  /**
   * Levels finished by playing (not by jumping ahead on the path), per game and age: how many, and the
   * highest level number finished (1-based). The main site's Little Learners awards page reads this.
   */
  wins?: Record<string, { count: number; top: number; at?: number }>;
}
function loadSave(): Save {
  const base: Save = { stars: 0, quests: 0, music: true, age: "little", played: {}, progress: {} };
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (raw) {
      const s = { ...base, ...JSON.parse(raw) } as Save;
      if (!s.progress || typeof s.progress !== "object") s.progress = {};
      if (!s.played || typeof s.played !== "object") s.played = {};
      if (s.age !== "little" && s.age !== "big") s.age = "little";
      if (!s.wins || typeof s.wins !== "object") s.wins = {};
      if (s.player && (!["boy", "girl"].includes(s.player.kind) || typeof s.player.name !== "string")) s.player = undefined;
      return s;
    }
  } catch {
    /* private mode */
  }
  return base;
}
/** One shared save for every game, kept only on this device. */
export const save: Save = loadSave();
export function persist() {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(save));
  } catch {
    /* ignore */
  }
}

/** Rounds to finish before a game moves up a level. */
export const ROUNDS_PER_LEVEL = 5;
/** The highest level a game counts up to (content keeps mixing after that). */
export const MAX_LEVEL = 9;

export function progressOf(game: string, age: Age = save.age) {
  return save.progress[`${game}:${age}`] ?? { level: 0, round: 0 };
}

/** Levels a child must finish by playing to earn a game's printable award. */
export const AWARD_LEVELS = 2;

/** Record a level finished by playing. Returns true when this earns the game's award for the first time. */
export function recordWin(game: string, finishedLevel: number, age: Age = save.age) {
  const k = `${game}:${age}`;
  const wins = (save.wins ??= {});
  const w = wins[k] ?? { count: 0, top: 0 };
  const earned = w.count + 1 === AWARD_LEVELS;
  wins[k] = { count: w.count + 1, top: Math.max(w.top, finishedLevel), at: earned ? Date.now() : w.at };
  return earned;
}

/** How many game awards this child has earned (for the current age). */
export function awardCount(age: Age = save.age) {
  return Object.entries(save.wins ?? {}).filter(([k, w]) => k.endsWith(`:${age}`) && w.count >= AWARD_LEVELS).length;
}

/** Ages shown to children and grown-ups. */
export const AGE_LABEL: Record<Age, string> = { little: "Little · 3–5", big: "Big · 6–10" };

/** The chosen player, for big explorers only (little explorers always play as the boy explorer). */
export function player() {
  return save.age === "big" ? save.player : undefined;
}

/** The player's name, or "" when there isn't one. */
export function playerName() {
  return player()?.name.trim() ?? "";
}

/** Texture key for the hero in the meadow: the girl explorer when a big explorer picked her. */
export function heroKey(frame: "a" | "b" | "jump") {
  return player()?.kind === "girl" ? `girl_${frame}` : `hero_${frame}`;
}

/** Keep names short and simple: letters, spaces, hyphens and apostrophes. */
export function cleanName(raw: string) {
  return raw.replace(/[^\p{L}\p{M} '\-]/gu, "").replace(/\s+/g, " ").trim().slice(0, 14);
}
