import { POWERS, type Power } from "@/content/powers";
import { localDateKey } from "./dates";

/**
 * Superpower Academy progress. One record per power, stored locally.
 *
 * Badge tiers (explainable, no AI):
 *  - Bronze: watched the power's cartoon video to the end.
 *  - Silver: passed the Quick Check (≥ 3 of 4 right on the first try).
 *  - Gold:   did the real-life Mission (a grown-up confirms) AND passed a
 *            Power-Up review on a LATER day — spaced practice makes skills stick.
 */
export interface PowerProgress {
  id: string;
  /** Watched the video. (Older saves set all three when the comic, cards and training were done.) */
  sceneDone: boolean;
  cardsDone: boolean;
  activityDone: boolean;
  /** Kept from older saves; no longer written. */
  activityData?: Record<string, unknown>;
  bossBest: number;
  bossPassedAt?: number;
  missionDoneAt?: number;
  reviewPassedAt?: number;
  iCan: number[];
  updatedAt: number;
}

export type Tier = "none" | "bronze" | "silver" | "gold";

export const BOSS_PASS = 3;
export const TIER_POINTS: Record<Tier, number> = { none: 0, bronze: 10, silver: 25, gold: 50 };

export const RANKS = [
  { min: 0, name: "Rookie", emoji: "🌱" },
  { min: 50, name: "Explorer", emoji: "🧭" },
  { min: 150, name: "Hero", emoji: "🦸" },
  { min: 400, name: "Super Hero", emoji: "⚡" },
  { min: 700, name: "Legend", emoji: "🌟" },
] as const;

export function emptyProgress(id: string, now = Date.now()): PowerProgress {
  return { id, sceneDone: false, cardsDone: false, activityDone: false, bossBest: 0, iCan: [], updatedAt: now };
}

export function tierOf(p: PowerProgress | undefined): Tier {
  if (!p || !p.sceneDone || !p.activityDone) return "none";
  if (p.bossPassedAt === undefined) return "bronze";
  if (p.missionDoneAt !== undefined && p.reviewPassedAt !== undefined) return "gold";
  return "silver";
}

/** The Power-Up review opens on a later calendar day than the Quick Check win. */
export function reviewAvailable(p: PowerProgress | undefined, now = Date.now()): boolean {
  if (!p || tierOf(p) !== "silver" || p.reviewPassedAt !== undefined || p.bossPassedAt === undefined) return false;
  return localDateKey(new Date(now)) > localDateKey(new Date(p.bossPassedAt));
}

export function whatsNext(p: PowerProgress | undefined, now = Date.now()): string {
  const t = tierOf(p);
  if (t === "none") return "Watch the video to earn bronze.";
  if (t === "bronze") return `Ace the Quick Check (${BOSS_PASS} of 4 right first try) for silver.`;
  if (t === "gold") return "Gold! You mastered this power.";
  const parts: string[] = [];
  if (p?.missionDoneAt === undefined) parts.push("do the real-life mission");
  if (p?.reviewPassedAt === undefined) parts.push(reviewAvailable(p, now) ? "take the Power-Up review" : "come back tomorrow for a Power-Up review");
  return `For gold: ${parts.join(" and ")}.`;
}

export function points(all: PowerProgress[]): number {
  return all.reduce((s, p) => s + TIER_POINTS[tierOf(p)], 0);
}

export function rankFor(pts: number) {
  let r: (typeof RANKS)[number] = RANKS[0];
  for (const x of RANKS) if (pts >= x.min) r = x;
  const next = RANKS.find((x) => x.min > pts);
  return { ...r, next: next ? { name: next.name, needed: next.min - pts } : null };
}

/** Champion: every power at silver or better. */
export function isChampion(all: PowerProgress[]): boolean {
  const map = new Map(all.map((p) => [p.id, p]));
  return POWERS.every((pw) => ["silver", "gold"].includes(tierOf(map.get(pw.id))));
}

/** Recommendation: due reviews first, then the next unfinished power in order. */
export function nextUp(all: PowerProgress[], now = Date.now()): { power: Power; reason: string } {
  const map = new Map(all.map((p) => [p.id, p]));
  const due = POWERS.find((pw) => reviewAvailable(map.get(pw.id), now));
  if (due) return { power: due, reason: "Power-Up review ready! Win it for gold." };
  for (const want of ["none", "bronze"] as Tier[]) {
    const pw = POWERS.find((x) => tierOf(map.get(x.id)) === want);
    if (pw) return { power: pw, reason: want === "none" ? "Your next video to watch." : "Ace the Quick Check for silver." };
  }
  const goldLeft = POWERS.find((x) => tierOf(map.get(x.id)) !== "gold");
  if (goldLeft) return { power: goldLeft, reason: "Go for gold with a real-life mission." };
  return { power: POWERS[0], reason: "Every badge is gold. Replay any power for fun!" };
}

/** Score a Quick Check attempt: count of questions answered right on the first try. */
export function bossScore(firstTry: boolean[]): { score: number; stars: 0 | 1 | 2 | 3; passed: boolean } {
  const score = firstTry.filter(Boolean).length;
  const stars = (score >= 4 ? 3 : score === 3 ? 2 : score >= 2 ? 1 : 0) as 0 | 1 | 2 | 3;
  return { score, stars, passed: score >= BOSS_PASS };
}
