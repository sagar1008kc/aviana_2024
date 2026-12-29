/**
 * Superpower Academy content model — life-skills "powers" for elementary
 * learners. Twelve powers adapt the chapters of "Brave, Kind and Strong: A
 * Life Skills Comic Book for Kids" (Dr. SK, Aviana Creation Kids Series);
 * the rest add health, road safety, saying sorry, money, self-control,
 * self-talk and teamwork. Each power is taught by a short cartoon video
 * (public/videos/<id>.mp4, made by content-tools/cartoons), then a quick check
 * and a real-life mission.
 */

export type RealmId = "heart" | "friend" | "health" | "safety" | "choice" | "leader" | "money";

export interface Realm {
  id: RealmId;
  name: string;
  tagline: string;
  /** CASEL competency (or financial literacy) the realm builds. */
  framework: string;
  color: "berry" | "sky" | "coral" | "mint" | "sun" | "grape" | "leaf";
  icon: string;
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
  /** Length of the power's video, in seconds. */
  seconds: number;
  learned: [string, string, string];
  check: CheckQuestion[];
  iCan: [string, string, string];
  mission: { title: string; text: string };
  grownUps: { text: string; sources: string[] };
}

/** A power as written in the content files; the video length is added from videos.ts. */
export type PowerData = Omit<Power, "seconds">;
