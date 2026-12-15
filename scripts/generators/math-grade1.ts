import type { Difficulty, Question } from "../../src/content/types";
import { build, choices, distinct, int, nearNumbers, pick, shuffle, type Draft, type Rng } from "../lib/builders";

const EMOJI = ["🍎", "⭐", "🐟", "🌸", "🚗", "🎈", "🐞", "🍪"];
const NAMES = ["Mia", "Leo", "Ava", "Noah", "Zara", "Eli", "Maya", "Sam", "Lily", "Omar"];

function emit(skill: string, groups: Record<Difficulty, Draft[]>): Question[] {
  const out: Question[] = [];
  for (const d of [1, 2, 3] as Difficulty[]) groups[d].forEach((draft, i) => out.push(build(skill, d, i + 1, draft)));
  return out;
}

function counting(r: Rng): Question[] {
  const d1 = distinct(() => {
    if (r() < 0.5) {
      const e = pick(r, EMOJI);
      const n = int(r, 4, 15);
      return {
        type: "numeric", style: "image", prompt: "How many are there? Count carefully!",
        media: { kind: "objects", emoji: e, count: n, alt: `${n} ${e} pictures` },
        answer: { kind: "number", value: n },
        explanation: `Touch and count each one: there are ${n}.`, hint: "Point to each picture as you count so you don't count one twice.",
      };
    }
    const n = int(r, 9, 59);
    const c = choices(String(n + 1), nearNumbers(r, n + 1, [-2, -1, 1, 2, 10]).map(String));
    return { type: "multiple-choice", prompt: `What number comes right after ${n}?`, ...c, explanation: `Counting up by one: ${n}, ${n + 1}.`, hint: "Say the number out loud, then count one more." };
  }, 10);
  const d2 = distinct(() => {
    if (r() < 0.5) {
      const a = int(r, 20, 99);
      let b = int(r, 20, 99);
      if (b === a) b = a + 7 > 99 ? a - 7 : a + 7;
      const big = Math.max(a, b);
      const c = choices(String(big), [String(Math.min(a, b))]);
      return { type: "multiple-choice", prompt: `Which number is greater: ${a} or ${b}?`, ...c, explanation: `Compare the tens first. ${big} has more tens (or the same tens and more ones), so it is greater.`, hint: "Look at the tens digit first." };
    }
    const n = int(r, 21, 110);
    const c = choices(String(n - 1), nearNumbers(r, n - 1, [2, 1, -1, -10]).map(String));
    return { type: "multiple-choice", prompt: `What number comes just before ${n}?`, ...c, explanation: `Counting back by one from ${n} gives ${n - 1}.`, hint: "Count backward by one." };
  }, 10);
  const d3 = distinct(() => {
    const roll = r();
    if (roll < 0.4) {
      const nums = new Set<number>();
      while (nums.size < 4) nums.add(int(r, 11, 120));
      const sorted = [...nums].sort((x, y) => x - y).map(String);
      return {
        type: "ordering", style: "interactive-math", prompt: "Put these numbers in order from least to greatest.",
        items: shuffle(r, sorted), answer: { kind: "ordering", order: sorted },
        explanation: `From least to greatest: ${sorted.join(", ")}. Compare hundreds, then tens, then ones.`, hint: "Find the smallest number first.",
      };
    }
    if (roll < 0.75) {
      const a = int(r, 10, 99);
      let b = int(r, 10, 99);
      if (r() < 0.2) b = a;
      const sym = a > b ? ">" : a < b ? "<" : "=";
      const c = choices(sym, [">", "<", "="].filter((s) => s !== sym));
      return { type: "multiple-choice", prompt: `Which symbol makes this true?  ${a} ☐ ${b}`, ...c, explanation: `${a} ${sym} ${b}. The open side of > or < faces the bigger number.`, hint: "The alligator mouth eats the bigger number!" };
    }
    const start = int(r, 1, 6) * 10;
    const seq = [start, start + 10, start + 20];
    const c = choices(String(start + 30), [String(start + 21), String(start + 31), String(start + 40)]);
    return { type: "multiple-choice", prompt: `Count by tens: ${seq.join(", ")}, __. What comes next?`, ...c, explanation: `Each number goes up by 10, so the next number is ${start + 30}.`, hint: "The tens digit grows by one each time." };
  }, 10);
  return emit("g1.counting", { 1: d1, 2: d2, 3: d3 });
}

function addition(r: Rng): Question[] {
  const d1 = distinct(() => {
    const a = int(r, 1, 6), b = int(r, 1, 10 - a);
    if (r() < 0.5) {
      return { type: "numeric", prompt: `${a} + ${b} = ?`, answer: { kind: "number", value: a + b }, explanation: `Start at ${a} and count on ${b}: the answer is ${a + b}.`, hint: "Start with the bigger number and count on." };
    }
    const e = pick(r, EMOJI);
    return {
      type: "numeric", style: "image", prompt: `There are ${a} here and ${b} more join them. How many altogether?`,
      media: { kind: "objects", emoji: e, count: a + b, alt: `${a + b} ${e} pictures` },
      answer: { kind: "number", value: a + b }, explanation: `${a} + ${b} = ${a + b}.`, hint: "Count all of the pictures.",
    };
  }, 10);
  const d2 = distinct(() => {
    const a = int(r, 5, 9), b = int(r, 11 - a, 9);
    const sum = a + b;
    const c = choices(String(sum), nearNumbers(r, sum, [-1, 1, 2, -2, 10]).map(String));
    return { type: "multiple-choice", prompt: `What is ${a} + ${b}?`, ...c, explanation: `Make a ten: ${a} + ${10 - a} = 10, then add the ${b - (10 - a)} left over to get ${sum}.`, hint: "Can you make a 10 first?" };
  }, 10);
  const d3 = distinct(() => {
    const roll = r();
    if (roll < 0.4) {
      const name = pick(r, NAMES);
      const thing = pick(r, ["stickers", "shells", "crayons", "marbles"]);
      const a = int(r, 6, 12), b = int(r, 3, 20 - a);
      return { type: "numeric", style: "word-problem", prompt: `${name} has ${a} ${thing}. A friend gives ${name} ${b} more. How many ${thing} does ${name} have now?`, answer: { kind: "number", value: a + b }, explanation: `"Gives more" means add: ${a} + ${b} = ${a + b}.`, hint: "Are you putting together or taking away?" };
    }
    if (roll < 0.7) {
      const a = int(r, 2, 7), b = int(r, 2, 7), c2 = int(r, 1, 20 - a - b);
      return { type: "numeric", prompt: `${a} + ${b} + ${c2} = ?`, answer: { kind: "number", value: a + b + c2 }, explanation: `Add two numbers first, then the third: ${a} + ${b} = ${a + b}, and ${a + b} + ${c2} = ${a + b + c2}.`, hint: "Look for two numbers that make 10." };
    }
    const a = int(r, 4, 12), total = int(r, a + 2, 20);
    return { type: "fill-blank", style: "interactive-math", prompt: `Fill in the missing number: ${a} + __ = ${total}`, answer: { kind: "text", accepted: [String(total - a)] }, explanation: `Count up from ${a} to ${total}: that is ${total - a} more.`, hint: `Start at ${a} and count up to ${total}.` };
  }, 10);
  return emit("g1.add", { 1: d1, 2: d2, 3: d3 });
}

function subtraction(r: Rng): Question[] {
  const d1 = distinct(() => {
    const a = int(r, 3, 10), b = int(r, 1, a - 1);
    return { type: "numeric", prompt: `${a} − ${b} = ?`, answer: { kind: "number", value: a - b }, explanation: `Start at ${a} and count back ${b}: ${a - b}.`, hint: "Count backward." };
  }, 10);
  const d2 = distinct(() => {
    const a = int(r, 11, 18), b = int(r, a - 9, 9);
    const c = choices(String(a - b), nearNumbers(r, a - b, [-1, 1, 2, 10]).map(String));
    return { type: "multiple-choice", prompt: `What is ${a} − ${b}?`, ...c, explanation: `Think addition: ${b} + ${a - b} = ${a}, so ${a} − ${b} = ${a - b}.`, hint: `What number plus ${b} makes ${a}?` };
  }, 10);
  const d3 = distinct(() => {
    if (r() < 0.6) {
      const name = pick(r, NAMES);
      const thing = pick(r, ["balloons", "cookies", "apples", "toy cars"]);
      const a = int(r, 11, 20), b = int(r, 2, a - 3);
      return { type: "numeric", style: "word-problem", prompt: `${name} had ${a} ${thing}. ${name} gave away ${b}. How many ${thing} are left?`, answer: { kind: "number", value: a - b }, explanation: `"Gave away" means subtract: ${a} − ${b} = ${a - b}.`, hint: "Are you putting together or taking away?" };
    }
    const a = int(r, 12, 20), ans = int(r, 3, a - 3);
    return { type: "fill-blank", style: "interactive-math", prompt: `Fill in the missing number: ${a} − __ = ${ans}`, answer: { kind: "text", accepted: [String(a - ans)] }, explanation: `${a} − ${a - ans} = ${ans}. Count up from ${ans} to ${a} to find it.`, hint: `How far is it from ${ans} up to ${a}?` };
  }, 10);
  return emit("g1.sub", { 1: d1, 2: d2, 3: d3 });
}

function placeValue(r: Rng): Question[] {
  const d1 = distinct(() => {
    const tens = int(r, 1, 9), ones = int(r, 0, 9);
    const n = tens * 10 + ones;
    return { type: "numeric", style: "diagram", prompt: "What number do these blocks show?", media: { kind: "base-ten", tens, ones, alt: `${tens} ten-rods and ${ones} single cubes` }, answer: { kind: "number", value: n }, explanation: `${tens} tens is ${tens * 10}, plus ${ones} ones makes ${n}.`, hint: "Each long rod is 10. Each small cube is 1." };
  }, 10);
  const d2 = distinct(() => {
    const n = int(r, 21, 99);
    const askTens = r() < 0.5;
    const ans = askTens ? Math.floor(n / 10) : n % 10;
    return { type: "numeric", prompt: `How many ${askTens ? "tens" : "ones"} are in ${n}?`, answer: { kind: "number", value: ans }, explanation: `${n} = ${Math.floor(n / 10)} tens and ${n % 10} ones.`, hint: "The left digit tells the tens; the right digit tells the ones." };
  }, 10);
  const d3 = distinct(() => {
    const tens = int(r, 2, 7), ones = int(r, 11, 18);
    const n = tens * 10 + ones;
    const c = choices(String(n), [String(tens * 10 + (ones % 10)), `${tens}${ones}`, String(n + 10)]);
    return { type: "multiple-choice", prompt: `What number is the same as ${tens} tens and ${ones} ones?`, ...c, explanation: `${ones} ones is 1 ten and ${ones - 10} ones. So we have ${tens + 1} tens and ${ones - 10} ones = ${n}.`, hint: "10 ones can trade for 1 ten." };
  }, 10);
  return emit("g1.place-value", { 1: d1, 2: d2, 3: d3 });
}

const SHAPES = [
  { shape: "triangle", name: "triangle", sides: 3 },
  { shape: "square", name: "square", sides: 4 },
  { shape: "rectangle", name: "rectangle", sides: 4 },
  { shape: "circle", name: "circle", sides: 0 },
  { shape: "pentagon", name: "pentagon", sides: 5 },
  { shape: "hexagon", name: "hexagon", sides: 6 },
  { shape: "rhombus", name: "rhombus", sides: 4 },
  { shape: "trapezoid", name: "trapezoid", sides: 4 },
] as const;

function shapes(r: Rng): Question[] {
  const d1: Draft[] = SHAPES.map((s) => {
    const others = shuffle(r, SHAPES.filter((o) => o.name !== s.name).map((o) => o.name));
    return { type: "multiple-choice", style: "image", prompt: "What is the name of this shape?", media: { kind: "shape", shape: s.shape, alt: `A ${s.name}` }, ...choices(s.name, others), explanation: s.sides ? `A ${s.name} has ${s.sides} straight sides.` : "A circle is perfectly round with no sides or corners.", hint: "Count the sides and corners." } as Draft;
  });
  const d2: Draft[] = [];
  for (const s of SHAPES.filter((x) => x.sides > 0 && x.name !== "rhombus" && x.name !== "trapezoid")) {
    d2.push({ type: "numeric", prompt: `How many sides does a ${s.name} have?`, media: { kind: "shape", shape: s.shape, alt: `A ${s.name}` }, answer: { kind: "number", value: s.sides }, explanation: `A ${s.name} has ${s.sides} sides.`, hint: "Trace each side with your finger." });
    d2.push({ type: "numeric", prompt: `How many corners does a ${s.name} have?`, answer: { kind: "number", value: s.sides }, explanation: `A ${s.name} has ${s.sides} corners — the same number as its sides.`, hint: "Corners are where two sides meet." });
  }
  d2.push({ type: "true-false", prompt: "True or false: A circle has 4 corners.", answer: { kind: "boolean", value: false }, explanation: "A circle is round. It has no corners and no straight sides.", hint: "Picture a wheel." });
  d2.push({ type: "true-false", prompt: "True or false: A triangle has 3 sides.", answer: { kind: "boolean", value: true }, explanation: "Tri means three: a triangle has 3 sides and 3 corners.", hint: "Tri- means three." });
  const d3: Draft[] = [
    { type: "multiple-choice", style: "image", prompt: "What part of the circle is shaded?", media: { kind: "fraction-circle", parts: 2, shaded: 1, alt: "A circle cut into 2 equal parts with 1 part shaded" }, ...choices("one half", ["one fourth", "one whole", "two halves"]), explanation: "The circle is cut into 2 equal parts and 1 is shaded: one half.", hint: "How many equal parts are there?" },
    { type: "multiple-choice", style: "image", prompt: "What part of the circle is shaded?", media: { kind: "fraction-circle", parts: 4, shaded: 1, alt: "A circle cut into 4 equal parts with 1 part shaded" }, ...choices("one fourth", ["one half", "one whole", "four halves"]), explanation: "4 equal parts, 1 shaded: one fourth (also called a quarter).", hint: "How many equal parts are there?" },
    { type: "multiple-choice", style: "image", prompt: "What part of the rectangle is shaded?", media: { kind: "fraction-bar", parts: 4, shaded: 2, alt: "A rectangle cut into 4 equal parts with 2 parts shaded" }, ...choices("two fourths", ["one fourth", "three fourths", "one whole"]), explanation: "4 equal parts, 2 shaded: two fourths — that is the same as one half!", hint: "Count the shaded parts and the total parts." },
    { type: "multiple-choice", prompt: "A pizza is cut into 4 equal slices. What is each slice called?", ...choices("a fourth", ["a half", "a third", "a whole"]), explanation: "When something is cut into 4 equal pieces, each piece is one fourth (a quarter).", hint: "Four equal parts → fourths." },
    { type: "multiple-select", prompt: "Which shapes have exactly 4 sides? Choose all that are correct.", options: [{ id: "a", text: "square" }, { id: "b", text: "rectangle" }, { id: "c", text: "triangle" }, { id: "d", text: "circle" }, { id: "e", text: "rhombus" }], answer: { kind: "options", optionIds: ["a", "b", "e"] }, explanation: "Squares, rectangles and rhombuses all have 4 sides. Triangles have 3; circles have none.", hint: "Picture each shape and count its sides." },
    { type: "true-false", prompt: "True or false: If you cut a sandwich into 2 equal parts, each part is one half.", answer: { kind: "boolean", value: true }, explanation: "2 equal parts → each is one half.", hint: "Two equal parts are called halves." },
    { type: "true-false", prompt: "True or false: Fourths are bigger pieces than halves of the same cookie.", answer: { kind: "boolean", value: false }, explanation: "Cutting into more pieces makes each piece smaller, so fourths are smaller than halves.", hint: "Would you get a bigger piece if you share with 2 friends or 4?" },
  ];
  return emit("g1.shapes", { 1: d1, 2: d2, 3: d3 });
}

const t = (h: number, m: number) => `${h}:${String(m).padStart(2, "0")}`;
const wrap = (h: number) => ((h - 1 + 12) % 12) + 1;

function time(r: Rng): Question[] {
  const d1 = distinct(() => {
    const h = int(r, 1, 12);
    return { type: "multiple-choice", style: "image", prompt: "What time does the clock show?", media: { kind: "clock", hour: h, minute: 0, alt: `An analog clock showing ${h} o'clock` }, ...choices(t(h, 0), [t(wrap(h + 1), 0), t(h, 30), t(12, h === 12 ? 30 : 0)].filter((x) => x !== t(h, 0)).concat(t(wrap(h - 1), 0))), explanation: `The short hand points to ${h} and the long hand points to 12, so it is ${h} o'clock (${t(h, 0)}).`, hint: "The short hand shows the hour." };
  }, 10);
  const d2 = distinct(() => {
    const h = int(r, 1, 12);
    return { type: "multiple-choice", style: "image", prompt: "What time does the clock show?", media: { kind: "clock", hour: h, minute: 30, alt: `An analog clock showing half past ${h}` }, ...choices(t(h, 30), [t(wrap(h + 1), 30), t(h, 0), t(6, h)].filter((x) => x !== t(h, 30))), explanation: `The long hand points to 6, which means 30 minutes. The short hand is just past ${h}. It is half past ${h} (${t(h, 30)}).`, hint: "When the long hand points to 6, it is half past." };
  }, 10);
  const d3 = distinct(() => {
    const h = int(r, 1, 11);
    const half = r() < 0.5;
    const ans = half ? t(h, 30) : t(h + 1, 0);
    return { type: "multiple-choice", style: "word-problem", prompt: `It is ${t(h, 0)}. What time will it be in ${half ? "half an hour" : "1 hour"}?`, ...choices(ans, [t(h + 1, 30), t(h, 30), t(h + 1, 0), t(wrap(h - 1), 0)].filter((x) => x !== ans)), explanation: half ? `Half an hour is 30 minutes. ${t(h, 0)} + 30 minutes = ${ans}.` : `One hour later the short hand moves to ${h + 1}: ${ans}.`, hint: "1 hour = 60 minutes. Half an hour = 30 minutes." };
  }, 10);
  return emit("g1.time", { 1: d1, 2: d2, 3: d3 });
}

export function generateMathGrade1(r: Rng): Question[] {
  return [...counting(r), ...addition(r), ...subtraction(r), ...placeValue(r), ...shapes(r), ...time(r)];
}
