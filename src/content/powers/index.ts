import { BOOK_POWERS } from "./book";
import { EVERYDAY_POWERS } from "./everyday";
import { EXTRA_POWERS } from "./extra";
import type { Power, Realm, RealmId } from "./types";
import { VIDEO_SECONDS } from "./videos";

export * from "./types";

export const REALMS: Realm[] = [
  { id: "heart", name: "Heart Powers", tagline: "Feelings, calm and a growing brain", framework: "CASEL: self-awareness & self-management", color: "berry", icon: "heart" },
  { id: "friend", name: "Friend Powers", tagline: "Kindness, empathy and friendship", framework: "CASEL: social awareness & relationship skills", color: "sky", icon: "sparkle" },
  { id: "health", name: "Healthy Powers", tagline: "Clean hands and strong teeth", framework: "CDC & ADA health guidance", color: "coral", icon: "sprout" },
  { id: "safety", name: "Safety Powers", tagline: "My body, my safe people, my plan", framework: "AAP & child-safety guidance", color: "mint", icon: "shield" },
  { id: "choice", name: "Choice Powers", tagline: "Stop, think, wait and choose", framework: "CASEL: responsible decision-making", color: "sun", icon: "target" },
  { id: "leader", name: "Leader Powers", tagline: "Goals, teamwork and gratitude", framework: "CASEL: relationship skills & self-management", color: "grape", icon: "trophy" },
  { id: "money", name: "Money Powers", tagline: "Needs, saving and smart shopping", framework: "Jump$tart financial education standards", color: "leaf", icon: "coin" },
];

/** Recommended order: book chapters, with the other powers placed where they fit best. */
const ORDER = [
  "feelings-detective", "calm-turtle", "clean-hands", "kind-words", "kindness-hero", "say-sorry", "friend-builder", "upstander",
  "brush-champ", "inner-coach", "stop-look-listen", "needs-ninja", "body-boss", "safety-star", "brave-heart", "never-give-up",
  "wait-wizard", "saving-superstar", "smart-chooser", "smart-shopper", "little-leader", "team-captain",
];

const ALL = [...BOOK_POWERS, ...EVERYDAY_POWERS, ...EXTRA_POWERS];
export const POWERS: Power[] = ORDER.map((id) => {
  const p = ALL.find((x) => x.id === id);
  if (!p) throw new Error(`Missing power ${id}`);
  return { ...p, seconds: VIDEO_SECONDS[id] ?? 60 };
});

/** Where a power's cartoon, captions and poster picture live. */
export const videoOf = (id: string) => ({ src: `/videos/${id}.mp4`, captions: `/videos/${id}.vtt`, poster: `/videos/${id}.jpg` });

export const formatSeconds = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

export function getPower(id: string): Power | undefined {
  return POWERS.find((p) => p.id === id);
}

export function getRealm(id: RealmId): Realm {
  return REALMS.find((r) => r.id === id)!;
}

export function powersIn(realm: RealmId): Power[] {
  return POWERS.filter((p) => p.realm === realm);
}

export const MOOD_SUGGESTIONS: { mood: string; emoji: string; power: string; line: string }[] = [
  { mood: "Mad", emoji: "😠", power: "calm-turtle", line: "Let's cool that volcano with the Turtle." },
  { mood: "Worried", emoji: "😟", power: "brave-heart", line: "Let's shrink that worry together." },
  { mood: "Frustrated", emoji: "😤", power: "never-give-up", line: "You can't do it… YET! Let's power up." },
  { mood: "Lonely", emoji: "🥺", power: "friend-builder", line: "Let's learn how to join in and make friends." },
  { mood: "Down on myself", emoji: "😞", power: "inner-coach", line: "Let's swap the grumpy critic for a kind coach." },
  { mood: "Mixed-up", emoji: "😵‍💫", power: "feelings-detective", line: "Let's name those feelings, detective." },
  { mood: "Happy", emoji: "😄", power: "kindness-hero", line: "Let's spread that happy with a kindness mission!" },
  { mood: "Wiggly", emoji: "🤸", power: "wait-wizard", line: "Wizard time — practice waiting like a pro." },
];
