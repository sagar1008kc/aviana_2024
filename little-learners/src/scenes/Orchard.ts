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

interface Problem {
  a: number;
  b: number;
  op: "+" | "−" | "×";
  answer: number;
  options: number[];
}

/** Little: tap apples into the basket and count out loud. Big: apple math with + − ×. */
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
    if (this.big) {
      this.prob = this.makeProblem();
      const p = this.prob;
      const spoken = p.op === "+" ? "plus" : p.op === "−" ? "take away" : "times";
      this.prompt(`${p.a} ${p.op} ${p.b} = ?`, `Apple math! What is ${word(p.a)} ${spoken} ${word(p.b)}?`);
    } else {
      this.prob = undefined;
      const max = Math.min(10, 4 + this.rounds);
      let n = Phaser.Math.Between(1, max);
      if (n === this.n) n = (n % max) + 1;
      this.n = n;
      this.inBasket = 0;
      this.onTree = SPOTS.map(() => true);
      this.prompt(`Put ${n} apple${n > 1 ? "s" : ""} in the basket`, `Tap the apples to put ${word(n)} apple${n > 1 ? "s" : ""} in the basket!`);
    }
    this.redraw();
  }

  private makeProblem(): Problem {
    const kind = this.rounds % 3;
    let a: number, b: number, op: Problem["op"], answer: number;
    if (kind === 0) {
      a = Phaser.Math.Between(2, 10);
      b = Phaser.Math.Between(1, Math.min(10, 20 - a));
      op = "+";
      answer = a + b;
    } else if (kind === 1) {
      a = Phaser.Math.Between(5, 15);
      b = Phaser.Math.Between(1, a - 1);
      op = "−";
      answer = a - b;
    } else {
      a = Phaser.Math.Between(2, 5);
      b = Phaser.Math.Between(2, 5);
      op = "×";
      answer = a * b;
    }
    const opts = new Set<number>([answer]);
    while (opts.size < 3) {
      const o = answer + Phaser.Math.Between(-3, 3);
      if (o >= 0 && o !== answer) opts.add(o);
    }
    return { a, b, op, answer, options: Phaser.Utils.Array.Shuffle([...opts]) };
  }

  protected draw() {
    if (this.big && this.prob) this.drawProblem(this.prob);
    else if (!this.big && this.n) this.drawTree();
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
      this.win(1, `${cap(word(this.n))}! ${cap(word(this.n))} apple${this.n > 1 ? "s" : ""} in the basket. Great counting!`);
      this.later(3400, () => this.newRound(), () => this.newRound());
    } else this.say(`${cap(word(count))}!`);
  }

  // ---------- big: apple math ----------

  private drawProblem(p: Problem) {
    const a = this.area, u = this.u;
    const pw = Math.min(a.w, 720 * u);
    const ansSize = Math.min(86 * u, a.h * 0.2);
    const maxPh = Math.min(a.h - ansSize - 40 * u, 380 * u);
    const groups: { count: number; faded: number }[] =
      p.op === "+" ? [{ count: p.a, faded: 0 }, { count: p.b, faded: 0 }] : p.op === "−" ? [{ count: p.a, faded: p.b }] : Array.from({ length: p.a }, () => ({ count: p.b, faded: 0 }));
    const perRow = p.op === "×" ? p.b : 5;
    let rowsTotal = 0;
    for (const g of groups) rowsTotal += Math.ceil(g.count / perRow);
    const horizontal = p.op === "+";
    const maxRows = horizontal ? Math.max(...groups.map((g) => Math.ceil(g.count / perRow))) : rowsTotal;
    const colsTotal = horizontal ? perRow * 2 + 1.5 : perRow;
    const eqSize = Math.min(52 * u, maxPh * 0.18);
    const rowUnits = maxRows * 1.05 + (horizontal || p.op === "×" ? 0 : (groups.length - 1) * 0.25);
    const s = Math.min((maxPh - eqSize * 1.3 - 46 * u) / rowUnits, (pw - 40 * u) / (colsTotal * 1.08), 56 * u);
    // The card is only as tall as what it shows.
    const ph = Math.min(maxPh, eqSize * 1.3 + 46 * u + rowUnits * s);
    const used = ph + 22 * u + ansSize;
    const cx = a.x + a.w / 2, cy = a.y + Math.max(0, (a.h - used) / 2) + ph / 2;
    const box = this.add.container(cx, cy);
    box.add(panel(this, pw, ph, 0xffffff, 0xef9a9a, u));
    const eq = label(this, 0, -ph / 2 + 14 * u, `${p.a} ${p.op} ${p.b} = ?`, eqSize, "#37474f").setOrigin(0.5, 0);
    box.add(eq);
    const top = -ph / 2 + eq.height + 26 * u;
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
        y += Math.ceil(g.count / perRow) * s * 1.05 + (p.op === "×" ? 0 : s * 0.25);
      }
    }
    this.stage.add(box);

    const ay = cy + ph / 2 + 22 * u + ansSize / 2;
    const fills = [0x81d4fa, 0xffcc80, 0xce93d8];
    p.options.forEach((n, i) => {
      const x = cx + (i - 1) * (ansSize + 26 * u);
      const c = this.add.container(x, ay);
      const g = this.add.graphics();
      g.fillStyle(0x000000, 0.12).fillCircle(0, 5 * u, ansSize / 2);
      g.fillStyle(fills[i], 1).fillCircle(0, 0, ansSize / 2);
      g.lineStyle(4 * u, 0xffffff, 1).strokeCircle(0, 0, ansSize / 2 - 2 * u);
      c.add([g, label(this, 0, 0, String(n), ansSize * 0.5, "#263238").setOrigin(0.5)]);
      c.setSize(ansSize, ansSize).setInteractive(new Phaser.Geom.Circle(ansSize / 2, ansSize / 2, ansSize / 2), Phaser.Geom.Circle.Contains);
      c.on("pointerdown", () => this.answer(n, c, x));
      this.stage.add(c);
    });
  }

  private answer(n: number, c: Phaser.GameObjects.Container, x: number) {
    const p = this.prob;
    if (!p) return;
    vibrate(10);
    if (n === p.answer) {
      this.prob = undefined;
      this.rounds++;
      this.tweens.add({ targets: c, scale: 1.25, duration: 200, yoyo: true });
      this.fx.explode(20, c.x, c.y);
      const spoken = p.op === "+" ? "plus" : p.op === "−" ? "take away" : "times";
      this.win(1, `Yes! ${word(p.a)} ${spoken} ${word(p.b)} is ${word(p.answer)}!`);
      this.later(3200, () => this.newRound(), () => this.newRound());
    } else {
      sfx.tryAgain();
      this.tweens.add({ targets: c, x: x + 10 * this.u, duration: 60, yoyo: true, repeat: 3, onComplete: () => c.setX(x) });
      this.say(p.op === "+" ? "Almost! Count all the apples together." : p.op === "−" ? "Almost! Count the apples that are left." : `Almost! Count ${word(p.a)} rows of ${word(p.b)}.`);
    }
  }
}
