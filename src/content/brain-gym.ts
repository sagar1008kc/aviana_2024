import { mulberry32, shuffle } from "@/lib/random";

export interface GymActivity {
  id: string;
  name: string;
  skill: string;
  description: string;
  icon: string;
  color: string;
  minutes: number;
}

export const GYM_ACTIVITIES: GymActivity[] = [
  { id: "patterns", name: "Pattern Power", skill: "Patterns", description: "Spot the rule and find what comes next.", icon: "grid", color: "bg-grape-500", minutes: 3 },
  { id: "memory", name: "Memory Lights", skill: "Memory", description: "Watch the lights, then repeat the sequence.", icon: "brain", color: "bg-coral-500", minutes: 3 },
  { id: "odd-one", name: "Odd One Out", skill: "Observation", description: "Find the one that's different — fast eyes!", icon: "eye", color: "bg-mint-500", minutes: 2 },
  { id: "words", name: "Word Builder", skill: "Word challenges", description: "Unscramble the letters to build a word.", icon: "book", color: "bg-sky-500", minutes: 3 },
  { id: "logic", name: "Logic Lab", skill: "Logic & problem-solving", description: "Little puzzles for big thinkers.", icon: "puzzle", color: "bg-sun-500", minutes: 4 },
  { id: "imagine", name: "Imagine It", skill: "Creativity", description: "A creative prompt to draw or write about.", icon: "pencil", color: "bg-berry-500", minutes: 5 },
];

export interface MCRound { prompt: string; display?: string; options: string[]; answer: string; explain: string }

/** Pattern rounds: numeric rules and repeating picture patterns. */
export function patternRounds(seed: number, n = 5): MCRound[] {
  const r = mulberry32(seed);
  const int = (a: number, b: number) => Math.floor(r() * (b - a + 1)) + a;
  const out: MCRound[] = [];
  const makers: (() => MCRound)[] = [
    () => { const s = int(1, 9), d = int(2, 6); const seq = [0, 1, 2, 3].map((i) => s + i * d); const ans = s + 4 * d; return { prompt: "What comes next?", display: seq.join(", ") + ", ?", options: opts(ans, [ans + 1, ans - d + 1, ans + d]), answer: String(ans), explain: `Add ${d} each time.` }; },
    () => { const s = int(1, 4); const seq = [0, 1, 2, 3].map((i) => s * 2 ** i); const ans = s * 16; return { prompt: "What comes next?", display: seq.join(", ") + ", ?", options: opts(ans, [ans - s, s * 12, ans + 2]), answer: String(ans), explain: "Each number doubles." }; },
    () => { const s = int(40, 60), d = int(3, 7); const seq = [0, 1, 2, 3].map((i) => s - i * d); const ans = s - 4 * d; return { prompt: "What comes next?", display: seq.join(", ") + ", ?", options: opts(ans, [ans - 1, ans + d, ans - d]), answer: String(ans), explain: `Subtract ${d} each time.` }; },
    () => { const sets = [["🔴", "🔵"], ["⭐", "🌙", "☀️"], ["🐶", "🐱", "🐱"], ["🔺", "🟦", "🟦", "🔺"]]; const p = sets[int(0, sets.length - 1)]; const seq = Array.from({ length: 7 }, (_, i) => p[i % p.length]); const ans = p[7 % p.length]; return { prompt: "Which picture comes next?", display: seq.join(" ") + " ?", options: [...new Set(p), "🟢", "💜"].slice(0, 4), answer: ans, explain: `The pattern repeats: ${p.join(" ")}.` }; },
    () => { const a = int(1, 3); const seq = [a, a + 1, a + 3, a + 6, a + 10]; const ans = a + 15; return { prompt: "What comes next?", display: seq.join(", ") + ", ?", options: opts(ans, [ans - 1, a + 14, ans + 2]), answer: String(ans), explain: "Add 1, then 2, then 3, then 4… next add 5." }; },
  ];
  for (const i of shuffle(r, [0, 1, 2, 3, 4, 0, 2, 3]).slice(0, n)) {
    const round = makers[i]();
    if (!round.options.includes(round.answer)) round.options[0] = round.answer;
    round.options = shuffle(r, round.options);
    out.push(round);
  }
  return out;
}

function opts(ans: number, wrong: number[]): string[] {
  return [...new Set([ans, ...wrong.filter((w) => w !== ans && w >= 0)])].slice(0, 4).map(String);
}

export const ODD_PAIRS: [string, string][] = [
  ["🍎", "🍅"], ["🐶", "🐺"], ["⭐", "🌟"], ["🌲", "🌳"], ["😀", "😃"], ["🐟", "🐠"], ["🚗", "🚙"], ["🌸", "🌺"], ["🔵", "🟣"], ["🐢", "🦎"], ["☁️", "🌫️"], ["🍪", "🥠"],
];

export function oddRounds(seed: number, n = 6) {
  const r = mulberry32(seed);
  return shuffle(r, ODD_PAIRS).slice(0, n).map(([a, b], i) => {
    const size = i < 2 ? 9 : 16;
    const odd = Math.floor(r() * size);
    return { cells: Array.from({ length: size }, (_, k) => (k === odd ? b : a)), odd };
  });
}

export const WORDS: { word: string; clue: string; minGrade: number }[] = [
  { word: "CAT", clue: "A pet that purrs", minGrade: 1 }, { word: "SUN", clue: "It shines in the day", minGrade: 1 },
  { word: "FROG", clue: "It hops and croaks", minGrade: 1 }, { word: "BOOK", clue: "You read it", minGrade: 1 },
  { word: "PLANT", clue: "It grows from a seed", minGrade: 2 }, { word: "CLOUD", clue: "Fluffy and in the sky", minGrade: 2 },
  { word: "MAGNET", clue: "It attracts iron", minGrade: 3 }, { word: "PLANET", clue: "Earth is one", minGrade: 3 },
  { word: "FRACTION", clue: "Part of a whole", minGrade: 3 }, { word: "HABITAT", clue: "Where an animal lives", minGrade: 3 },
  { word: "VOLCANO", clue: "A mountain that can erupt", minGrade: 4 }, { word: "DECIMAL", clue: "Has a point in it", minGrade: 5 },
  { word: "ENERGY", clue: "What you need to move", minGrade: 4 }, { word: "GALAXY", clue: "A huge group of stars", minGrade: 5 },
  { word: "RAINBOW", clue: "Colors after rain", minGrade: 2 }, { word: "GARDEN", clue: "Where flowers grow", minGrade: 2 },
];

export function wordRounds(seed: number, grade: number, n = 5) {
  const r = mulberry32(seed);
  const pool = WORDS.filter((w) => w.minGrade <= Math.max(grade, 2));
  return shuffle(r, pool).slice(0, n).map((w) => {
    let letters = shuffle(r, w.word.split(""));
    for (let i = 0; i < 5 && letters.join("") === w.word; i++) letters = shuffle(r, w.word.split(""));
    return { ...w, letters };
  });
}

export const LOGIC_PUZZLES: MCRound[] = [
  { prompt: "Mia is taller than Leo. Leo is taller than Sam. Who is the shortest?", options: ["Mia", "Leo", "Sam"], answer: "Sam", explain: "Mia > Leo > Sam, so Sam is shortest." },
  { prompt: "I have 3 sides and 3 corners. What am I?", options: ["Square", "Triangle", "Circle", "Hexagon"], answer: "Triangle", explain: "Triangles have 3 sides and 3 corners." },
  { prompt: "A farmer has 5 hens. Each hen lays 2 eggs. How many eggs?", options: ["7", "10", "12", "3"], answer: "10", explain: "5 groups of 2 = 10." },
  { prompt: "If today is Monday, what day will it be in 3 days?", options: ["Wednesday", "Thursday", "Friday", "Sunday"], answer: "Thursday", explain: "Tuesday, Wednesday, Thursday." },
  { prompt: "All bloops are green. Zim is a bloop. What color is Zim?", options: ["Blue", "Green", "We can't tell", "Red"], answer: "Green", explain: "Every bloop is green, and Zim is a bloop." },
  { prompt: "You face north and turn right. Which way do you face now?", options: ["South", "East", "West", "North"], answer: "East", explain: "A right turn from north points east." },
  { prompt: "Which number is the odd one out: 2, 4, 7, 8, 10?", options: ["2", "7", "8", "10"], answer: "7", explain: "All the others are even." },
  { prompt: "A cube has how many faces?", options: ["4", "6", "8", "12"], answer: "6", explain: "Like a die: top, bottom and 4 sides." },
  { prompt: "Ana has more apples than Ben. Ben has more than Cy. Who has the most?", options: ["Ana", "Ben", "Cy"], answer: "Ana", explain: "Ana > Ben > Cy." },
  { prompt: "What comes next: Jan, Mar, May, Jul, …?", options: ["Aug", "Sep", "Oct", "Jun"], answer: "Sep", explain: "Skip one month each time." },
  { prompt: "A clock shows 3:00. What angle do the hands make?", options: ["A straight line", "A right angle", "No angle", "A circle"], answer: "A right angle", explain: "At 3:00 the hands make a square corner (90°)." },
  { prompt: "Three friends share 12 stickers equally. Then each gives 1 away. How many does each have?", options: ["4", "3", "2", "5"], answer: "3", explain: "12 ÷ 3 = 4 each, then 4 − 1 = 3." },
];

export function logicRounds(seed: number, n = 5): MCRound[] {
  const r = mulberry32(seed);
  return shuffle(r, LOGIC_PUZZLES).slice(0, n).map((p) => ({ ...p, options: shuffle(r, p.options) }));
}

export const IMAGINE_PROMPTS = [
  "Invent a brand-new animal. What does it eat, and where does it live?",
  "Design a robot that helps at school. What are its three super-skills?",
  "If clouds could talk, what would they say about your town?",
  "Draw a map of a secret island. Name three places on it.",
  "Create a new sport that uses a ball and a hula hoop. What are the rules?",
  "What would happen if gravity took a day off?",
  "Design a treehouse with a room for each of your hobbies.",
  "Write a short story where a number is the hero.",
];

export const MEMORY_TILES = [
  { id: "red", label: "Red", cls: "bg-coral-500" },
  { id: "blue", label: "Blue", cls: "bg-sky-500" },
  { id: "green", label: "Green", cls: "bg-mint-500" },
  { id: "yellow", label: "Yellow", cls: "bg-sun-500" },
];
