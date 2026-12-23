import type { Difficulty, Question } from "../../src/content/types";
import { build, choices, distinct, fracDistractors, gcd, int, nearNumbers, pick, shuffle, type Draft, type Rng } from "../lib/builders";

/**
 * Level 4 maths: the bridge between Level 3 (facts, simple fractions) and
 * Level 5 (decimal operations, unlike fractions). Answers are computed here.
 */
const NAMES = ["Mia", "Leo", "Ava", "Noah", "Zara", "Eli", "Maya", "Sam", "Lily", "Omar", "Priya", "Kai"];

function emit(skill: string, groups: Record<Difficulty, Draft[]>): Question[] {
  const out: Question[] = [];
  for (const d of [1, 2, 3] as Difficulty[]) groups[d].forEach((draft, i) => out.push(build(skill, d, i + 1, draft)));
  return out;
}

/** The value of "3", "3/4" or "1 1/4", so wrong answers that equal the right one can be dropped. */
const fracValue = (t: string) => { const [w, f] = t.includes(" ") ? t.split(" ") : t.includes("/") ? ["0", t] : [t, "0/1"]; const [n, d] = f.split("/").map(Number); return Number(w) + n / d; };
const notEqual = (ans: string, xs: string[]) => xs.filter((x) => Math.abs(fracValue(x) - fracValue(ans)) > 1e-9);

const fmt = (n: number) => n.toLocaleString("en-US");
const strs = (xs: number[]) => xs.map(fmt);

function placeValue(r: Rng): Question[] {
  const places = ["ones", "tens", "hundreds", "thousands", "ten thousands"] as const;
  const d1 = distinct(() => {
    const n = int(r, 10_000, 99_999), s = String(n);
    const i = int(r, 1, 4); // place index from the right
    const digit = Number(s[s.length - 1 - i]);
    if (digit === 0) return { type: "numeric", prompt: `What is ${fmt(n)} + 1,000?`, answer: { kind: "number", value: n + 1000 }, explanation: `Only the thousands digit changes: ${fmt(n)} + 1,000 = ${fmt(n + 1000)}.`, hint: "Add 1 to the thousands digit." } as Draft;
    const val = digit * 10 ** i;
    return { type: "multiple-choice", prompt: `What is the value of the digit ${digit} in the ${places[i]} place of ${fmt(n)}?`, ...choices(fmt(val), strs([digit, val * 10, val / 10]).filter((x) => x !== fmt(val))), explanation: `The ${places[i]} place is worth ${fmt(10 ** i)}, so ${digit} there means ${fmt(val)}.`, hint: "Each place is worth 10 times the place to its right." };
  }, 10);
  const d2 = distinct(() => {
    const n = int(r, 1_001, 98_999);
    const to = pick(r, [10, 100, 1000]);
    const ans = Math.round(n / to) * to;
    if (ans === n) return { type: "numeric", prompt: `What is ${fmt(n)} − 100?`, answer: { kind: "number", value: n - 100 }, explanation: `${fmt(n)} − 100 = ${fmt(n - 100)}.`, hint: "Take 1 from the hundreds digit." } as Draft;
    const down = Math.floor(n / to) * to, up = down + to;
    return { type: "multiple-choice", prompt: `Round ${fmt(n)} to the nearest ${fmt(to)}.`, ...choices(fmt(ans), strs([ans === up ? down : up, Math.round(n / (to * 10)) * to * 10, ans + to * 10]).filter((x) => x !== fmt(ans))), explanation: `${fmt(n)} is between ${fmt(down)} and ${fmt(up)}. Look at the digit to the right of the ${fmt(to)}s place: round ${ans === up ? "up" : "down"} to ${fmt(ans)}.`, hint: "5 or more: round up. 4 or less: round down." };
  }, 10);
  const d3 = distinct(() => {
    if (r() < 0.5) {
      const set = new Set<number>();
      const base = int(r, 10, 98) * 1000;
      while (set.size < 4) set.add(base + int(r, 0, 1999));
      const sorted = [...set].sort((a, b) => a - b).map(fmt);
      return { type: "ordering", style: "interactive-math", prompt: "Put these numbers in order from least to greatest.", items: shuffle(r, sorted), answer: { kind: "ordering", order: sorted }, explanation: `Least to greatest: ${sorted.join(", ")}. Compare from the biggest place to the smallest.`, hint: "Line the numbers up and compare the thousands, then the hundreds." };
    }
    const th = int(r, 1, 9), h = int(r, 0, 9), t = int(r, 1, 9), o = int(r, 0, 9);
    const n = th * 1000 + h * 100 + t * 10 + o;
    return { type: "numeric", prompt: `What number is ${th} thousands, ${h} hundreds, ${t} tens and ${o} ones?`, answer: { kind: "number", value: n }, explanation: `${th * 1000} + ${h * 100} + ${t * 10} + ${o} = ${fmt(n)}.`, hint: "Write each digit in its own place." };
  }, 10);
  return emit("g4.place-value", { 1: d1, 2: d2, 3: d3 });
}

function multiply(r: Rng): Question[] {
  const d1 = distinct(() => {
    const a = int(r, 2, 9), b = int(r, 1, 9) * pick(r, [10, 100]);
    return { type: "numeric", prompt: `${a} × ${fmt(b)} = ?`, answer: { kind: "number", value: a * b }, explanation: `${a} × ${b / (b >= 100 ? 100 : 10)} = ${(a * b) / (b >= 100 ? 100 : 10)}, then add ${b >= 100 ? "two zeros" : "a zero"}: ${fmt(a * b)}.`, hint: "Use the basic fact, then think about the zeros." };
  }, 10);
  const d2 = distinct(() => {
    const a = int(r, 12, 999), b = int(r, 3, 9);
    if (r() < 0.6) return { type: "numeric", prompt: `${a} × ${b} = ?`, answer: { kind: "number", value: a * b }, explanation: `Split ${a} by place value and multiply each part by ${b}, then add: ${fmt(a * b)}.`, hint: "Multiply the ones, then the tens, then the hundreds, and add them up." };
    const name = pick(r, NAMES), each = int(r, 24, 96), boxes = int(r, 3, 9);
    return { type: "numeric", style: "word-problem", prompt: `${name} packs ${boxes} boxes with ${each} pencils in each. How many pencils is that?`, answer: { kind: "number", value: each * boxes }, explanation: `${boxes} equal groups of ${each}: ${boxes} × ${each} = ${fmt(each * boxes)}.`, hint: "Equal groups means multiply." };
  }, 10);
  const d3 = distinct(() => {
    const a = int(r, 11, 49), b = int(r, 11, 39);
    const tens = Math.floor(b / 10) * 10, ones = b % 10;
    if (r() < 0.6) return { type: "numeric", prompt: `${a} × ${b} = ?`, answer: { kind: "number", value: a * b }, explanation: `${a} × ${tens} = ${a * tens} and ${a} × ${ones} = ${a * ones}. ${a * tens} + ${a * ones} = ${fmt(a * b)}.`, hint: `Break ${b} into ${tens} + ${ones}.` };
    const rows = int(r, 12, 28), seats = int(r, 14, 32);
    return { type: "numeric", style: "word-problem", prompt: `A theater has ${rows} rows with ${seats} seats in each row. How many seats are there?`, answer: { kind: "number", value: rows * seats }, explanation: `${rows} × ${seats} = ${fmt(rows * seats)} seats.`, hint: "Rows times seats in each row." };
  }, 10);
  return emit("g4.multiply", { 1: d1, 2: d2, 3: d3 });
}

function divide(r: Rng): Question[] {
  const d1 = distinct(() => {
    const b = int(r, 2, 9), q = int(r, 2, 9) * 10;
    return { type: "numeric", prompt: `${b * q} ÷ ${b} = ?`, answer: { kind: "number", value: q }, explanation: `${(b * q) / 10} ÷ ${b} = ${q / 10}, so ${b * q} ÷ ${b} = ${q}.`, hint: "Use a fact you know, then think about the zero." };
  }, 10);
  const d2 = distinct(() => {
    const b = int(r, 3, 9), q = int(r, 4, 12), rem = int(r, 1, b - 1), n = b * q + rem;
    if (r() < 0.5) return { type: "numeric", prompt: `What is the remainder when ${n} is divided by ${b}?`, answer: { kind: "number", value: rem }, explanation: `${b} × ${q} = ${b * q}, and ${n} − ${b * q} = ${rem}. So ${n} ÷ ${b} = ${q} R${rem}.`, hint: `Find the biggest multiple of ${b} that fits into ${n}.` };
    return { type: "multiple-choice", prompt: `${n} ÷ ${b} = ?`, ...choices(`${q} R${rem}`, [`${q + 1} R${rem}`, `${q} R${(rem + 1) % b || b - 1}`, `${q - 1} R${rem + b > n ? rem : rem + b}`].filter((x) => x !== `${q} R${rem}`)), explanation: `${b} × ${q} = ${b * q}. ${n} − ${b * q} = ${rem} left over. Answer: ${q} R${rem}.`, hint: "The remainder must be smaller than the number you divide by." };
  }, 10);
  const d3 = distinct(() => {
    const roll = r();
    const b = int(r, 3, 8), q = int(r, 21, 125);
    if (roll < 0.35) return { type: "numeric", prompt: `${b * q} ÷ ${b} = ?`, answer: { kind: "number", value: q }, explanation: `Divide each place, or check with multiplication: ${b} × ${q} = ${b * q}. So the answer is ${q}.`, hint: "Divide the hundreds, then the tens, then the ones." };
    const kids = int(r, 3, 8), per = int(r, 4, 12), extra = int(r, 1, kids - 1), total = kids * per + extra;
    if (roll < 0.7) return { type: "numeric", style: "word-problem", prompt: `${total} children go on a trip. Each van holds ${per}. How many vans are needed so everyone can go?`, answer: { kind: "number", value: kids + 1 }, explanation: `${total} ÷ ${per} = ${kids} R${extra}. The ${extra} extra children still need a van, so ${kids + 1} vans.`, hint: "If there is a remainder, do those people need a seat too?" };
    const cookies = kids * per + extra;
    return { type: "numeric", style: "word-problem", prompt: `${pick(r, NAMES)} shares ${cookies} stickers equally among ${kids} friends. How many stickers does each friend get, with some left over?`, answer: { kind: "number", value: per }, explanation: `${cookies} ÷ ${kids} = ${per} R${extra}. Each friend gets ${per}, and ${extra} are left over.`, hint: "The leftover stickers are the remainder." };
  }, 10);
  return emit("g4.divide", { 1: d1, 2: d2, 3: d3 });
}

const isPrime = (n: number) => { if (n < 2) return false; for (let i = 2; i * i <= n; i++) if (n % i === 0) return false; return true; };
const factorsOf = (n: number) => Array.from({ length: n }, (_, i) => i + 1).filter((i) => n % i === 0);

function factors(r: Rng): Question[] {
  const d1 = distinct(() => {
    const n = pick(r, [12, 16, 18, 20, 24, 28, 30, 32, 36, 40, 42, 45, 48]);
    const fs = factorsOf(n).filter((f) => f > 1 && f < n);
    const f = pick(r, fs);
    const non = Array.from({ length: 11 }, (_, i) => i + 2).filter((x) => n % x !== 0);
    return { type: "multiple-choice", prompt: `Which number is a factor of ${n}?`, ...choices(String(f), shuffle(r, non).slice(0, 3).map(String)), explanation: `${f} × ${n / f} = ${n}, so ${f} is a factor of ${n}.`, hint: "A factor divides the number with nothing left over." };
  }, 10);
  const d2 = distinct(() => {
    if (r() < 0.5) {
      const b = int(r, 3, 9), k = int(r, 3, 9);
      return { type: "multiple-choice", prompt: `Which number is a multiple of ${b}?`, ...choices(String(b * k), [b * k + 1, b * k - 1, b * k + 2].filter((x) => x % b !== 0).map(String)), explanation: `${b} × ${k} = ${b * k}, so ${b * k} is a multiple of ${b}.`, hint: `Count by ${b}s.` } as Draft;
    }
    const n = pick(r, [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 4, 6, 9, 15, 21, 25, 27, 33, 35, 39, 49, 51]);
    const prime = isPrime(n);
    return { type: "multiple-choice", prompt: `Is ${n} prime or composite?`, ...choices(prime ? "prime" : "composite", [prime ? "composite" : "prime"]), explanation: prime ? `${n} has exactly two factors, 1 and ${n}, so it is prime.` : `${n} has more than two factors (${factorsOf(n).join(", ")}), so it is composite.`, hint: "A prime number has exactly two factors: 1 and itself." };
  }, 10);
  const d3 = distinct(() => {
    const n = pick(r, [12, 18, 20, 24, 28, 30, 36, 40, 42, 48, 50, 54, 56, 60]);
    if (r() < 0.5) return { type: "numeric", prompt: `How many factors does ${n} have?`, answer: { kind: "number", value: factorsOf(n).length }, explanation: `The factor pairs of ${n} give ${factorsOf(n).join(", ")}: ${factorsOf(n).length} factors.`, hint: "Find factor pairs: 1 × ?, 2 × ?, 3 × ? …" };
    const fs = factorsOf(n), opts = shuffle(r, [...fs.filter((f) => f > 1 && f < n).slice(0, 3), n + 1, n - 1 === fs[fs.length - 2] ? n + 3 : n - 1].filter((x, i, a) => a.indexOf(x) === i));
    const good = opts.filter((o) => n % o === 0).map(String);
    return { type: "multiple-select", prompt: `Which of these are factors of ${n}? Choose all that are correct.`, options: opts.map((o, i) => ({ id: String.fromCharCode(97 + i), text: String(o) })), answer: { kind: "options", optionIds: opts.map((o, i) => (n % o === 0 ? String.fromCharCode(97 + i) : "")).filter(Boolean) }, explanation: `${good.join(", ")} divide ${n} exactly. The others leave a remainder.`, hint: "Try dividing by each one." };
  }, 10);
  return emit("g4.factors", { 1: d1, 2: d2, 3: d3 });
}

function fractions(r: Rng): Question[] {
  const d1 = distinct(() => {
    const d = pick(r, [5, 6, 8, 10, 12]), a = int(r, 1, d - 2), b = int(r, 1, d - 1 - a);
    return { type: "multiple-choice", prompt: `${a}/${d} + ${b}/${d} = ?`, media: { kind: "fraction-bar", parts: d, shaded: a + b, alt: `A bar with ${a + b} of ${d} parts shaded` }, ...choices(`${a + b}/${d}`, [`${a + b}/${d * 2}`, `${a * b}/${d}`, `${a + b + 1}/${d}`].filter((x) => x !== `${a + b}/${d}`)), explanation: `Same-size pieces: add the tops and keep the bottom. ${a} + ${b} = ${a + b}, so ${a + b}/${d}.`, hint: "When the bottoms match, only add the tops." };
  }, 10);
  const d2 = distinct(() => {
    const [n, d] = pick(r, [[1, 2], [1, 3], [2, 3], [1, 4], [3, 4], [1, 5], [2, 5], [3, 5]] as const), k = int(r, 2, 5);
    if (r() < 0.5) {
      const c = choices(`${n * k}/${d * k}`, fracDistractors([n, d], [[n + k, d * k], [n * k + 1, d * k], [n, d * k], [n * k, d + k]]));
      return { type: "multiple-choice", prompt: `Which fraction is equivalent to ${n}/${d}?`, ...c, explanation: `Multiply the top and the bottom by ${k}: ${n}/${d} = ${n * k}/${d * k}.`, hint: "Multiply the top and bottom by the same number." } as Draft;
    }
    const [a, b] = shuffle(r, [[n, d], [pick(r, [1, 2, 3]), pick(r, [6, 8, 10, 12])]] as [number, number][]);
    if (a[0] * b[1] === b[0] * a[1]) return { type: "true-false", prompt: `True or false: ${a[0]}/${a[1]} and ${b[0]}/${b[1]} are equal.`, answer: { kind: "boolean", value: true }, explanation: `Cross-multiply: ${a[0]} × ${b[1]} = ${b[0]} × ${a[1]}, so they are equal.`, hint: "Make the bottoms the same, then compare." };
    const big = a[0] * b[1] > b[0] * a[1] ? a : b;
    return { type: "multiple-choice", prompt: `Which fraction is greater: ${a[0]}/${a[1]} or ${b[0]}/${b[1]}?`, ...choices(`${big[0]}/${big[1]}`, [`${(big === a ? b : a)[0]}/${(big === a ? b : a)[1]}`, "They are equal"]), explanation: `Give them a common bottom: ${a[0]}/${a[1]} = ${a[0] * b[1]}/${a[1] * b[1]} and ${b[0]}/${b[1]} = ${b[0] * a[1]}/${a[1] * b[1]}. ${big[0]}/${big[1]} is greater.`, hint: "Rewrite both fractions with the same denominator." };
  }, 10);
  const d3 = distinct(() => {
    const roll = r();
    if (roll < 0.35) {
      const d = pick(r, [3, 4, 5, 6, 8]), w = int(r, 1, 3), n = int(r, 1, d - 1);
      return { type: "multiple-choice", prompt: `Write ${w * d + n}/${d} as a mixed number.`, ...choices(`${w} ${n}/${d}`, [`${w + 1} ${n}/${d}`, `${w} ${d - n === n ? n + 1 : d - n}/${d}`, `${n} ${w}/${d}`].filter((x) => x !== `${w} ${n}/${d}`)), explanation: `${d}/${d} is 1 whole. ${w * d + n} ÷ ${d} = ${w} with ${n} left over: ${w} ${n}/${d}.`, hint: `How many groups of ${d} fit in ${w * d + n}?` };
    }
    if (roll < 0.7) {
      const d = pick(r, [3, 4, 5, 6, 8, 10]), n = int(r, 1, d - 1), k = int(r, 2, 6);
      const top = n * k, g = gcd(top, d);
      const ans = top % d === 0 ? String(top / d) : top > d ? `${Math.floor(top / d)} ${(top % d) / g}/${d / g}` : `${top / g}/${d / g}`;
      return { type: "multiple-choice", prompt: `${k} × ${n}/${d} = ?`, ...choices(ans, notEqual(ans, [`${top}/${d * k}`, `${n + k}/${d}`, `${n}/${d * k}`, `${top + 1}/${d}`])), explanation: `${k} groups of ${n}/${d} is ${top}/${d}${ans !== `${top}/${d}` ? `, which is ${ans}` : ""}.`, hint: "Multiply the whole number by the top only." };
    }
    const d = pick(r, [4, 5, 6, 8, 10]), a = int(r, 3, d - 1), b = int(r, 1, a - 1);
    const name = pick(r, NAMES);
    return { type: "fill-blank", style: "word-problem", prompt: `${name} had ${a}/${d} of a pizza and ate ${b}/${d}. What fraction of the pizza is left? (Write a fraction, like 1/2)`, answer: { kind: "text", accepted: [...new Set([`${a - b}/${d}`, `${(a - b) / gcd(a - b, d)}/${d / gcd(a - b, d)}`])] }, explanation: `${a}/${d} − ${b}/${d} = ${a - b}/${d}. Subtract the tops and keep the bottom.`, hint: "Same denominators: subtract the numerators." };
  }, 10);
  return emit("g4.fractions", { 1: d1, 2: d2, 3: d3 });
}

function decimals(r: Rng): Question[] {
  const d1 = distinct(() => {
    const n = int(r, 1, 9);
    if (r() < 0.5) return { type: "multiple-choice", prompt: `Write ${n}/10 as a decimal.`, media: { kind: "fraction-bar", parts: 10, shaded: n, alt: `A bar with ${n} of 10 parts shaded` }, ...choices(`0.${n}`, [`0.0${n}`, `${n}.0`, `1.${n}`]), explanation: `${n}/10 means ${n} tenths, written 0.${n}.`, hint: "The first place after the point is tenths." } as Draft;
    const h = int(r, 11, 99);
    return { type: "multiple-choice", prompt: `Write ${h}/100 as a decimal.`, ...choices(`0.${h}`, [`${h}.0`, `0.0${h}`, `${Math.floor(h / 10)}.${h % 10}`]), explanation: `${h}/100 means ${h} hundredths, written 0.${String(h).padStart(2, "0")}.`, hint: "Hundredths use two places after the point." };
  }, 10);
  const d2 = distinct(() => {
    if (r() < 0.5) {
      const t = int(r, 1, 9);
      return { type: "fill-blank", prompt: `Fill in the blank: ${t}/10 = __/100`, answer: { kind: "text", accepted: [String(t * 10)] }, explanation: `Each tenth is 10 hundredths, so ${t}/10 = ${t * 10}/100.`, hint: "Multiply the top and bottom by 10." } as Draft;
    }
    const a = int(r, 1, 99), b = (a + int(r, 1, 40)) % 100 || 7;
    const fa = (a / 100).toFixed(2), fb = (b / 100).toFixed(2);
    const big = a > b ? fa : fb;
    return { type: "multiple-choice", prompt: `Which decimal is greater: ${fa} or ${fb}?`, ...choices(big, [big === fa ? fb : fa, "They are equal"]), explanation: `Compare tenths first, then hundredths: ${big} is greater.`, hint: "Compare the tenths digit first." };
  }, 10);
  const d3 = distinct(() => {
    const roll = r();
    if (roll < 0.4) {
      // Two tenths and two hundredths, so "longer is bigger" thinking gets caught.
      const vals = new Set<number>();
      while (vals.size < 2) vals.add(int(r, 1, 9) * 10);
      while (vals.size < 4) { const v = int(r, 1, 99); if (v % 10) vals.add(v); }
      const text = (v: number) => (v % 10 ? (v / 100).toFixed(2) : (v / 100).toFixed(1));
      const sorted = [...vals].sort((x, y) => x - y).map(text);
      return { type: "ordering", style: "interactive-math", prompt: "Put these decimals in order from least to greatest.", items: shuffle(r, sorted), answer: { kind: "ordering", order: sorted }, explanation: `Least to greatest: ${sorted.join(", ")}. Tip: write 0.5 as 0.50 so all have two places.`, hint: "Give every number two decimal places, then compare." };
    }
    const a = int(r, 1, 9), b = int(r, 1, 9), money = (a / 10 + b / 100).toFixed(2);
    return { type: "multiple-choice", prompt: `What is ${a}/10 + ${b}/100 as a decimal?`, ...choices(money, [`0.${b}${a}`, `${a}.${b}`, `0.${a + b}`, `0.${a}0${b}`].filter((x) => x !== money)), explanation: `${a}/10 = ${a * 10}/100. ${a * 10}/100 + ${b}/100 = ${a * 10 + b}/100 = ${money}.`, hint: "Change the tenths into hundredths first." };
  }, 10);
  return emit("g4.decimals", { 1: d1, 2: d2, 3: d3 });
}

function anglesMeasure(r: Rng): Question[] {
  const d1 = distinct(() => {
    if (r() < 0.55) {
      const deg = pick(r, [20, 35, 45, 60, 75, 90, 100, 120, 135, 150, 170]);
      const kind = deg < 90 ? "acute" : deg === 90 ? "right" : "obtuse";
      return { type: "multiple-choice", prompt: `An angle measures ${deg}°. What kind of angle is it?`, ...choices(kind, ["acute", "right", "obtuse", "straight"].filter((k) => k !== kind)), explanation: `Acute is less than 90°, right is exactly 90°, obtuse is between 90° and 180°. ${deg}° is ${kind}.`, hint: "Compare it with the corner of a book: 90°." } as Draft;
    }
    const [unit, big, per] = pick(r, [["meters", "kilometer", 1000], ["centimeters", "meter", 100], ["grams", "kilogram", 1000], ["milliliters", "liter", 1000], ["minutes", "hour", 60], ["seconds", "minute", 60]] as const);
    const k = int(r, 2, 6);
    return { type: "numeric", prompt: `How many ${unit} are in ${k} ${big}s?`, answer: { kind: "number", value: k * per }, unit, explanation: `1 ${big} = ${per} ${unit}, so ${k} ${big}s = ${k} × ${per} = ${fmt(k * per)} ${unit}.`, hint: `Remember: 1 ${big} = ${per} ${unit}.` };
  }, 10);
  const d2 = distinct(() => {
    if (r() < 0.5) {
      const a = pick(r, [25, 30, 35, 40, 45, 50, 55, 60, 65]);
      const right = r() < 0.5;
      const total = right ? 90 : 180;
      return { type: "numeric", prompt: `Two angles together make a ${right ? "right angle (90°)" : "straight line (180°)"}. One is ${a}°. What is the other?`, answer: { kind: "number", value: total - a }, unit: "°", explanation: `${total}° − ${a}° = ${total - a}°.`, hint: `The two angles add up to ${total}°.` } as Draft;
    }
    const w = int(r, 3, 15), l = int(r, w + 1, 25);
    const area = r() < 0.5;
    return { type: "numeric", style: "word-problem", prompt: `A garden is ${l} m long and ${w} m wide. What is its ${area ? "area" : "perimeter"}?`, answer: { kind: "number", value: area ? l * w : 2 * (l + w) }, unit: area ? "square meters" : "m", explanation: area ? `Area = length × width = ${l} × ${w} = ${l * w} square meters.` : `Perimeter = 2 × (${l} + ${w}) = ${2 * (l + w)} m.`, hint: area ? "Area covers the inside: multiply." : "Perimeter goes around the edge: add all sides." };
  }, 10);
  const d3 = distinct(() => {
    const roll = r();
    if (roll < 0.35) {
      const area = pick(r, [24, 30, 36, 40, 42, 48, 54, 56, 60, 72]), l = pick(r, factorsOf(area).filter((f) => f > 2 && f < area / 2));
      return { type: "numeric", style: "word-problem", prompt: `A rectangle has an area of ${area} square cm. Its length is ${l} cm. What is its perimeter?`, answer: { kind: "number", value: 2 * (l + area / l) }, unit: "cm", explanation: `Width = ${area} ÷ ${l} = ${area / l} cm. Perimeter = 2 × (${l} + ${area / l}) = ${2 * (l + area / l)} cm.`, hint: "Find the missing side first, then go around." };
    }
    if (roll < 0.7) {
      const m = int(r, 2, 9), cm = int(r, 5, 95);
      return { type: "numeric", prompt: `A ribbon is ${m} m ${cm} cm long. How long is it in centimeters?`, answer: { kind: "number", value: m * 100 + cm }, unit: "cm", explanation: `${m} m = ${m * 100} cm. ${m * 100} + ${cm} = ${m * 100 + cm} cm.`, hint: "1 meter = 100 centimeters." };
    }
    const turns = pick(r, [[90, "a quarter turn"], [180, "a half turn"], [270, "three quarters of a turn"], [360, "a full turn"]] as const);
    return { type: "multiple-choice", prompt: `How many degrees is ${turns[1]}?`, ...choices(`${turns[0]}°`, strs([90, 180, 270, 360, 45].filter((x) => x !== turns[0])).map((x) => `${x}°`)), explanation: `A full turn is 360°, so ${turns[1]} is ${turns[0]}°.`, hint: "A full turn is 360°." };
  }, 10);
  return emit("g4.angles-measure", { 1: d1, 2: d2, 3: d3 });
}

export function generateMathGrade4(r: Rng): Question[] {
  return [...placeValue(r), ...multiply(r), ...divide(r), ...factors(r), ...fractions(r), ...decimals(r), ...anglesMeasure(r)];
}
