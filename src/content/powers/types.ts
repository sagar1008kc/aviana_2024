/**
 * Superpower Academy content model — life-skills "powers" for elementary
 * learners. Twelve powers adapt the chapters of "Brave, Kind and Strong: A
 * Life Skills Comic Book for Kids" (Dr. SK, Aviana Creation Kids Series);
 * six more extend it with money, self-control, self-talk and teamwork.
 */

export type CharacterId =
  | "zara" | "kabir" | "mom" | "dad" | "grandpa" | "leo" | "maya" | "sam" | "max" | "lily" | "ben" | "rivera" | "auntie" | "helper" | "narrator";

export type RealmId = "heart" | "friend" | "safety" | "choice" | "leader" | "money";

export interface Realm {
  id: RealmId;
  name: string;
  tagline: string;
  /** CASEL competency (or financial literacy) the realm builds. */
  framework: string;
  color: "berry" | "sky" | "mint" | "sun" | "grape" | "leaf";
  icon: string;
}

export interface Panel {
  who: CharacterId;
  text: string;
  /** A short scene caption shown above the bubble (narration). */
  scene?: string;
}

export interface CheckOption {
  text: string;
  correct: boolean;
  /** Why — shown after choosing. Never shaming. */
  feedback: string;
}

export interface CheckQuestion {
  prompt: string;
  options: CheckOption[];
}

export type PowerActivity =
  | { kind: "body-map"; feelings: string[] }
  | { kind: "breathe"; rounds: number; style: "flower-candle" | "turtle" }
  | { kind: "sort"; prompt: string; groups: { label: string; items: string[] }[] }
  | { kind: "swap"; prompt: string; items: { from: string; options: string[]; best: string; why: string }[] }
  | { kind: "star-checklist"; prompt: string; items: string[]; goal: number }
  | { kind: "i-feel"; prompt: string; feelings: string[]; whens: string[]; wishes: string[] }
  | { kind: "phone-practice" }
  | { kind: "calm-toolbox"; worry: string; tools: { label: string; emoji: string }[] }
  | { kind: "goal-ladder"; examples: string[] }
  | { kind: "wait-game"; seconds: number }
  | { kind: "match"; prompt: string; pairs: { who: string; strength: string; job: string }[] }
  | { kind: "jars"; allowance: number; goalName: string; goalCost: number }
  | { kind: "budget"; budget: number; prompt: string; items: { name: string; emoji: string; price: number; need: boolean }[]; mustHave: number };

export interface Power {
  id: string;
  realm: RealmId;
  /** Book chapter this power adapts, if any. */
  chapter?: number;
  title: string;
  badge: string;
  bigQuestion: string;
  /** Short line for cards. */
  blurb: string;
  minutes: number;
  /** Sensitive topics: shown with a "do this with a grown-up" step. */
  withGrownUp?: boolean;
  story: Panel[];
  learned: [string, string, string];
  activity: PowerActivity;
  check: CheckQuestion[];
  iCan: [string, string, string];
  mission: { title: string; text: string };
  grownUps: { text: string; sources: string[] };
}
