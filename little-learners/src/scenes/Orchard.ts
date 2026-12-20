import Phaser from "phaser";
import { vibrate } from "../config";
import { sfx } from "../audio";
import { NUM } from "../learn";
import { label, panel } from "../kit";
import { MiniGame } from "./MiniGame";

const SPOTS: [number, number][] = [
  [-0.28, -0.55], [-0.12, -0.62], [0.05, -0.57], [0.22, -0.56], [0.33, -0.48], [-0.34, -0.45],
  [-0.2, -0.75], [0, -0.79], [0.18, -0.73], [-0.08, -0.9], [0.1, -0.91], [0.3, -0.65],
];
const word = (n: number) => NUM[n] ?? String(n);
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);

type Kind = "count" | "add" | "sub" | "mul" | "div" | "missing" | "word" | "half";

interface Problem {
  kind: Kind;
  eq: string; // shown big at the top of the card
  speech: string;
  answer: number;
  options: number[];
  /** Apples to draw, in groups; empty when the numbers are too big to draw. */
  groups: { count: number; faded: number }[];
  layout: "side" | "rows" | "none";
  perRow: number;
  story?: string; // word problems
  pic?: string; // a picture for the story
  hint: string;
  yes: string;
}

const NAMES = ["Mia", "Leo", "Ava", "Sam", "Zara", "Noah", "Ivy", "Omar", "Lily", "Max", "Aria", "Ben"];
const THINGS = [["apples", "🍎"], ["stickers", "⭐"], ["marbles", "🔮"], ["shells", "🐚"], ["crayons", "🖍️"], ["cookies", "🍪"]];
const R = (a: number, b: number) => Phaser.Math.Between(a, b);
const pickOne = <T,>(a: readonly T[]) => a[Math.floor(Math.random() * a.length)];

function options(answer: number, n: number): number[] {
  const opts = new Set<number>([answer]);
  const spread = answer >= 30 ? [1, 2, 10, 11, 9] : [1, 2, 3];
  let guard = 0;
  while (opts.size < n && guard++ < 100) {
    const o = answer + (Math.random() < 0.5 ? -1 : 1) * pickOne(spread);
    if (o >= 0) opts.add(o);
  }
  for (let k = 1; opts.size < n; k++) opts.add(answer + k + 3);
  return Phaser.Utils.Array.Shuffle([...opts]);
}

/**
 * Little: tap apples into the basket and count out loud, then "how many?" and first sums.
 * Big (6–10): + and − within 10 and 20, then two- and three-digit numbers, times tables,
 * sharing (÷), missing numbers, fractions of a number and story problems, level by level.
 */
export class Orchard extends MiniGame {
  readonly title = "Apple Orchard";
  private n = 0;
  private inBasket = 0;
  private onTree: boolean[] = [];
  private rounds = 0;
  private prob?: Problem;
  private countText?: Phaser.GameObjects.Text;
  private basketSlots: [number, number][] = [];
  private appleSize = 40;

  constructor() {
    super("Orchard");
  }

  protected firstRound() {
    this.rounds = 0;
    this.newRound();
  }

  private newRound() {
    const L = this.level;
    // Little explorers mostly fill the basket; from level 2 they also count and add.
    const basket = !this.big && (L < 1 || this.rounds % (L >= 3 ? 3 : 2) === 0);
    if (!basket) {
      let p = this.makeProblem();
      for (let k = 0; k < 4 && this.prob && p.eq === this.prob.eq; k++) p = this.makeProblem();
      this.prob = p;
      this.prompt(p.story ? "Story problem" : p.kind === "count" ? "How many apples?" : `${p.eq}`, p.speech);
    } else {
      this.prob = undefined;
      const max = Math.min(10, (L === 0 ? 5 : L === 1 ? 7 : 10) + Math.floor(this.rounds / 3));
      let n = Phaser.Math.Between(1, max);
      if (n === this.n) n = (n % max) + 1;
      this.n = n;
      this.inBasket = 0;
      this.onTree = SPOTS.map(() => true);
      this.prompt(`Put ${n} apple${n > 1 ? "s" : ""} in the basket`, `Tap the apples to put ${word(n)} apple${n > 1 ? "s" : ""} in the basket!`);
    }
    this.redraw();
  }

  private kinds(): Kind[] {
    const L = this.level;
    if (!this.big) {
      const k: Kind[] = ["count"];
      if (L >= 2) k.push("add");
      if (L >= 4) k.push("sub");
      return k;
    }
    // Big: each level brings in one new idea and keeps practising the ones before (see paths.ts).
    const byLevel: Kind[][] = [
      ["add", "sub"], // to 20
      ["add", "sub", "add"], // tens and ones
      ["mul", "add", "mul", "sub"], // 2, 5, 10 times tables
      ["add", "sub", "mul"], // to 100 with carrying
      ["mul", "missing", "mul", "add"], // all tables
      ["div", "missing", "mul", "div"], // sharing
      ["word", "div", "word", "mul"], // story problems
      ["half", "word", "half", "missing"], // fractions
      ["add", "sub", "word", "half"], // hundreds
      ["add", "sub", "mul", "div", "missing", "word", "half"], // champion: everything
    ];
    return byLevel[Math.min(L, byLevel.length - 1)];
  }

  private makeProblem(): Problem {
    const L = this.level;
    const big = this.big;
    const kinds = this.kinds();
    const kind = kinds[this.rounds % kinds.length];
    const nOpts = big && L >= 2 ? 4 : 3;
    const none = { groups: [] as Problem["groups"], layout: "none" as const, perRow: 5 };
    switch (kind) {
      case "count": {
        const n = R(L >= 3 ? 4 : 1, L >= 2 ? 10 : 6);
        return { kind, eq: "How many?", speech: "Count the apples. How many are there?", answer: n, options: options(n, 3), groups: [{ count: n, faded: 0 }], layout: "rows", perRow: 5,
          hint: "Touch each apple as you count.", yes: `Yes! ${cap(word(n))} apples!` };
      }
      case "add": {
        // Little: within 5 then 10. Big: 10, 20, then two-digit, then three-digit.
        const max = !big ? (L >= 3 ? 10 : 5) : L === 0 ? 20 : L <= 2 ? 99 : L <= 7 ? 100 : 1000;
        let a: number, b: number;
        if (max <= 20) {
          a = R(big ? 4 : 1, max - (big ? 3 : 1));
          b = R(big ? 2 : 1, max - a);
        } else if (big && L <= 2) {
          // two-digit, no carrying
          a = R(1, 7) * 10 + R(0, 5);
          b = R(1, 8 - Math.floor(a / 10)) * 10 + R(0, 9 - (a % 10));
        } else {
          a = R(Math.floor(max / 10), Math.floor(max * 0.6));
          b = R(Math.floor(max / 20) + 1, max - a);
        }
        const draw = a + b <= 20;
        return { kind, eq: `${a} + ${b} = ?`, speech: `What is ${word(a)} plus ${word(b)}?`, answer: a + b, options: options(a + b, nOpts),
          ...(draw ? { groups: [{ count: a, faded: 0 }, { count: b, faded: 0 }], layout: "side" as const, perRow: 5 } : none),
          hint: draw ? "Almost! Count all the apples together." : "Almost! Add the ones, then add the tens.", yes: `Yes! ${word(a)} plus ${word(b)} is ${word(a + b)}!` };
      }
      case "sub": {
        const max = !big ? 5 : L === 0 ? 20 : L <= 2 ? 99 : L <= 7 ? 100 : 1000;
        let a: number, b: number;
        if (max <= 20) {
          a = R(big ? 8 : 2, max);
          b = R(1, a - 1);
        } else if (L <= 2) {
          a = R(3, 9) * 10 + R(4, 9);
          b = R(1, Math.floor(a / 10) - 1) * 10 + R(0, a % 10);
        } else {
          a = R(Math.floor(max / 4), max);
          b = R(Math.floor(max / 20) + 1, a - 1);
        }
        const draw = a <= 20;
        return { kind, eq: `${a} − ${b} = ?`, speech: `What is ${word(a)} take away ${word(b)}?`, answer: a - b, options: options(a - b, nOpts),
          ...(draw ? { groups: [{ count: a, faded: b }], layout: "rows" as const, perRow: 5 } : none),
          hint: draw ? "Almost! Count the apples that are left." : "Almost! Take away the ones, then the tens.", yes: `Yes! ${word(a)} take away ${word(b)} is ${word(a - b)}!` };
      }
      case "mul": {
        const tables = L <= 2 ? [2, 5, 10] : L <= 3 ? [2, 3, 4, 5, 10] : [2, 3, 4, 5, 6, 7, 8, 9, 10];
        const b = pickOne(tables);
        const a = R(2, L <= 2 ? 6 : L <= 3 ? 8 : L >= 9 ? 12 : 10);
        const draw = a * b <= 30 && b <= 6;
        return { kind, eq: `${a} × ${b} = ?`, speech: `What is ${word(a)} times ${word(b)}?`, answer: a * b, options: options(a * b, nOpts),
          ...(draw ? { groups: Array.from({ length: a }, () => ({ count: b, faded: 0 })), layout: "rows" as const, perRow: b } : none),
          hint: draw ? `Almost! Count ${word(a)} rows of ${word(b)}.` : `Almost! Count up in ${word(b)}s, ${word(a)} times.`, yes: `Yes! ${word(a)} times ${word(b)} is ${word(a * b)}!` };
      }
      case "div": {
        const b = R(2, L >= 6 ? 10 : 5);
        const q = R(2, L >= 6 ? 10 : 8);
        const a = b * q;
        const draw = a <= 30 && q <= 6;
        return { kind, eq: `${a} ÷ ${b} = ?`, speech: `Share ${word(a)} apples into ${word(b)} equal groups. How many in each group?`, answer: q, options: options(q, nOpts),
          ...(draw ? { groups: Array.from({ length: b }, () => ({ count: q, faded: 0 })), layout: "rows" as const, perRow: q } : none),
          hint: `Almost! What times ${word(b)} makes ${word(a)}?`, yes: `Yes! ${word(a)} shared into ${word(b)} groups is ${word(q)} each!` };
      }
      case "missing": {
        const add = Math.random() < 0.5;
        const max = L >= 7 ? 100 : L >= 5 ? 50 : 20;
        const a = R(1, max - 2), b = R(1, max - a);
        const eq = add ? `${a} + ? = ${a + b}` : `${a + b} − ? = ${a}`;
        return { kind, eq, speech: add ? `${word(a)} plus what makes ${word(a + b)}?` : `${word(a + b)} take away what leaves ${word(a)}?`, answer: b, options: options(b, nOpts), ...none,
          hint: add ? `Almost! Count up from ${a} to ${a + b}.` : `Almost! How far is it from ${a} up to ${a + b}?`, yes: `Yes! The missing number is ${word(b)}!` };
      }
      case "half": {
        const frac = pickOne([[2, "half"], [3, "a third"], [4, "a quarter"]] as const);
        const whole = frac[0] * R(2, L >= 8 ? 12 : 8);
        const ans = whole / frac[0];
        return { kind, eq: `1/${frac[0]} of ${whole} = ?`, speech: `What is ${frac[1]} of ${word(whole)}?`, answer: ans, options: options(ans, nOpts), ...none,
          hint: `Almost! Share ${whole} into ${frac[0]} equal groups.`, yes: `Yes! ${frac[1]} of ${word(whole)} is ${word(ans)}!` };
      }
      case "word": {
        const who = pickOne(NAMES);
        const [things, pic] = pickOne(THINGS);
        const t = R(0, 3);
        let story: string, answer: number;
        if (t === 0) {
          const a = R(L >= 8 ? 120 : 15, L >= 8 ? 600 : 60), b = R(L >= 8 ? 50 : 6, L >= 8 ? 300 : 35);
          story = `${who} has ${a} ${things}. A friend gives ${who} ${b} more. How many ${things} does ${who} have now?`;
          answer = a + b;
        } else if (t === 1) {
          const a = R(L >= 8 ? 200 : 25, L >= 8 ? 900 : 90), b = R(5, a - 5);
          story = `${who} has ${a} ${things} and gives away ${b}. How many ${things} are left?`;
          answer = a - b;
        } else if (t === 2) {
          const a = R(2, 9), b = R(2, 10);
          story = `There are ${a} bags with ${b} ${things} in each bag. How many ${things} are there altogether?`;
          answer = a * b;
        } else {
          const b = R(2, 8), q = R(2, 9);
          story = `${who} shares ${b * q} ${things} equally between ${b} friends. How many does each friend get?`;
          answer = q;
        }
        return { kind, eq: "?", speech: story, story, pic, answer, options: options(answer, nOpts), ...none, hint: "Almost! Read the story again. Tap the speaker to hear it.", yes: `Yes! The answer is ${word(answer)}!` };
      }
    }
  }

  protected draw() {
    if (this.prob) this.drawProblem(this.prob);
    else if (this.n) this.drawTree();
  }

  // ---------- little: counting into the basket ----------

  private drawTree() {
    const a = this.area, u = this.u;
    const land = a.w > a.h * 1.15;
    const treeH = land ? a.h * 1.02 : a.h * 0.6;
    const treeW = (treeH * 520) / 640;
    const tx = land ? a.x + a.w * 0.33 : a.x + a.w / 2;
    const ty = land ? a.y + a.h : a.y + treeH;
    const tree = this.add.image(tx, ty, "tree").setOrigin(0.5, 1);
    tree.setScale(treeH / tree.height);
    this.stage.add(tree);

    const bw = land ? Math.min(a.w * 0.34, 300 * u) : Math.min(a.w * 0.6, 280 * u);
    const bx = land ? a.x + a.w * 0.75 : a.x + a.w / 2;
    const by = a.y + a.h - 6 * u;
    const basket = this.add.image(bx, by, "basket").setOrigin(0.5, 1);
    basket.setScale(bw / basket.width);
    const bh = basket.displayHeight;

    this.appleSize = Math.max(34 * u, treeH * 0.085);
    const s = this.appleSize;
    // Where apples sit in the basket: rows from the bottom up.
    this.basketSlots = [];
    const perRow = Math.max(3, Math.floor((bw * 0.78) / (s * 0.9)));
    for (let i = 0; i < 10; i++) {
      const r = Math.floor(i / perRow), c = i % perRow;
      const inRow = perRow;
      this.basketSlots.push([bx + (c - (inRow - 1) / 2) * s * 0.9, by - bh * 0.42 - r * s * 0.7]);
    }
    for (let i = 0; i < this.inBasket; i++) {
      const [x, y] = this.basketSlots[i];
      const ap = this.add.image(x, y, "apple");
      ap.setScale(s / ap.width);
      this.stage.add(ap);
    }
    this.stage.add(basket);

    this.countText = label(this, bx, by - bh - 16 * u, `${this.inBasket} / ${this.n}`, 54 * u, "#c62828", { stroke: "#ffffff", strokeThickness: 8 * u }).setOrigin(0.5, 1);
    this.stage.add(this.countText);

    SPOTS.forEach(([fx, fy], i) => {
      if (!this.onTree[i]) return;
      const ap = this.add.image(tx + fx * treeW, ty + fy * treeH, "apple");
      ap.setScale(s / ap.width);
      ap.setInteractive(new Phaser.Geom.Circle(ap.width / 2, ap.height / 2, ap.width * 0.75), Phaser.Geom.Circle.Contains);
      this.tweens.add({ targets: ap, angle: { from: -6, to: 6 }, duration: 900 + i * 60, yoyo: true, repeat: -1, ease: "Sine.inOut" });
      ap.on("pointerdown", () => this.pick(i, ap));
      this.stage.add(ap);
    });
  }

  private pick(i: number, ap: Phaser.GameObjects.Image) {
    if (this.inBasket >= this.n) {
      this.say("The basket has enough apples!");
      sfx.tryAgain();
      return;
    }
    this.onTree[i] = false;
    this.inBasket++;
    const count = this.inBasket;
    ap.disableInteractive();
    this.tweens.killTweensOf(ap);
    ap.setAngle(0);
    sfx.pop();
    vibrate(12);
    this.fx.explode(8, ap.x, ap.y);
    const [x, y] = this.basketSlots[count - 1];
    this.tweens.add({ targets: ap, x, duration: 520, ease: "Sine.inOut" });
    this.tweens.add({ targets: ap, y, duration: 520, ease: "Bounce.out" });
    this.countText?.setText(`${count} / ${this.n}`);
    if (this.countText) this.tweens.add({ targets: this.countText, scale: 1.2, duration: 120, yoyo: true });
    if (count >= this.n) {
      this.rounds++;
      const wait = this.win(1, `${cap(word(this.n))}! ${cap(word(this.n))} apple${this.n > 1 ? "s" : ""} in the basket. Great counting!`);
      this.later(3400 + wait, () => this.newRound(), () => this.newRound());
    } else this.say(`${cap(word(count))}!`);
  }

  // ---------- big: apple math ----------

  private drawProblem(p: Problem) {
    const a = this.area, u = this.u;
    const pw = Math.min(a.w, 720 * u);
    const ansSize = Math.min(86 * u, a.h * 0.18);
    const ansRows = p.options.length * (ansSize + 20 * u) > pw && p.options.length > 3 ? 2 : 1;
    const ansH = ansRows * ansSize + (ansRows - 1) * 16 * u;
    const maxPh = Math.min(a.h - ansH - 30 * u, 400 * u);
    const eqSize = Math.min(p.layout === "none" ? 72 * u : 52 * u, maxPh * 0.22);
    let ph: number;
    let body: (box: Phaser.GameObjects.Container, top: number) => void;

    if (p.story) {
      const fs = Math.min(30 * u, (pw - 60 * u) / 18);
      const t = label(this, 0, 0, p.story, fs, "#37474f", { wordWrap: { width: pw - 60 * u }, align: "center", lineSpacing: 6 * u }).setOrigin(0.5, 0);
      const picH = p.pic && maxPh > t.height + 140 * u ? 70 * u : 0;
      ph = Math.min(maxPh, t.height + 50 * u + picH);
      t.destroy();
      body = (box) => {
        if (picH) {
          const e = label(this, 0, -ph / 2 + 16 * u + picH / 2, `${p.pic} ${p.pic} ${p.pic}`, picH * 0.62, "#37474f").setOrigin(0.5);
          box.add(e);
          this.tweens.add({ targets: e, angle: { from: -4, to: 4 }, duration: 900, yoyo: true, repeat: -1, ease: "Sine.inOut" });
        }
        box.add(label(this, 0, -ph / 2 + 24 * u + picH, p.story!, fs, "#37474f", { wordWrap: { width: pw - 60 * u }, align: "center", lineSpacing: 6 * u }).setOrigin(0.5, 0));
      };
    } else if (p.layout === "none") {
      ph = Math.min(maxPh, eqSize * 2.2);
      body = (box) => box.add(label(this, 0, 0, p.eq, eqSize, "#37474f").setOrigin(0.5));
    } else {
      const perRow = p.perRow;
      const groups = p.groups;
      const horizontal = p.layout === "side";
      const rowsOf = (g: { count: number }) => Math.ceil(g.count / perRow);
      const rowsTotal = groups.reduce((n, g) => n + rowsOf(g), 0);
      const maxRows = horizontal ? Math.max(...groups.map(rowsOf)) : rowsTotal;
      const colsTotal = horizontal ? perRow * 2 + 1.5 : perRow;
      const grouped = !horizontal && groups.length > 1;
      const rowUnits = maxRows * 1.05 + (grouped ? (groups.length - 1) * 0.3 : 0);
      const s = Math.min((maxPh - eqSize * 1.3 - 46 * u) / rowUnits, (pw - 40 * u) / (colsTotal * 1.08), 56 * u);
      ph = Math.min(maxPh, eqSize * 1.3 + 46 * u + rowUnits * s);
      body = (box, top) => {
        const place = (g: { count: number; faded: number }, ox: number, oy: number) => {
          for (let i = 0; i < g.count; i++) {
            const r = Math.floor(i / perRow), c = i % perRow;
            const x = ox + (c - (Math.min(perRow, g.count) - 1) / 2) * s * 1.08;
            const y = oy + r * s * 1.05;
            const ap = this.add.image(x, y, "apple");
            ap.setScale(s / ap.width);
            box.add(ap);
            if (i >= g.count - g.faded) {
              ap.setAlpha(0.3);
              box.add(label(this, x, y, "×", s * 0.9, "#c62828").setOrigin(0.5));
            }
          }
        };
        if (horizontal) {
          const gw = perRow * s * 1.08;
          place(groups[0], -gw / 2 - s * 0.8, top + s / 2);
          place(groups[1], gw / 2 + s * 0.8, top + s / 2);
          box.add(label(this, 0, top + (maxRows * s) / 2, "+", s * 1.1, "#37474f").setOrigin(0.5));
        } else {
          let y = top + s / 2;
          for (const g of groups) {
            place(g, 0, y);
            y += rowsOf(g) * s * 1.05 + (grouped ? s * 0.3 : 0);
          }
        }
      };
    }

    const used = ph + 22 * u + ansH;
    const cx = a.x + a.w / 2, cy = a.y + Math.max(0, (a.h - used) / 2) + ph / 2;
    const box = this.add.container(cx, cy);
    box.add(panel(this, pw, ph, 0xffffff, 0xef9a9a, u));
    let top = -ph / 2 + 14 * u;
    if (p.layout !== "none" && !p.story) {
      const eq = label(this, 0, top, p.eq, eqSize, "#37474f").setOrigin(0.5, 0);
      box.add(eq);
      top += eq.height + 12 * u;
    }
    body(box, top);
    this.stage.add(box);

    const ay = cy + ph / 2 + 22 * u + ansSize / 2;
    this.choices(p.options.map(String), cx, ay, ansSize, pw, (i, c, x) => this.answer(p.options[i], c, x));
  }

  private answer(n: number, c: Phaser.GameObjects.Container, x: number) {
    const p = this.prob;
    if (!p) return;
    if (n === p.answer) {
      this.prob = undefined;
      this.rounds++;
      this.tweens.add({ targets: c, scale: 1.25, duration: 200, yoyo: true });
      this.fx.explode(20, c.x, c.y);
      const wait = this.win(1, p.yes);
      this.later(3200 + wait, () => this.newRound(), () => this.newRound());
    } else {
      sfx.tryAgain();
      this.shake(c, x);
      this.say(p.hint);
    }
  }
}
