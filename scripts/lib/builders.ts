import type { Answer, Difficulty, Media, Option, Question, QuestionStyle, QuestionType } from "../../src/content/types";
import { getSkill } from "../../src/content/skills";

export const CONTENT_VERSION = "1.0.0";

/** Small deterministic PRNG so regenerating banks is reproducible. */
export function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export type Rng = () => number;
export const int = (r: Rng, min: number, max: number) => Math.floor(r() * (max - min + 1)) + min;
export const pick = <T>(r: Rng, xs: readonly T[]): T => xs[Math.floor(r() * xs.length)];
export function shuffle<T>(r: Rng, xs: readonly T[]): T[] {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const OPTION_IDS = ["a", "b", "c", "d", "e", "f"];

/** Build options from a correct text and distractors (deduplicated, correct always kept). */
export function choices(correct: string, distractors: string[], max = 4): { options: Option[]; answer: Answer } {
  const unique: string[] = [correct];
  for (const d of distractors) {
    if (unique.length >= max) break;
    if (!unique.includes(d)) unique.push(d);
  }
  if (unique.length < 2) throw new Error(`Not enough distinct options for "${correct}"`);
  const options = unique.map((text, i) => ({ id: OPTION_IDS[i], text }));
  return { options, answer: { kind: "option", optionId: "a" } };
}

/** Numeric distractors near the answer, never equal to it and never negative. */
export function nearNumbers(r: Rng, answer: number, spread: number[], allowNegative = false): number[] {
  const out: number[] = [];
  for (const s of shuffle(r, spread)) {
    const v = Math.round((answer + s) * 1000) / 1000;
    if (v === answer) continue;
    if (!allowNegative && v < 0) continue;
    if (!out.includes(v)) out.push(v);
  }
  return out;
}

export interface Draft {
  type: QuestionType;
  style?: QuestionStyle;
  prompt: string;
  passage?: string;
  media?: Media;
  options?: Option[];
  items?: string[];
  answer: Answer;
  explanation: string;
  hint: string;
  seconds?: number;
  unit?: string;
  shuffleOptions?: boolean;
}

export function build(skillId: string, difficulty: Difficulty, index: number, d: Draft): Question {
  const skill = getSkill(skillId);
  if (!skill) throw new Error(`Unknown skill ${skillId}`);
  const short = skillId.split(".")[1];
  const id = `${skill.subject}-g${skill.grade}-${short}-d${difficulty}-${String(index).padStart(2, "0")}`;
  return {
    id,
    subject: skill.subject,
    grade: skill.grade,
    topic: skill.topic,
    objective: skill.objective,
    skill: skill.id,
    difficulty,
    type: d.type,
    style: d.style ?? "standard",
    prompt: d.prompt,
    ...(d.passage ? { passage: d.passage } : {}),
    ...(d.media ? { media: d.media } : {}),
    ...(d.options ? { options: d.options } : {}),
    ...(d.items ? { items: d.items } : {}),
    answer: d.answer,
    explanation: d.explanation,
    hint: d.hint,
    estimatedSeconds: d.seconds ?? 30 + difficulty * 20,
    standards: skill.standards,
    ...(d.unit ? { unit: d.unit } : {}),
    ...(d.shuffleOptions === false ? { shuffleOptions: false } : {}),
    version: CONTENT_VERSION,
    status: "approved",
  };
}

/** Generate up to `target` distinct drafts by calling `make` repeatedly. */
export function distinct(make: () => Draft, target: number, maxTries = 400): Draft[] {
  const seen = new Set<string>();
  const out: Draft[] = [];
  for (let i = 0; i < maxTries && out.length < target; i++) {
    const d = make();
    const key = d.prompt + "|" + JSON.stringify(d.media ?? null) + "|" + (d.passage ?? "");
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(d);
  }
  return out;
}

// ── Fractions ────────────────────────────────────────────────────────
export const gcd = (a: number, b: number): number => (b === 0 ? Math.abs(a) : gcd(b, a % b));
export const lcm = (a: number, b: number) => (a * b) / gcd(a, b);
export function simplify(n: number, d: number): [number, number] {
  const g = gcd(n, d);
  return [n / g, d / g];
}
export function fracText(n: number, d: number): string {
  if (d === 1) return String(n);
  if (n > d) {
    const whole = Math.floor(n / d);
    const rem = n % d;
    return rem === 0 ? String(whole) : `${whole} ${rem}/${d}`;
  }
  return `${n}/${d}`;
}
/** Wrong-answer fractions that are NOT equivalent to the correct value. */
export function fracDistractors(correct: [number, number], candidates: [number, number][]): string[] {
  const value = correct[0] / correct[1];
  const out: string[] = [];
  for (const [n, d] of candidates) {
    if (d <= 0 || n <= 0) continue;
    if (Math.abs(n / d - value) < 1e-9) continue;
    const [sn, sd] = simplify(n, d);
    const t = fracText(sn, sd);
    if (!out.includes(t)) out.push(t);
  }
  return out;
}

export const fmt = (n: number) => n.toLocaleString("en-US", { maximumFractionDigits: 3 });
export const dec = (n: number) => Math.round(n * 1000) / 1000;
