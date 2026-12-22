import type { Difficulty, Question } from "../../src/content/types";
import { build, choices, distinct, int, nearNumbers, pick, shuffle, type Draft, type Rng } from "../lib/builders";

/**
 * Level 2 maths: the bridge between Level 1 (numbers to 120, facts to 20)
 * and Level 3 (multiplication, fractions). Answers are computed here.
 */
const NAMES = ["Mia", "Leo", "Ava", "Noah", "Zara", "Eli", "Maya", "Sam", "Lily", "Omar", "Priya", "Kai"];
const EMOJI = ["🍎", "⭐", "🐟", "🌸", "🚗", "🎈", "🐞", "🍪"];

function emit(skill: string, groups: Record<Difficulty, Draft[]>): Question[] {
  const out: Question[] = [];
  for (const d of [1, 2, 3] as Difficulty[]) groups[d].forEach((draft, i) => out.push(build(skill, d, i + 1, draft)));
  return out;
}

const nums = (xs: number[]) => xs.map(String);

function placeValue(r: Rng): Question[] {
  const d1 = distinct(() => {
    const h = int(r, 1, 4), t = int(r, 0, 9), o = int(r, 0, 9), n = h * 100 + t * 10 + o;
    return { type: "numeric", style: "diagram", prompt: "What number do these blocks show?", media: { kind: "base-ten", hundreds: h, tens: t, ones: o, alt: `${h} hundred flats, ${t} ten-rods and ${o} single cubes` }, answer: { kind: "number", value: n }, explanation: `${h} hundreds = ${h * 100}, ${t} tens = ${t * 10}, ${o} ones = ${o}. Together: ${n}.`, hint: "A flat is 100, a rod is 10 and a cube is 1." };
  }, 10);
  const d2 = distinct(() => {
    const digits = [int(r, 1, 9), int(r, 1, 9), int(r, 1, 9)], n = digits[0] * 100 + digits[1] * 10 + digits[2];
    if (r() < 0.5) {
      const place = pick(r, ["hundreds", "tens", "ones"] as const);
      const i = { hundreds: 0, tens: 1, ones: 2 }[place];
      const val = digits[i] * [100, 10, 1][i];
      return { type: "multiple-choice", prompt: `What is the value of the ${place} digit in ${n}?`, ...choices(String(val), nums([digits[i], val * 10, digits[(i + 1) % 3] * [100, 10, 1][i]]).filter((x) => x !== String(val))), explanation: `In ${n} the ${place} digit is ${digits[i]}, so it is worth ${val}.`, hint: "Hundreds, tens, ones: read the places from left to right." } as Draft;
    }
    return { type: "multiple-choice", prompt: `Which is ${n} in expanded form?`, ...choices(`${digits[0] * 100} + ${digits[1] * 10} + ${digits[2]}`, [`${digits[0]} + ${digits[1]} + ${digits[2]}`, `${digits[0] * 100} + ${digits[1]} + ${digits[2] * 10}`, `${digits[0] * 10} + ${digits[1] * 10} + ${digits[2]}`]), explanation: `${n} = ${digits[0]} hundreds + ${digits[1]} tens + ${digits[2]} ones = ${digits[0] * 100} + ${digits[1] * 10} + ${digits[2]}.`, hint: "Write what each digit is worth, then add them." };
  }, 10);
  const d3 = distinct(() => {
    const roll = r();
    if (roll < 0.4) {
      const set = new Set<number>();
      while (set.size < 4) set.add(int(r, 100, 999));
      const sorted = [...set].sort((a, b) => a - b).map(String);
      return { type: "ordering", style: "interactive-math", prompt: "Put these numbers in order from least to greatest.", items: shuffle(r, sorted), answer: { kind: "ordering", order: sorted }, explanation: `Least to greatest: ${sorted.join(", ")}. Compare hundreds first, then tens, then ones.`, hint: "Look at the hundreds digit first." };
    }
    if (roll < 0.7) {
      const start = int(r, 1, 8) * 100 + int(r, 0, 9) * 10, step = pick(r, [5, 10, 100]);
      const seq = [start, start + step, start + 2 * step];
      const ans = start + 3 * step;
      return { type: "multiple-choice", prompt: `Skip count: ${seq.join(", ")}, __. What comes next?`, ...choices(String(ans), nums(nearNumbers(r, ans, [1, -step, step, 10 === step ? 100 : 10]))), explanation: `Each number goes up by ${step}, so the next one is ${ans}.`, hint: "How much bigger is each number than the one before?" };
    }
    const a = int(r, 100, 999);
    let b = a + pick(r, [-100, 100, -10, 10, -1, 1, -90, 90]);
    if (b < 100 || b > 999) b = a + 9;
    const sym = a > b ? ">" : "<";
    return { type: "multiple-choice", prompt: `Which symbol makes this true?  ${a} ☐ ${b}`, ...choices(sym, [">", "<", "="].filter((s) => s !== sym)), explanation: `${a} ${sym} ${b}. Compare the hundreds, then the tens, then the ones.`, hint: "Find the first place where the digits are different." };
  }, 10);
  return emit("g2.place-value", { 1: d1, 2: d2, 3: d3 });
}

function addSub(r: Rng): Question[] {
  const d1 = distinct(() => {
    let a = int(r, 10, 60);
    if (a % 10 === 9) a -= 1;
    const b = int(r, 1, 9 - (a % 10)) + int(r, 0, 3) * 10;
    if (r() < 0.5) return { type: "numeric", prompt: `${a} + ${b} = ?`, answer: { kind: "number", value: a + b }, explanation: `Add the tens, then the ones: ${a} + ${b} = ${a + b}.`, hint: "Add the ones first, then the tens." };
    const big = a + b;
    return { type: "numeric", prompt: `${big} − ${b} = ?`, answer: { kind: "number", value: a }, explanation: `Take away the tens, then the ones: ${big} − ${b} = ${a}.`, hint: "Subtract the ones first, then the tens." };
  }, 10);
  const d2 = distinct(() => {
    if (r() < 0.5) {
      // Adding with regrouping (the ones make a new ten).
      let a = int(r, 15, 68);
      if (a % 10 === 0) a += 1;
      const onesA = a % 10, b = int(r, 1, 3) * 10 + int(r, Math.max(1, 10 - onesA), 9);
      return { type: "numeric", prompt: `${a} + ${b} = ?`, answer: { kind: "number", value: a + b }, explanation: `${onesA} + ${b % 10} = ${onesA + (b % 10)} ones, which makes a new ten. Then add the tens: ${a} + ${b} = ${a + b}.`, hint: "If the ones add up to 10 or more, make a new ten." };
    }
    // Subtracting with regrouping (borrow a ten).
    let a = int(r, 41, 98);
    if (a % 10 === 9) a -= 1;
    const onesA = a % 10, bOnes = int(r, Math.min(onesA + 1, 9), 9), b = int(r, 1, Math.floor(a / 10) - 2) * 10 + bOnes;
    return { type: "numeric", prompt: `${a} − ${b} = ?`, answer: { kind: "number", value: a - b }, explanation: `There are not enough ones, so break a ten into 10 ones. ${a} − ${b} = ${a - b}.`, hint: "Not enough ones? Trade one ten for ten ones." };
  }, 10);
  const d3 = distinct(() => {
    const roll = r();
    if (roll < 0.35) {
      const a = int(r, 12, 45), b = int(r, 12, 45), c = int(r, 5, 25);
      return { type: "numeric", prompt: `${a} + ${b} + ${c} = ?`, answer: { kind: "number", value: a + b + c }, explanation: `${a} + ${b} = ${a + b}, then ${a + b} + ${c} = ${a + b + c}.`, hint: "Add two numbers first, then add the third." };
    }
    if (roll < 0.7) {
      const total = int(r, 40, 99), part = int(r, 11, total - 11);
      return { type: "numeric", style: "interactive-math", prompt: `Find the missing number: ${part} + __ = ${total}`, answer: { kind: "number", value: total - part }, explanation: `Count up from ${part} to ${total}, or subtract: ${total} − ${part} = ${total - part}.`, hint: "Subtraction undoes addition." };
    }
    const a = int(r, 101, 899), b = int(r, 1, 9) * 10;
    const up = r() < 0.5;
    return { type: "numeric", prompt: `${a} ${up ? "+" : "−"} ${b} = ?`, answer: { kind: "number", value: up ? a + b : a - b }, explanation: `Only the tens (and maybe the hundreds) change: ${a} ${up ? "+" : "−"} ${b} = ${up ? a + b : a - b}.`, hint: `Count ${up ? "on" : "back"} by tens.` };
  }, 10);
  return emit("g2.add-sub", { 1: d1, 2: d2, 3: d3 });
}

function wordProblems(r: Rng): Question[] {
  const things = ["stickers", "marbles", "shells", "crayons", "stamps", "beads"];
  const d1 = distinct(() => {
    const name = pick(r, NAMES), thing = pick(r, things), a = int(r, 12, 40), b = int(r, 5, 30);
    if (r() < 0.5) return { type: "numeric", style: "word-problem", prompt: `${name} has ${a} ${thing}. A friend gives ${name} ${b} more. How many ${thing} does ${name} have now?`, answer: { kind: "number", value: a + b }, explanation: `"More" means add: ${a} + ${b} = ${a + b} ${thing}.`, hint: "Is the number getting bigger or smaller?" };
    const big = a + b;
    return { type: "numeric", style: "word-problem", prompt: `${name} had ${big} ${thing} and gave away ${b}. How many are left?`, answer: { kind: "number", value: a }, explanation: `"Gave away" means take away: ${big} − ${b} = ${a} ${thing}.`, hint: "Giving some away makes the number smaller." };
  }, 10);
  const d2 = distinct(() => {
    const [n1, n2] = shuffle(r, NAMES), thing = pick(r, things), a = int(r, 20, 60), diff = int(r, 6, 25);
    if (r() < 0.5) return { type: "numeric", style: "word-problem", prompt: `${n1} has ${a + diff} ${thing}. ${n2} has ${a}. How many more ${thing} does ${n1} have than ${n2}?`, answer: { kind: "number", value: diff }, explanation: `To compare, subtract: ${a + diff} − ${a} = ${diff}.`, hint: "\"How many more\" means find the difference." };
    return { type: "numeric", style: "word-problem", prompt: `${n2} has ${a} ${thing}. ${n1} has ${diff} more than ${n2}. How many ${thing} does ${n1} have?`, answer: { kind: "number", value: a + diff }, explanation: `${n1} has ${diff} more, so add: ${a} + ${diff} = ${a + diff}.`, hint: "\"More than\" here means add to find the bigger amount." };
  }, 10);
  const d3 = distinct(() => {
    const name = pick(r, NAMES), thing = pick(r, things), a = int(r, 25, 60), b = int(r, 10, 30), c = int(r, 5, Math.min(20, a + b - 5));
    if (r() < 0.5) return { type: "numeric", style: "word-problem", prompt: `${name} had ${a} ${thing}. ${name} bought ${b} more, then gave ${c} to a little brother. How many ${thing} does ${name} have now?`, answer: { kind: "number", value: a + b - c }, explanation: `Two steps: ${a} + ${b} = ${a + b}, then ${a + b} − ${c} = ${a + b - c}.`, hint: "Do one step at a time: first the buying, then the giving." };
    const total = a + b;
    return { type: "numeric", style: "word-problem", prompt: `A class collected ${total} ${thing} in two days. They collected ${a} on Monday. How many did they collect on Tuesday?`, answer: { kind: "number", value: b }, explanation: `The two days together make ${total}. ${total} − ${a} = ${b}.`, hint: "You know the total and one part. Find the other part." };
  }, 10);
  return emit("g2.word-problems", { 1: d1, 2: d2, 3: d3 });
}

function groups(r: Rng): Question[] {
  const d1 = distinct(() => {
    if (r() < 0.5) {
      const n = int(r, 4, 20), even = n % 2 === 0, e = pick(r, EMOJI);
      return { type: "multiple-choice", style: "image", prompt: `Is the number of pictures even or odd?`, media: { kind: "objects", emoji: e, count: n, alt: `${n} ${e} pictures` }, ...choices(even ? "even" : "odd", [even ? "odd" : "even"]), explanation: `There are ${n}. ${even ? `They pair up with none left over, so ${n} is even.` : `When you make pairs, one is left over, so ${n} is odd.`}`, hint: "Try to put them in pairs. Is one left over?" } as Draft;
    }
    const n = int(r, 11, 49), even = n % 2 === 0;
    return { type: "multiple-choice", prompt: `Is ${n} even or odd?`, ...choices(even ? "even" : "odd", [even ? "odd" : "even"]), explanation: `Look at the ones digit: ${n % 10}. ${even ? "0, 2, 4, 6 and 8 are even." : "1, 3, 5, 7 and 9 are odd."}`, hint: "Only the ones digit matters." };
  }, 10);
  const d2 = distinct(() => {
    const rows = int(r, 2, 5), cols = int(r, 2, 5);
    if (r() < 0.6) return { type: "numeric", style: "diagram", prompt: "How many dots are in this array? Add the rows.", media: { kind: "array", rows, cols, alt: `An array with ${rows} rows of ${cols} dots` }, answer: { kind: "number", value: rows * cols }, explanation: `${rows} rows of ${cols}: ${Array(rows).fill(cols).join(" + ")} = ${rows * cols}.`, hint: "Count one row, then keep adding that number for each row." };
    return { type: "multiple-choice", style: "diagram", prompt: "Which addition matches this array?", media: { kind: "array", rows, cols, alt: `An array with ${rows} rows of ${cols} dots` }, ...choices(Array(rows).fill(cols).join(" + "), [Array(cols + 1).fill(rows).join(" + "), `${rows} + ${cols}`, Array(rows).fill(cols + 1).join(" + ")]), explanation: `There are ${rows} rows and each row has ${cols}, so add ${cols} ${rows} times.`, hint: "How many dots in one row? How many rows?" };
  }, 10);
  const d3 = distinct(() => {
    const roll = r();
    if (roll < 0.5) {
      const step = pick(r, [2, 5, 10]), start = step * int(r, 1, 8);
      const seq = [start, start + step, start + 2 * step, start + 3 * step];
      return { type: "numeric", prompt: `Skip count by ${step}s: ${seq.join(", ")}, __`, answer: { kind: "number", value: start + 4 * step }, explanation: `Add ${step} each time: ${start + 3 * step} + ${step} = ${start + 4 * step}.`, hint: `Keep adding ${step}.` };
    }
    const name = pick(r, NAMES), g = int(r, 3, 5), each = int(r, 2, 5);
    return { type: "numeric", style: "word-problem", prompt: `${name} puts ${each} apples in each of ${g} baskets. How many apples is that altogether?`, answer: { kind: "number", value: g * each }, explanation: `${g} equal groups of ${each}: ${Array(g).fill(each).join(" + ")} = ${g * each}.`, hint: "Add the same number once for every basket." };
  }, 10);
  return emit("g2.groups", { 1: d1, 2: d2, 3: d3 });
}

const t = (h: number, m: number) => `${h}:${String(m).padStart(2, "0")}`;
const wrap = (h: number) => ((h - 1 + 12) % 12) + 1;

function time(r: Rng): Question[] {
  const d1 = distinct(() => {
    const h = int(r, 1, 12), m = pick(r, [0, 15, 30, 45]);
    return { type: "multiple-choice", style: "image", prompt: "What time does the clock show?", media: { kind: "clock", hour: h, minute: m, alt: `An analog clock showing ${t(h, m)}` }, ...choices(t(h, m), [t(wrap(h + 1), m), t(h, (m + 30) % 60), t(m === 0 ? 12 : m / 5, h * 5 === 60 ? 0 : h * 5)].filter((x) => x !== t(h, m))), explanation: `The short hand is at ${h}${m ? " (a little past)" : ""}. The long hand points to ${m === 0 ? 12 : m / 5}, which is ${m} minutes. It is ${t(h, m)}.`, hint: "Each number on the clock is 5 minutes for the long hand." };
  }, 10);
  const d2 = distinct(() => {
    const h = int(r, 1, 12), m = 5 * int(r, 1, 11);
    return { type: "multiple-choice", style: "image", prompt: "What time does the clock show? (Count by fives!)", media: { kind: "clock", hour: h, minute: m, alt: `An analog clock showing ${t(h, m)}` }, ...choices(t(h, m), [t(h, (m + 5) % 60), t(wrap(h + 1), m), t(h, m / 5)].filter((x) => x !== t(h, m))), explanation: `The long hand points to ${m / 5}. Count by fives: ${m / 5} × 5 = ${m} minutes. It is ${t(h, m)}.`, hint: "Count 5, 10, 15… up to the long hand." };
  }, 10);
  const d3 = distinct(() => {
    const acts = [["eat breakfast", "a.m."], ["go to bed", "p.m."], ["eat dinner", "p.m."], ["wake up", "a.m."], ["go to school", "a.m."], ["watch the sunset", "p.m."]] as const;
    if (r() < 0.4) {
      const [act, ap] = pick(r, acts);
      return { type: "multiple-choice", prompt: `Would you usually ${act} at 7:00 a.m. or 7:00 p.m.?`, ...choices(`7:00 ${ap}`, [`7:00 ${ap === "a.m." ? "p.m." : "a.m."}`]), explanation: `a.m. is the morning (midnight to noon) and p.m. is the afternoon and evening. You usually ${act} in the ${ap === "a.m." ? "morning" : "evening"}.`, hint: "a.m. = morning. p.m. = afternoon and evening." } as Draft;
    }
    const h = int(r, 1, 10), m = pick(r, [0, 15, 30]), add = pick(r, [15, 30, 60, 45]);
    const total = h * 60 + m + add, ans = t(wrap(Math.floor(total / 60)), total % 60);
    return { type: "multiple-choice", style: "word-problem", prompt: `A movie starts at ${t(h, m)}. ${pick(r, NAMES)} arrives ${add === 60 ? "1 hour" : `${add} minutes`} later. What time is that?`, ...choices(ans, [t(wrap(Math.floor(total / 60) + 1), total % 60), t(h, (m + add / 3) % 60), t(wrap(h + 2), m)].filter((x) => x !== ans)), explanation: `${t(h, m)} + ${add} minutes = ${ans}.`, hint: "60 minutes make 1 hour." };
  }, 10);
  return emit("g2.time", { 1: d1, 2: d2, 3: d3 });
}

// Money: coins in cents (1, 5, 10 and 25), plus bills in whole units. Uses
// "cents" and "¢" so it reads naturally with many currencies that use 100 cents.
function money(r: Rng): Question[] {
  const coin = { penny: 1, nickel: 5, dime: 10, quarter: 25 } as const;
  const d1 = distinct(() => {
    const d = int(r, 1, 4), p = int(r, 0, 6);
    const v = d * 10 + p;
    return { type: "numeric", prompt: `How many cents is ${d} ten-cent coin${d > 1 ? "s" : ""} and ${p} one-cent coin${p === 1 ? "" : "s"}?`, answer: { kind: "number", value: v }, unit: "¢", explanation: `Count the tens first: ${Array(d).fill(10).join(" + ")} = ${d * 10}. Then add ${p} ones: ${v}¢.`, hint: "Count by tens, then by ones." };
  }, 10);
  const d2 = distinct(() => {
    const names = shuffle(r, Object.keys(coin) as (keyof typeof coin)[]).slice(0, 3);
    const counts = names.map(() => int(r, 1, 3));
    const v = names.reduce((s, n, i) => s + coin[n] * counts[i], 0);
    const plural = (k: number, n: string) => (k === 1 ? n : n === "penny" ? "pennies" : `${n}s`);
    const words = names.map((n, i) => `${counts[i]} ${plural(counts[i], n)}`);
    return { type: "numeric", prompt: `A quarter is 25¢, a dime is 10¢, a nickel is 5¢ and a penny is 1¢. How much money is ${words.join(", ")}?`, answer: { kind: "number", value: v }, unit: "¢", explanation: names.map((n, i) => `${counts[i]} × ${coin[n]}¢ = ${counts[i] * coin[n]}¢`).join("; ") + `. Total: ${v}¢.`, hint: "Start with the coin worth the most, then count on." };
  }, 10);
  const d3 = distinct(() => {
    const name = pick(r, NAMES);
    if (r() < 0.5) {
      const price = int(r, 11, 89);
      return { type: "numeric", style: "word-problem", prompt: `${name} pays for a ${price}¢ pencil with a 1-dollar coin (100¢). How much change should ${name} get?`, answer: { kind: "number", value: 100 - price }, unit: "¢", explanation: `100¢ − ${price}¢ = ${100 - price}¢. You can count up from ${price} to 100.`, hint: "Count up from the price to 100." };
    }
    const a = int(r, 2, 9), b = int(r, 2, 9), c = int(r, 1, 5);
    return { type: "numeric", style: "word-problem", prompt: `${name} has ${a} one-dollar bills, ${b} five-dollar bills and ${c} ten-dollar bills. How many dollars is that?`, answer: { kind: "number", value: a + 5 * b + 10 * c }, unit: "dollars", explanation: `${c} × 10 = ${10 * c}, ${b} × 5 = ${5 * b}, ${a} × 1 = ${a}. Total: ${a + 5 * b + 10 * c} dollars.`, hint: "Count the biggest bills first." };
  }, 10);
  return emit("g2.money", { 1: d1, 2: d2, 3: d3 });
}

export function generateMathGrade2(r: Rng): Question[] {
  return [...placeValue(r), ...addSub(r), ...wordProblems(r), ...groups(r), ...time(r), ...money(r)];
}
