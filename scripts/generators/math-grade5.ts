import type { Difficulty, Question } from "../../src/content/types";
import { build, choices, dec, distinct, fmt, fracDistractors, fracText, int, lcm, nearNumbers, pick, shuffle, simplify, type Draft, type Rng } from "../lib/builders";

const NAMES = ["Amara", "Lucas", "Isla", "Mateo", "Chloe", "Ravi", "Yuki", "Owen", "Fatima", "Theo"];

function emit(skill: string, groups: Record<Difficulty, Draft[]>): Question[] {
  const out: Question[] = [];
  for (const d of [1, 2, 3] as Difficulty[]) groups[d].forEach((draft, i) => out.push(build(skill, d, i + 1, draft)));
  return out;
}

const PLACE = ["ones", "tenths", "hundredths", "thousandths"];
const PLACE_VALUE = [1, 0.1, 0.01, 0.001];

function placeValue(r: Rng): Question[] {
  const d1 = distinct(() => {
    const digits = shuffle(r, [1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, 4);
    const n = `${digits[0]}.${digits[1]}${digits[2]}${digits[3]}`;
    const pos = int(r, 1, 3);
    const digit = digits[pos];
    const correct = `${digit} ${PLACE[pos]} (${fmt(dec(digit * PLACE_VALUE[pos]))})`;
    const wrong = [0, 1, 2, 3].filter((p) => p !== pos).map((p) => `${digit} ${PLACE[p]} (${fmt(dec(digit * PLACE_VALUE[p]))})`);
    return { type: "multiple-choice", prompt: `What is the value of the digit ${digit} in ${n}?`, ...choices(correct, wrong), explanation: `In ${n}, the ${digit} is in the ${PLACE[pos]} place, so its value is ${fmt(dec(digit * PLACE_VALUE[pos]))}.`, hint: "After the decimal point: tenths, hundredths, thousandths." };
  }, 12);
  const d2 = distinct(() => {
    if (r() < 0.5) {
      const base = int(r, 1, 8);
      const set = shuffle(r, [`${base}.${int(r, 1, 4)}`, `${base}.${int(r, 5, 9)}${int(r, 0, 9)}`, `${base}.0${int(r, 1, 9)}`, `${base}.${int(r, 1, 3)}${int(r, 1, 9)}`]);
      const uniq = [...new Set(set)];
      const greatest = uniq.reduce((a, b) => (parseFloat(b) > parseFloat(a) ? b : a));
      return { type: "multiple-choice", prompt: `Which decimal is the greatest? ${uniq.join(", ")}`, ...choices(greatest, uniq.filter((x) => x !== greatest)), explanation: `Compare the tenths first, then hundredths. ${greatest} has the largest value.`, hint: "Line up the decimal points and compare place by place." };
    }
    const n = dec(int(r, 100, 9999) / 100);
    const rounded = Math.round(n * 10) / 10;
    return { type: "numeric", prompt: `Round ${n.toFixed(2)} to the nearest tenth.`, answer: { kind: "number", value: rounded }, explanation: `Look at the hundredths digit (${Math.round(n * 100) % 10}). ${Math.round(n * 100) % 10 >= 5 ? "5 or more → round up" : "4 or less → round down"}: ${rounded.toFixed(1)}.`, hint: "Look one place to the right of the tenths." };
  }, 12);
  const d3 = distinct(() => {
    const p = pick(r, [10, 100, 1000]);
    if (r() < 0.5) {
      const n = dec(int(r, 101, 999) / 100);
      return { type: "numeric", prompt: `${n} × ${fmt(p)} = ?`, answer: { kind: "number", value: dec(n * p), tolerance: 0.0001 }, explanation: `Multiplying by ${fmt(p)} moves every digit ${String(p).length - 1} place${p > 10 ? "s" : ""} to the left: ${fmt(dec(n * p))}.`, hint: "Count the zeros in the power of 10." };
    }
    const n = int(r, 12, 950);
    return { type: "numeric", prompt: `${n} ÷ ${fmt(p)} = ?`, answer: { kind: "number", value: dec(n / p), tolerance: 0.0001 }, explanation: `Dividing by ${fmt(p)} moves every digit ${String(p).length - 1} place${p > 10 ? "s" : ""} to the right: ${fmt(dec(n / p))}.`, hint: "Dividing by 10 makes a number 10 times smaller." };
  }, 12);
  return emit("g5.place-value", { 1: d1, 2: d2, 3: d3 });
}

function decimalOps(r: Rng): Question[] {
  const d1 = distinct(() => {
    const a = int(r, 11, 89) / 10, b = int(r, 11, 89) / 10;
    return { type: "numeric", prompt: `${a.toFixed(1)} + ${b.toFixed(1)} = ?`, answer: { kind: "number", value: dec(a + b), tolerance: 0.0001 }, explanation: `Line up the decimal points and add: ${a.toFixed(1)} + ${b.toFixed(1)} = ${dec(a + b).toFixed(1)}.`, hint: "Line up the decimal points." };
  }, 12);
  const d2 = distinct(() => {
    if (r() < 0.5) {
      const a = int(r, 300, 999) / 100, b = int(r, 105, Math.round(a * 100) - 50) / 100;
      const ans = dec(a - b);
      const c = choices(ans.toFixed(2), nearNumbers(r, ans, [0.1, -0.1, 1, 0.01]).map((x) => x.toFixed(2)));
      return { type: "multiple-choice", prompt: `What is ${a.toFixed(2)} − ${b.toFixed(2)}?`, ...c, explanation: `${a.toFixed(2)} − ${b.toFixed(2)} = ${ans.toFixed(2)}. Check by adding: ${ans.toFixed(2)} + ${b.toFixed(2)} = ${a.toFixed(2)}.`, hint: "Line up the decimal points; regroup if needed." };
    }
    const a = int(r, 2, 9) / 10, w = int(r, 3, 9);
    const ans = dec(a * w);
    return { type: "numeric", prompt: `${a.toFixed(1)} × ${w} = ?`, answer: { kind: "number", value: ans, tolerance: 0.0001 }, explanation: `${Math.round(a * 10)} tenths × ${w} = ${Math.round(a * 10) * w} tenths = ${fmt(ans)}.`, hint: "Think in tenths." };
  }, 12);
  const d3 = distinct(() => {
    const roll = r();
    if (roll < 0.35) {
      const a = int(r, 2, 9), b = int(r, 2, 9);
      const ans = dec((a * b) / 100);
      const c = choices(fmt(ans), [fmt(dec((a * b) / 10)), fmt(dec((a * b) / 1000)), fmt(dec((a + b) / 10))]);
      return { type: "multiple-choice", prompt: `What is 0.${a} × 0.${b}?`, ...c, explanation: `${a} × ${b} = ${a * b}. Tenths × tenths = hundredths, so 0.${a} × 0.${b} = ${fmt(ans)}.`, hint: "Tenths times tenths gives hundredths." };
    }
    if (roll < 0.65) {
      const q = int(r, 3, 9), d = int(r, 2, 9);
      return { type: "numeric", prompt: `${(q * d / 10).toFixed(1)} ÷ 0.${d} = ?`, answer: { kind: "number", value: q }, explanation: `Multiply both numbers by 10: ${q * d} ÷ ${d} = ${q}.`, hint: "Multiply both numbers by 10 to get rid of the decimal." };
    }
    const name = pick(r, NAMES);
    const price = int(r, 125, 475) / 100, qty = int(r, 2, 6);
    const ans = dec(price * qty);
    return { type: "numeric", style: "word-problem", prompt: `${name} buys ${qty} notebooks that cost $${price.toFixed(2)} each. How many dollars does ${name} spend?`, answer: { kind: "number", value: ans, tolerance: 0.001 }, unit: "dollars", explanation: `${qty} × $${price.toFixed(2)} = $${ans.toFixed(2)}.`, hint: "Same price several times → multiply." };
  }, 12);
  return emit("g5.decimal-ops", { 1: d1, 2: d2, 3: d3 });
}

function fracAddSub(r: Rng): Question[] {
  const d1 = distinct(() => {
    const d = pick(r, [5, 7, 8, 9, 10, 12]), a = int(r, 1, d - 2), b = int(r, 1, d - 1 - a);
    const [n, dd] = simplify(a + b, d);
    const c = choices(fracText(n, dd), fracDistractors([n, dd], [[a + b, d + d], [a + b + 1, d], [Math.abs(a - b) || 1, d], [a * b, d]]));
    return { type: "multiple-choice", prompt: `${a}/${d} + ${b}/${d} = ?`, ...c, explanation: `Same denominator → add the numerators: ${a} + ${b} = ${a + b}, so ${a + b}/${d}${n !== a + b ? ` = ${fracText(n, dd)}` : ""}.`, hint: "When the denominators match, only add the tops." };
  }, 12);
  const d2 = distinct(() => {
    const [d1v, k] = pick(r, [[2, 2], [2, 3], [3, 2], [4, 2], [2, 4], [3, 3], [5, 2]] as const);
    const d2v = d1v * k;
    const a = int(r, 1, d1v - 1), b = int(r, 1, d2v - 1);
    const sub = r() < 0.4 && a * k > b;
    const num = sub ? a * k - b : a * k + b;
    const [n, dd] = simplify(num, d2v);
    const c = choices(fracText(n, dd), fracDistractors([n, dd], [[sub ? Math.abs(a - b) || 1 : a + b, d1v + d2v], [sub ? Math.abs(a - b) || 1 : a + b, d2v], [num + 1, d2v], [num, d1v * d2v]]));
    return { type: "multiple-choice", prompt: `${a}/${d1v} ${sub ? "−" : "+"} ${b}/${d2v} = ?`, ...c, explanation: `Rename ${a}/${d1v} as ${a * k}/${d2v}. Then ${a * k}/${d2v} ${sub ? "−" : "+"} ${b}/${d2v} = ${num}/${d2v}${fracText(n, dd) !== `${num}/${d2v}` ? ` = ${fracText(n, dd)}` : ""}.`, hint: `Make both denominators ${d2v}.` };
  }, 12);
  const d3 = distinct(() => {
    if (r() < 0.6) {
      const [d1v, d2v] = pick(r, [[3, 4], [2, 3], [2, 5], [3, 5], [4, 5], [4, 6], [6, 8], [3, 8]] as const);
      const a = int(r, 1, d1v - 1), b = int(r, 1, d2v - 1);
      const L = lcm(d1v, d2v);
      const num = a * (L / d1v) + b * (L / d2v);
      const [n, dd] = simplify(num, L);
      const c = choices(fracText(n, dd), fracDistractors([n, dd], [[a + b, d1v + d2v], [a + b, L], [num - 1, L], [a * b, d1v * d2v]]));
      return { type: "multiple-choice", prompt: `${a}/${d1v} + ${b}/${d2v} = ?`, ...c, explanation: `Common denominator ${L}: ${a}/${d1v} = ${a * (L / d1v)}/${L} and ${b}/${d2v} = ${b * (L / d2v)}/${L}. Sum: ${num}/${L}${fracText(n, dd) !== `${num}/${L}` ? ` = ${fracText(n, dd)}` : ""}.`, hint: "Find a number both denominators divide into." };
    }
    const name = pick(r, NAMES);
    const [d1v, d2v] = pick(r, [[2, 8], [4, 8], [3, 6], [2, 6], [4, 12], [3, 12]] as const);
    const a = int(r, 1, d1v - 1);
    const L = d2v;
    const b = int(r, 1, a * (L / d1v) - 1 || 1);
    if (a * (L / d1v) - b <= 0) return { type: "numeric", prompt: `1/2 + 1/4 = ? (write as a decimal)`, answer: { kind: "number", value: 0.75, tolerance: 0.0001 }, explanation: "1/2 = 2/4, so 2/4 + 1/4 = 3/4 = 0.75.", hint: "Rename 1/2 as fourths." };
    const num = a * (L / d1v) - b;
    const [n, dd] = simplify(num, L);
    const c = choices(fracText(n, dd), fracDistractors([n, dd], [[Math.abs(a - b) || 1, Math.abs(d2v - d1v) || 1], [num + 1, L], [a + b, L], [num, d1v]]));
    return { type: "multiple-choice", style: "word-problem", prompt: `${name} had ${a}/${d1v} of a pizza and ate ${b}/${d2v} of the whole pizza. How much pizza is left?`, ...c, explanation: `${a}/${d1v} = ${a * (L / d1v)}/${L}. Then ${a * (L / d1v)}/${L} − ${b}/${L} = ${num}/${L}${fracText(n, dd) !== `${num}/${L}` ? ` = ${fracText(n, dd)}` : ""} of the pizza.`, hint: "Use the same-size slices before subtracting." };
  }, 12);
  return emit("g5.fraction-add-sub", { 1: d1, 2: d2, 3: d3 });
}

function fracMultiply(r: Rng): Question[] {
  const d1 = distinct(() => {
    const d = pick(r, [2, 3, 4, 5, 6, 8]), q = int(r, 2, 9);
    return { type: "numeric", prompt: `What is 1/${d} of ${d * q}?`, answer: { kind: "number", value: q }, explanation: `1/${d} of ${d * q} means split ${d * q} into ${d} equal groups: ${d * q} ÷ ${d} = ${q}.`, hint: `Divide by ${d}.` };
  }, 12);
  const d2 = distinct(() => {
    if (r() < 0.55) {
      const d = pick(r, [3, 4, 5, 6]), n = int(r, 2, d - 1), q = int(r, 2, 8);
      return { type: "numeric", prompt: `${n}/${d} × ${d * q} = ?`, answer: { kind: "number", value: n * q }, explanation: `${d * q} ÷ ${d} = ${q}, then × ${n} = ${n * q}.`, hint: "Divide by the denominator, multiply by the numerator." };
    }
    const a = int(r, 1, 3), b = pick(r, [2, 3, 4, 5]), c2 = int(r, 1, 4), d = pick(r, [3, 5, 7]);
    if (a >= b || c2 >= d) return { type: "multiple-choice", prompt: "1/2 × 1/3 = ?", ...choices("1/6", ["2/5", "1/5", "2/3"]), explanation: "Multiply tops and bottoms: (1×1)/(2×3) = 1/6.", hint: "Top × top, bottom × bottom." } as Draft;
    const [n, dd] = simplify(a * c2, b * d);
    return { type: "multiple-choice", prompt: `${a}/${b} × ${c2}/${d} = ?`, ...choices(fracText(n, dd), fracDistractors([n, dd], [[a + c2, b + d], [a * c2, b + d], [a * d, b * c2], [a + c2, b * d]])), explanation: `Multiply numerators and denominators: (${a}×${c2})/(${b}×${d}) = ${a * c2}/${b * d}${fracText(n, dd) !== `${a * c2}/${b * d}` ? ` = ${fracText(n, dd)}` : ""}.`, hint: "Top × top, bottom × bottom." } as Draft;
  }, 12);
  const d3 = distinct(() => {
    if (r() < 0.5) {
      const [l, ld] = pick(r, [[1, 2], [3, 4], [2, 3], [1, 3]] as const);
      const [w, wd] = pick(r, [[1, 2], [1, 4], [2, 5], [3, 4]] as const);
      const [n, d] = simplify(l * w, ld * wd);
      return { type: "multiple-choice", style: "word-problem", prompt: `A rectangular garden bed is ${l}/${ld} meter long and ${w}/${wd} meter wide. What is its area in square meters?`, ...choices(fracText(n, d), fracDistractors([n, d], [[l + w, ld + wd], [l * wd + w * ld, ld * wd], [l * w, ld + wd], [1, 1]])), explanation: `Area = length × width = ${l}/${ld} × ${w}/${wd} = ${l * w}/${ld * wd}${fracText(n, d) !== `${l * w}/${ld * wd}` ? ` = ${fracText(n, d)}` : ""} square meter.`, hint: "Area of a rectangle: multiply length by width." };
    }
    const name = pick(r, NAMES);
    const d = pick(r, [3, 4, 5]), n = int(r, 1, d - 1), q = int(r, 3, 9);
    const total = d * q;
    return { type: "numeric", style: "word-problem", prompt: `${name} has ${total} trading cards. ${name} gives ${n}/${d} of them to a friend. How many cards does ${name} give away?`, answer: { kind: "number", value: n * q }, explanation: `${n}/${d} of ${total}: ${total} ÷ ${d} = ${q}, and ${q} × ${n} = ${n * q}.`, hint: "Find one part first, then multiply." };
  }, 12);
  return emit("g5.fraction-multiply", { 1: d1, 2: d2, 3: d3 });
}

function volume(r: Rng): Question[] {
  const d1 = distinct(() => {
    const l = int(r, 2, 4), w = int(r, 2, 3), h = int(r, 2, 3);
    return { type: "numeric", style: "diagram", prompt: "This prism is built from 1-unit cubes. What is its volume?", media: { kind: "prism", length: l, width: w, height: h, alt: `A rectangular prism ${l} cubes long, ${w} cubes wide and ${h} cubes tall` }, answer: { kind: "number", value: l * w * h }, unit: "cubic units", explanation: `One layer has ${l} × ${w} = ${l * w} cubes. There are ${h} layers: ${l * w} × ${h} = ${l * w * h} cubic units.`, hint: "Count one layer, then multiply by the number of layers." };
  }, 12);
  const d2 = distinct(() => {
    const l = int(r, 3, 12), w = int(r, 2, 8), h = int(r, 2, 10);
    return { type: "numeric", prompt: `A box is ${l} cm long, ${w} cm wide and ${h} cm tall. What is its volume?`, answer: { kind: "number", value: l * w * h }, unit: "cm³", explanation: `V = l × w × h = ${l} × ${w} × ${h} = ${l * w * h} cubic centimeters.`, hint: "Volume = length × width × height." };
  }, 12);
  const d3 = distinct(() => {
    if (r() < 0.5) {
      const l = int(r, 3, 9), w = int(r, 2, 6), h = int(r, 2, 8);
      return { type: "numeric", style: "word-problem", prompt: `A fish tank holds ${l * w * h} cubic feet of water. Its base is ${l} ft by ${w} ft. How tall is it?`, answer: { kind: "number", value: h }, unit: "ft", explanation: `Base area = ${l} × ${w} = ${l * w}. Height = ${l * w * h} ÷ ${l * w} = ${h} ft.`, hint: "Volume ÷ base area = height." };
    }
    const a = [int(r, 2, 6), int(r, 2, 4), int(r, 2, 5)], b = [int(r, 2, 5), int(r, 2, 4), int(r, 1, 3)];
    const va = a[0] * a[1] * a[2], vb = b[0] * b[1] * b[2];
    return { type: "numeric", prompt: `A shape is made of two boxes joined together. Box A is ${a.join(" × ")} units and Box B is ${b.join(" × ")} units. What is the total volume?`, answer: { kind: "number", value: va + vb }, unit: "cubic units", explanation: `Box A: ${va}. Box B: ${vb}. Total: ${va} + ${vb} = ${va + vb} cubic units.`, hint: "Find each box's volume, then add." };
  }, 12);
  return emit("g5.volume", { 1: d1, 2: d2, 3: d3 });
}

function expressions(r: Rng): Question[] {
  const d1 = distinct(() => {
    const a = int(r, 2, 9), b = int(r, 2, 9), c = int(r, 2, 6);
    return { type: "numeric", prompt: `(${a} + ${b}) × ${c} = ?`, answer: { kind: "number", value: (a + b) * c }, explanation: `Parentheses first: ${a} + ${b} = ${a + b}. Then ${a + b} × ${c} = ${(a + b) * c}.`, hint: "Always do what is inside the parentheses first." };
  }, 12);
  const d2 = distinct(() => {
    const a = int(r, 2, 20), b = int(r, 2, 9), c = int(r, 2, 9);
    const ans = a + b * c;
    const c2 = choices(String(ans), [String((a + b) * c), String(a + b + c), String(ans + 1)]);
    return { type: "multiple-choice", prompt: `What is ${a} + ${b} × ${c}?`, ...c2, explanation: `Multiply before adding: ${b} × ${c} = ${b * c}, then ${a} + ${b * c} = ${ans}.`, hint: "Multiplication comes before addition." };
  }, 12);
  const d3 = distinct(() => {
    if (r() < 0.5) {
      const a = int(r, 3, 12), b = int(r, 2, 9), m = int(r, 2, 5);
      const verb = pick(r, ["multiply by", "triple"]);
      const k = verb === "triple" ? 3 : m;
      const correct = `${k} × (${a} + ${b})`;
      return { type: "multiple-choice", prompt: `Which expression means "add ${a} and ${b}, then ${verb === "triple" ? "triple the result" : `multiply by ${m}`}"?`, ...choices(correct, [`${k} × ${a} + ${b}`, `${a} + ${b} × ${k}`, `(${k} + ${a}) × ${b}`]), explanation: `The adding happens first, so it goes in parentheses: ${correct}.`, hint: "What happens first goes inside parentheses." };
    }
    const a = int(r, 2, 6), b = int(r, 2, 6), c = int(r, 2, 5), d = int(r, 1, 9);
    const ans = 2 * (a * b + c) - d;
    return { type: "numeric", prompt: `2 × [(${a} × ${b}) + ${c}] − ${d} = ?`, answer: { kind: "number", value: ans }, explanation: `Innermost first: ${a} × ${b} = ${a * b}. Then ${a * b} + ${c} = ${a * b + c}. Then 2 × ${a * b + c} = ${2 * (a * b + c)}. Finally − ${d} = ${ans}.`, hint: "Work from the inside out: ( ) first, then [ ]." };
  }, 12);
  return emit("g5.expressions", { 1: d1, 2: d2, 3: d3 });
}

const P = (x: number, y: number) => `(${x}, ${y})`;

function coordinate(r: Rng): Question[] {
  const d1 = distinct(() => {
    let x = int(r, 1, 9), y = int(r, 1, 9);
    if (x === y) y = y === 9 ? 8 : y + 1;
    return { type: "multiple-choice", style: "diagram", prompt: "What are the coordinates of point A?", media: { kind: "coordinate", size: 10, points: [{ label: "A", x, y }], alt: `A coordinate grid with point A at (${x}, ${y})` }, ...choices(P(x, y), [P(y, x), P(x + 1, y), P(x, y - 1 || y + 1)]), explanation: `Start at (0, 0). Move ${x} right along the x-axis, then ${y} up: (${x}, ${y}). x comes first!`, hint: "Over first (x), then up (y)." };
  }, 12);
  const d2 = distinct(() => {
    const labels = ["A", "B", "C", "D"];
    const pts: { label: string; x: number; y: number }[] = [];
    const used = new Set<string>();
    while (pts.length < 4) {
      const x = int(r, 0, 9), y = int(r, 0, 9);
      if (used.has(`${x},${y}`) || used.has(`${y},${x}`)) continue;
      used.add(`${x},${y}`);
      pts.push({ label: labels[pts.length], x, y });
    }
    const target = pick(r, pts);
    return { type: "multiple-choice", style: "diagram", prompt: `Which point is at ${P(target.x, target.y)}?`, media: { kind: "coordinate", size: 10, points: pts, alt: `Points ${pts.map((p) => `${p.label} at ${P(p.x, p.y)}`).join(", ")}` }, ...choices(`Point ${target.label}`, pts.filter((p) => p !== target).map((p) => `Point ${p.label}`)), explanation: `${P(target.x, target.y)} means ${target.x} right and ${target.y} up. That's point ${target.label}.`, hint: "The first number tells how far right." };
  }, 12);
  const d3 = distinct(() => {
    if (r() < 0.5) {
      const x = int(r, 1, 8), y1 = int(r, 0, 4), y2 = int(r, 5, 10);
      const vertical = r() < 0.5;
      const A = vertical ? [x, y1] : [y1, x], B = vertical ? [x, y2] : [y2, x];
      return { type: "numeric", prompt: `Point A is at ${P(A[0], A[1])} and point B is at ${P(B[0], B[1])}. How many units apart are they?`, answer: { kind: "number", value: y2 - y1 }, unit: "units", explanation: `The ${vertical ? "x" : "y"}-coordinates match, so subtract the other coordinates: ${y2} − ${y1} = ${y2 - y1} units.`, hint: "Which coordinate stays the same?" };
    }
    const x = int(r, 0, 6), y = int(r, 0, 6), dx = int(r, 1, 3), dy = int(r, 1, 3);
    return { type: "multiple-choice", prompt: `A robot starts at ${P(x, y)}. It moves ${dx} unit${dx > 1 ? "s" : ""} right and ${dy} unit${dy > 1 ? "s" : ""} up. Where is it now?`, ...choices(P(x + dx, y + dy), [P(x + dy, y + dx), P(x - dx < 0 ? x + dx + 1 : x - dx, y + dy), P(x + dx, y)]), explanation: `Right changes x: ${x} + ${dx} = ${x + dx}. Up changes y: ${y} + ${dy} = ${y + dy}. New point: ${P(x + dx, y + dy)}.`, hint: "Right/left changes x. Up/down changes y." };
  }, 12);
  return emit("g5.coordinate", { 1: d1, 2: d2, 3: d3 });
}

export function generateMathGrade5(r: Rng): Question[] {
  return [...placeValue(r), ...decimalOps(r), ...fracAddSub(r), ...fracMultiply(r), ...volume(r), ...expressions(r), ...coordinate(r)];
}
