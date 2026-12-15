import type { Difficulty, Question } from "../../src/content/types";
import { build, choices, distinct, fracDistractors, fracText, int, nearNumbers, pick, simplify, type Draft, type Rng } from "../lib/builders";

const NAMES = ["Priya", "Jamal", "Sofia", "Ben", "Hana", "Diego", "Grace", "Kai", "Nora", "Tariq"];

function emit(skill: string, groups: Record<Difficulty, Draft[]>): Question[] {
  const out: Question[] = [];
  for (const d of [1, 2, 3] as Difficulty[]) groups[d].forEach((draft, i) => out.push(build(skill, d, i + 1, draft)));
  return out;
}

function multiply(r: Rng): Question[] {
  const d1 = distinct(() => {
    const a = pick(r, [2, 5, 10]), b = int(r, 2, 10);
    return { type: "numeric", prompt: `${a} × ${b} = ?`, answer: { kind: "number", value: a * b }, explanation: `${a} × ${b} means ${b} groups of ${a}... or ${a} groups of ${b}: ${a * b}.`, hint: `Skip-count by ${a}.` };
  }, 12);
  const d2 = distinct(() => {
    if (r() < 0.45) {
      const rows = int(r, 3, 6), cols = int(r, 3, 8);
      return { type: "numeric", style: "diagram", prompt: "How many dots are in this array?", media: { kind: "array", rows, cols, alt: `An array of dots with ${rows} rows and ${cols} columns` }, answer: { kind: "number", value: rows * cols }, explanation: `${rows} rows of ${cols} is ${rows} × ${cols} = ${rows * cols}.`, hint: "Count one row, then multiply by the number of rows." };
    }
    const a = int(r, 3, 9), b = int(r, 3, 9);
    const c = choices(String(a * b), nearNumbers(r, a * b, [-a, a, -b, b, 1]).map(String));
    return { type: "multiple-choice", prompt: `What is ${a} × ${b}?`, ...c, explanation: `${a} × ${b} = ${a * b}. Tip: if you know ${a} × ${b - 1} = ${a * (b - 1)}, just add one more ${a}.`, hint: "Use a fact you already know and adjust." };
  }, 12);
  const d3 = distinct(() => {
    const roll = r();
    if (roll < 0.4) {
      const name = pick(r, NAMES);
      const groups = int(r, 3, 9), each = int(r, 3, 9);
      const [thing, holder] = pick(r, [["pencils", "boxes"], ["eggs", "cartons"], ["flowers", "vases"], ["stickers", "pages"]] as const);
      return { type: "numeric", style: "word-problem", prompt: `${name} has ${groups} ${holder}. Each holds ${each} ${thing}. How many ${thing} are there in all?`, answer: { kind: "number", value: groups * each }, explanation: `Equal groups → multiply: ${groups} × ${each} = ${groups * each}.`, hint: "Are the groups equal? Then multiply." };
    }
    if (roll < 0.7) {
      const a = int(r, 3, 9), b = int(r, 3, 9);
      return { type: "fill-blank", style: "interactive-math", prompt: `Find the missing factor: ${a} × __ = ${a * b}`, answer: { kind: "text", accepted: [String(b)] }, explanation: `${a} × ${b} = ${a * b}, so the missing factor is ${b}. You can also think ${a * b} ÷ ${a} = ${b}.`, hint: "Think: what times this number makes the product?" };
    }
    const a = int(r, 2, 9), t = int(r, 2, 9) * 10;
    return { type: "numeric", prompt: `${a} × ${t} = ?`, answer: { kind: "number", value: a * t }, explanation: `${a} × ${t / 10} tens = ${a * (t / 10)} tens = ${a * t}.`, hint: `Multiply ${a} × ${t / 10}, then think in tens.` };
  }, 12);
  return emit("g3.multiply", { 1: d1, 2: d2, 3: d3 });
}

function divide(r: Rng): Question[] {
  const d1 = distinct(() => {
    const d = pick(r, [2, 5, 10]), q = int(r, 2, 10);
    return { type: "numeric", prompt: `${d * q} ÷ ${d} = ?`, answer: { kind: "number", value: q }, explanation: `${d} × ${q} = ${d * q}, so ${d * q} ÷ ${d} = ${q}.`, hint: `What number times ${d} makes ${d * q}?` };
  }, 12);
  const d2 = distinct(() => {
    const d = int(r, 3, 9), q = int(r, 3, 9);
    const c = choices(String(q), nearNumbers(r, q, [-1, 1, 2, -2, d]).map(String));
    return { type: "multiple-choice", prompt: `What is ${d * q} ÷ ${d}?`, ...c, explanation: `Division undoes multiplication: ${d} × ${q} = ${d * q}, so ${d * q} ÷ ${d} = ${q}.`, hint: "Think of the multiplication fact." };
  }, 12);
  const d3 = distinct(() => {
    if (r() < 0.6) {
      const name = pick(r, NAMES);
      const d = int(r, 3, 8), q = int(r, 3, 9);
      const thing = pick(r, ["crackers", "marbles", "stickers", "grapes"]);
      return { type: "numeric", style: "word-problem", prompt: `${name} shares ${d * q} ${thing} equally among ${d} friends. How many ${thing} does each friend get?`, answer: { kind: "number", value: q }, explanation: `Sharing equally → divide: ${d * q} ÷ ${d} = ${q}.`, hint: "Sharing equally means dividing." };
    }
    const d = int(r, 3, 9), q = int(r, 3, 9);
    return { type: "fill-blank", style: "interactive-math", prompt: `Fill in the missing number: ${d * q} ÷ __ = ${q}`, answer: { kind: "text", accepted: [String(d)] }, explanation: `${d * q} ÷ ${d} = ${q} because ${d} × ${q} = ${d * q}.`, hint: `What times ${q} makes ${d * q}?` };
  }, 12);
  return emit("g3.divide", { 1: d1, 2: d2, 3: d3 });
}

function fractions(r: Rng): Question[] {
  const d1 = distinct(() => {
    const parts = pick(r, [2, 3, 4, 6, 8]), shaded = int(r, 1, parts - 1);
    const kind = r() < 0.5 ? "fraction-bar" : "fraction-circle";
    const c = choices(`${shaded}/${parts}`, [`${parts}/${shaded}`, `${parts - shaded}/${parts}`, `${shaded}/${parts + 1}`, `1/${parts}`]);
    return { type: "multiple-choice", style: "image", prompt: "What fraction of the shape is shaded?", media: { kind, parts, shaded, alt: `A shape cut into ${parts} equal parts with ${shaded} shaded` }, ...c, explanation: `There are ${parts} equal parts (the denominator) and ${shaded} are shaded (the numerator): ${shaded}/${parts}.`, hint: "Bottom number = total equal parts. Top number = shaded parts." } as Draft;
  }, 12);
  const d2 = distinct(() => {
    if (r() < 0.5) {
      const d = pick(r, [3, 4, 6, 8]), a = int(r, 1, d - 1);
      let b = int(r, 1, d - 1);
      if (b === a) b = a === 1 ? 2 : a - 1;
      const big = Math.max(a, b);
      return { type: "multiple-choice", prompt: `Which fraction is greater: ${a}/${d} or ${b}/${d}?`, ...choices(`${big}/${d}`, [`${Math.min(a, b)}/${d}`, "They are equal"]), explanation: `Same-size pieces (${d}ths): more pieces is more. ${big}/${d} is greater.`, hint: "The pieces are the same size. Who has more pieces?" };
    }
    const n = int(r, 1, 3), [d1v, d2v] = pick(r, [[2, 4], [3, 6], [4, 8], [2, 8], [3, 8], [4, 6]] as const);
    if (n >= d1v) return { type: "multiple-choice", prompt: `Which fraction is greater: 1/${d1v} or 1/${d2v}?`, ...choices(`1/${d1v}`, [`1/${d2v}`, "They are equal"]), explanation: `Fewer pieces means bigger pieces, so 1/${d1v} is greater than 1/${d2v}.`, hint: "Would you rather share a pizza with fewer or more friends?" };
    return { type: "multiple-choice", prompt: `Which fraction is greater: ${n}/${d1v} or ${n}/${d2v}?`, ...choices(`${n}/${d1v}`, [`${n}/${d2v}`, "They are equal"]), explanation: `Same number of pieces, but ${d1v}ths are bigger than ${d2v}ths, so ${n}/${d1v} is greater.`, hint: "Same number of pieces — which pieces are bigger?" };
  }, 12);
  const d3 = distinct(() => {
    const roll = r();
    if (roll < 0.45) {
      const [n, d] = pick(r, [[1, 2], [1, 3], [2, 3], [1, 4], [3, 4]] as const);
      // Grade 3 works with denominators 2, 3, 4, 6 and 8 only.
      const k = pick(r, [2, 3, 4].filter((x) => [4, 6, 8].includes(d * x)));
      const c = choices(`${n * k}/${d * k}`, fracDistractors([n, d], [[n + 1, d * k], [n, d * k], [n * k + 1, d * k], [n * k - 1, d * k]]).filter((t) => !t.includes(" ")));
      return { type: "multiple-choice", prompt: `Which fraction is equivalent to ${n}/${d}?`, media: { kind: "fraction-bar", parts: d, shaded: n, alt: `A bar showing ${n}/${d}` }, ...c, explanation: `${n}/${d} = ${n * k}/${d * k} because each piece was split into ${k} smaller pieces (multiply top and bottom by ${k}).`, hint: "Multiply the top and bottom by the same number." } as Draft;
    }
    if (roll < 0.75) {
      const [n, d, target] = pick(r, [[1, 2, 4], [1, 2, 6], [1, 2, 8], [1, 3, 6], [2, 3, 6], [1, 4, 8], [3, 4, 8]] as const);
      return { type: "fill-blank", style: "interactive-math", prompt: `Fill in the missing numerator: ${n}/${d} = __/${target}`, answer: { kind: "text", accepted: [String((n * target) / d)] }, explanation: `${d} × ${target / d} = ${target}, so multiply the top by ${target / d} too: ${n} × ${target / d} = ${(n * target) / d}.`, hint: `How many times bigger is ${target} than ${d}?` };
    }
    const w = int(r, 1, 3), d = pick(r, [2, 3, 4, 6]);
    return { type: "numeric", prompt: `What whole number is equal to ${w * d}/${d}?`, answer: { kind: "number", value: w }, explanation: `${d}/${d} makes 1 whole, so ${w * d}/${d} makes ${w} wholes.`, hint: `How many groups of ${d}/${d} are there?` };
  }, 12);
  return emit("g3.fractions", { 1: d1, 2: d2, 3: d3 });
}

function areaPerimeter(r: Rng): Question[] {
  const d1 = distinct(() => {
    const w = int(r, 2, 7), h = int(r, 2, 5);
    return { type: "numeric", style: "diagram", prompt: "Each small square is 1 square unit. What is the area of the rectangle?", media: { kind: "grid-rect", width: w, height: h, alt: `A rectangle ${w} squares wide and ${h} squares tall` }, answer: { kind: "number", value: w * h }, unit: "square units", explanation: `${h} rows of ${w} squares: ${h} × ${w} = ${w * h} square units.`, hint: "Count the squares in one row, then multiply by the rows." };
  }, 12);
  const d2 = distinct(() => {
    const w = int(r, 3, 12), h = int(r, 2, 9);
    if (r() < 0.5) return { type: "numeric", prompt: `A rectangle is ${w} cm long and ${h} cm wide. What is its perimeter?`, answer: { kind: "number", value: 2 * (w + h) }, unit: "cm", explanation: `Perimeter is the distance around: ${w} + ${h} + ${w} + ${h} = ${2 * (w + h)} cm.`, hint: "Add all four sides." };
    return { type: "numeric", prompt: `A rectangle is ${w} cm long and ${h} cm wide. What is its area?`, answer: { kind: "number", value: w * h }, unit: "sq cm", explanation: `Area = length × width = ${w} × ${h} = ${w * h} square cm.`, hint: "Area = length × width." };
  }, 12);
  const d3 = distinct(() => {
    if (r() < 0.5) {
      const w = int(r, 3, 9), h = int(r, 3, 9);
      return { type: "numeric", style: "word-problem", prompt: `A rectangular rug has an area of ${w * h} square feet. It is ${w} feet long. How wide is it?`, answer: { kind: "number", value: h }, unit: "feet", explanation: `Area = length × width, so width = ${w * h} ÷ ${w} = ${h} feet.`, hint: "Which number times the length gives the area?" };
    }
    const w = int(r, 4, 10), h = int(r, 2, w - 1);
    const name = pick(r, NAMES);
    return { type: "numeric", style: "word-problem", prompt: `${name} wants to put a fence around a garden that is ${w} m long and ${h} m wide. How many meters of fence are needed?`, answer: { kind: "number", value: 2 * (w + h) }, unit: "m", explanation: `A fence goes around the outside — that's perimeter: 2 × (${w} + ${h}) = ${2 * (w + h)} m.`, hint: "Is the fence around the edge (perimeter) or covering the inside (area)?" };
  }, 12);
  return emit("g3.area-perimeter", { 1: d1, 2: d2, 3: d3 });
}

const round = (n: number, to: number) => Math.round(n / to) * to;

function rounding(r: Rng): Question[] {
  const d1 = distinct(() => {
    let n = int(r, 11, 98);
    if (n % 10 === 0) n += 3;
    const ans = round(n, 10);
    return { type: "multiple-choice", prompt: `Round ${n} to the nearest ten.`, ...choices(String(ans), [String(Math.floor(n / 10) * 10 === ans ? ans + 10 : ans - 10), String(n), String(ans + 100 > 100 ? ans + 1 : ans + 20)]), explanation: `${n} is between ${Math.floor(n / 10) * 10} and ${Math.floor(n / 10) * 10 + 10}. The ones digit is ${n % 10}, so round ${n % 10 >= 5 ? "up" : "down"} to ${ans}.`, hint: "5 or more: round up. 4 or less: round down." };
  }, 12);
  const d2 = distinct(() => {
    let n = int(r, 112, 988);
    if (n % 10 === 5 || n % 100 === 50) n += 2;
    const to = r() < 0.5 ? 10 : 100;
    const ans = round(n, to);
    const other = Math.floor(n / to) * to === ans ? ans + to : ans - to;
    return { type: "numeric", prompt: `Round ${n} to the nearest ${to === 10 ? "ten" : "hundred"}.`, answer: { kind: "number", value: ans }, explanation: `Look at the ${to === 10 ? "ones" : "tens"} digit. ${n} is closer to ${ans} than to ${other}.`, hint: `Find the two ${to === 10 ? "tens" : "hundreds"} it is between.` };
  }, 12);
  const d3 = distinct(() => {
    const h = int(r, 2, 8) * 100;
    const correct = h + int(r, -49, 49);
    const wrongs = [h - 60 - int(r, 0, 30), h + 51 + int(r, 0, 40), h + 120 + int(r, 0, 30)];
    return { type: "multiple-choice", prompt: `Which number rounds to ${h} when rounded to the nearest hundred?`, ...choices(String(correct), wrongs.map(String)), explanation: `${correct} is within 49 of ${h}, so it rounds to ${h}. The others round to a different hundred.`, hint: `Numbers from ${h - 50} up to ${h + 49} round to ${h}.` };
  }, 12);
  return emit("g3.rounding", { 1: d1, 2: d2, 3: d3 });
}

function addSub(r: Rng): Question[] {
  const d1 = distinct(() => {
    const a = int(r, 1, 7) * 100 + int(r, 0, 4) * 10 + int(r, 0, 4);
    const b = int(r, 1, 4) * 10 + int(r, 1, 5);
    return { type: "numeric", prompt: `${a} + ${b} = ?`, answer: { kind: "number", value: a + b }, explanation: `Add ones, then tens, then hundreds: ${a} + ${b} = ${a + b}.`, hint: "Line up the place values." };
  }, 12);
  const d2 = distinct(() => {
    const a = int(r, 300, 900), b = int(r, 120, a - 50);
    if (r() < 0.5) {
      const c = choices(String(a + b), nearNumbers(r, a + b, [-10, 10, 100, -100]).map(String));
      return { type: "multiple-choice", prompt: `What is ${a} + ${b}?`, ...c, explanation: `${a} + ${b} = ${a + b}. Remember to regroup when a column adds to 10 or more.`, hint: "Start with the ones column." };
    }
    const c = choices(String(a - b), nearNumbers(r, a - b, [-10, 10, 100, -100]).map(String));
    return { type: "multiple-choice", prompt: `What is ${a} − ${b}?`, ...c, explanation: `${a} − ${b} = ${a - b}. Check: ${a - b} + ${b} = ${a}.`, hint: "Check your answer by adding back." };
  }, 12);
  const d3 = distinct(() => {
    const name = pick(r, NAMES);
    if (r() < 0.5) {
      const a = int(r, 250, 600), b = int(r, 150, 390);
      return { type: "numeric", style: "word-problem", prompt: `A school library had ${a} books. It got ${b} new books. How many books does it have now?`, answer: { kind: "number", value: a + b }, explanation: `"Got new books" means add: ${a} + ${b} = ${a + b}.`, hint: "Is the total getting bigger or smaller?" };
    }
    const a = int(r, 500, 999), b = int(r, 120, a - 100);
    return { type: "numeric", style: "word-problem", prompt: `${name}'s class needs ${a} points for a prize. They have ${b} points. How many more points do they need?`, answer: { kind: "number", value: a - b }, explanation: `"How many more" means find the difference: ${a} − ${b} = ${a - b}.`, hint: "Find the difference between the two numbers." };
  }, 12);
  return emit("g3.add-sub", { 1: d1, 2: d2, 3: d3 });
}

const tm = (h: number, m: number) => `${h}:${String(m).padStart(2, "0")}`;
function addMinutes(h: number, m: number, add: number): [number, number] {
  const total = h * 60 + m + add;
  return [(((Math.floor(total / 60)) - 1) % 12) + 1, total % 60];
}

function timeSkill(r: Rng): Question[] {
  const d1 = distinct(() => {
    const h = int(r, 1, 12), m = int(r, 1, 11) * 5;
    const [h2, m2] = addMinutes(h, m, 5);
    return { type: "multiple-choice", style: "image", prompt: "What time does the clock show?", media: { kind: "clock", hour: h, minute: m, alt: `An analog clock showing ${tm(h, m)}` }, ...choices(tm(h, m), [tm(h2, m2), tm(h, (m + 30) % 60), tm(m / 5 === 0 ? 12 : m / 5, h * 5 % 60)].filter((x) => x !== tm(h, m)).concat(tm(((h % 12) + 1), m))), explanation: `The short hand is past ${h}. The long hand points to ${m / 5}, and ${m / 5} × 5 = ${m} minutes. It is ${tm(h, m)}.`, hint: "Count by 5s for each number the long hand passes." };
  }, 12);
  const d2 = distinct(() => {
    const h = int(r, 1, 12), m = int(r, 1, 58);
    const mm = m % 5 === 0 ? m + 1 : m;
    return { type: "multiple-choice", style: "image", prompt: "What time does the clock show?", media: { kind: "clock", hour: h, minute: mm, alt: `An analog clock showing ${tm(h, mm)}` }, ...choices(tm(h, mm), [tm(h, (mm + 5) % 60), tm(h, (mm + 55) % 60), tm((h % 12) + 1, mm)]), explanation: `Count by 5s to the last big number, then count the little marks one by one: ${mm} minutes. It is ${tm(h, mm)}.`, hint: "Count by 5s, then by 1s." };
  }, 12);
  const d3 = distinct(() => {
    const h = int(r, 1, 10), m = int(r, 0, 11) * 5, add = pick(r, [15, 20, 25, 35, 40, 45, 50, 55]);
    const [h2, m2] = addMinutes(h, m, add);
    const what = pick(r, ["Soccer practice", "A movie", "Art class", "The science fair"]);
    const ans = tm(h2, m2);
    const [ha, ma] = addMinutes(h, m, add + 10);
    const [hb, mb] = addMinutes(h, m, add - 10);
    return { type: "multiple-choice", style: "word-problem", prompt: `${what} starts at ${tm(h, m)} and lasts ${add} minutes. What time does it end?`, ...choices(ans, [tm(ha, ma), tm(hb, mb), tm(h, (m + add) % 100 < 60 ? (m + add) % 60 : m)].filter((x) => x !== ans).concat(tm((h2 % 12) + 1, m2))), explanation: `Count on ${add} minutes from ${tm(h, m)}: you reach ${ans}. A number line can help you jump to the next hour.`, hint: "Jump to the next o'clock first, then add the rest." };
  }, 12);
  return emit("g3.time", { 1: d1, 2: d2, 3: d3 });
}

export function generateMathGrade3(r: Rng): Question[] {
  void simplify; void fracText;
  return [...multiply(r), ...divide(r), ...fractions(r), ...areaPerimeter(r), ...rounding(r), ...addSub(r), ...timeSkill(r)];
}
