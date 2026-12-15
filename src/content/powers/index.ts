import { BOOK_POWERS } from "./book";
import { EXTRA_POWERS } from "./extra";
import type { CharacterId, Power, Realm, RealmId } from "./types";

export * from "./types";

export const REALMS: Realm[] = [
  { id: "heart", name: "Heart Powers", tagline: "Feelings, calm and a growing brain", framework: "CASEL: self-awareness & self-management", color: "berry", icon: "heart" },
  { id: "friend", name: "Friend Powers", tagline: "Kindness, empathy and friendship", framework: "CASEL: social awareness & relationship skills", color: "sky", icon: "sparkle" },
  { id: "safety", name: "Safety Powers", tagline: "My body, my safe people, my plan", framework: "AAP & child-safety guidance", color: "mint", icon: "shield" },
  { id: "choice", name: "Choice Powers", tagline: "Stop, think, wait and choose", framework: "CASEL: responsible decision-making", color: "sun", icon: "target" },
  { id: "leader", name: "Leader Powers", tagline: "Goals, teamwork and gratitude", framework: "CASEL: relationship skills & self-management", color: "grape", icon: "trophy" },
  { id: "money", name: "Money Powers", tagline: "Needs, saving and smart shopping", framework: "Jump$tart financial education standards", color: "leaf", icon: "coin" },
];

/** Recommended order: book chapters, with the new powers placed where they fit best. */
const ORDER = [
  "feelings-detective", "calm-turtle", "kind-words", "kindness-hero", "friend-builder", "upstander",
  "inner-coach", "needs-ninja", "body-boss", "safety-star", "brave-heart", "never-give-up",
  "wait-wizard", "saving-superstar", "smart-chooser", "smart-shopper", "little-leader", "team-captain",
];

const ALL = [...BOOK_POWERS, ...EXTRA_POWERS];
export const POWERS: Power[] = ORDER.map((id) => {
  const p = ALL.find((x) => x.id === id);
  if (!p) throw new Error(`Missing power ${id}`);
  return p;
});

export function getPower(id: string): Power | undefined {
  return POWERS.find((p) => p.id === id);
}

export function getRealm(id: RealmId): Realm {
  return REALMS.find((r) => r.id === id)!;
}

export function powersIn(realm: RealmId): Power[] {
  return POWERS.filter((p) => p.realm === realm);
}

export const CHARACTERS: Record<CharacterId, { name: string; skin: string; hair: string; hairStyle: "long" | "short" | "bald" | "puffs" | "spiky" | "bun" | "curly" | "none"; shirt: string; glasses?: boolean; side: "left" | "right" }> = {
  zara: { name: "Zara", skin: "#B87A4B", hair: "#2B1B14", hairStyle: "long", shirt: "#F05BA8", side: "left" },
  kabir: { name: "Kabir", skin: "#A86B3F", hair: "#2B1B14", hairStyle: "short", shirt: "#FFC43D", side: "right" },
  mom: { name: "Mom", skin: "#B87A4B", hair: "#2B1B14", hairStyle: "long", shirt: "#1FB5A8", side: "right" },
  dad: { name: "Dad", skin: "#8C5530", hair: "#1D1410", hairStyle: "curly", shirt: "#4A7DF0", side: "right" },
  grandpa: { name: "Grandpa", skin: "#9C6338", hair: "#C9C3BA", hairStyle: "bald", shirt: "#4CB944", glasses: true, side: "right" },
  leo: { name: "Leo", skin: "#F2C8A0", hair: "#E07B2C", hairStyle: "short", shirt: "#1FB5A8", side: "left" },
  maya: { name: "Maya", skin: "#6B3F22", hair: "#1D1410", hairStyle: "puffs", shirt: "#FF8A3D", side: "right" },
  sam: { name: "Sam", skin: "#F0C9A0", hair: "#1D1410", hairStyle: "short", shirt: "#7BCB3A", side: "left" },
  max: { name: "Max", skin: "#F5D2B0", hair: "#F2CC4E", hairStyle: "spiky", shirt: "#6E6894", side: "right" },
  lily: { name: "Lily", skin: "#F3D0B0", hair: "#9C6B3E", hairStyle: "long", shirt: "#C9A8F0", side: "left" },
  ben: { name: "Ben", skin: "#6B3F22", hair: "#1D1410", hairStyle: "curly", shirt: "#FF6B57", side: "left" },
  rivera: { name: "Ms. Rivera", skin: "#C48A5C", hair: "#3B2618", hairStyle: "bun", shirt: "#8358F0", side: "right" },
  auntie: { name: "Auntie", skin: "#B07040", hair: "#2B1B14", hairStyle: "bun", shirt: "#E2459A", side: "right" },
  helper: { name: "Store helper", skin: "#D9A57A", hair: "#3B2618", hairStyle: "short", shirt: "#3AA8F5", side: "right" },
  narrator: { name: "Story", skin: "", hair: "", hairStyle: "none", shirt: "", side: "left" },
};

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

const KIDS: CharacterId[] = ["zara", "kabir", "leo", "maya", "sam", "max", "lily", "ben"];
const GROWNUPS: CharacterId[] = ["mom", "dad", "grandpa", "rivera", "auntie", "helper"];

/** The power's hero (the child the learner plays) and mentor (who gives feedback). */
export function castOf(p: Power): { hero: CharacterId; mentor: CharacterId } {
  const who = p.story.map((s) => s.who);
  return {
    hero: who.find((w) => w === "zara" || w === "kabir") ?? who.find((w) => KIDS.includes(w)) ?? "zara",
    mentor: who.find((w) => GROWNUPS.includes(w)) ?? "grandpa",
  };
}
