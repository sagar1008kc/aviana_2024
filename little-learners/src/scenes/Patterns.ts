import Phaser from "phaser";
import { sfx } from "../audio";
import { label, panel } from "../kit";
import { NUM } from "../learn";
import { MiniGame } from "./MiniGame";

type Shape = "circle" | "square" | "triangle" | "star" | "heart" | "rectangle" | "oval" | "diamond" | "pentagon" | "hexagon" | "octagon";
const SIDES: Partial<Record<Shape, number>> = { triangle: 3, square: 4, rectangle: 4, diamond: 4, pentagon: 5, hexagon: 6, octagon: 8 };
const BASIC: Shape[] = ["circle", "square", "triangle", "star", "heart", "rectangle", "oval", "diamond"];
const COLORS: [string, number][] = [["red", 0xe53935], ["blue", 0x1e88e5], ["yellow", 0xfdd835], ["green", 0x43a047], ["purple", 0x8e24aa], ["orange", 0xfb8c00], ["pink", 0xec407a]];

interface Item {
  shape?: Shape;
  color?: number;
  colorName?: string;
  n?: number;
}

interface Round {
  text: string;
  speech: string;
  seq?: Item[]; // shown in a row, ending with "?"
  options: Item[];
  answer: number; // index into options
  yes: string;
  hint: string;
}

const rand = <T,>(a: readonly T[]) => a[Math.floor(Math.random() * a.length)];
const shuffle = <T,>(a: T[]) => Phaser.Utils.Array.Shuffle(a.slice());
const nameOf = (it: Item) => (it.n !== undefined ? String(it.n) : `${it.colorName ? it.colorName + " " : ""}${it.shape}`);

/** Draw a shape centred on (x, y) that fits in a box of `s`. */
function drawShape(g: Phaser.GameObjects.Graphics, shape: Shape, x: number, y: number, s: number, color: number, edge: number) {
  const r = s / 2;
  g.fillStyle(color, 1);
  g.lineStyle(Math.max(2, s * 0.05), edge, 1);
  const poly = (n: number, rot = -Math.PI / 2, rx = r, ry = r) => {
    const pts = Array.from({ length: n }, (_, i) => new Phaser.Math.Vector2(x + rx * Math.cos(rot + (i * 2 * Math.PI) / n), y + ry * Math.sin(rot + (i * 2 * Math.PI) / n)));
    g.fillPoints(pts, true).strokePoints(pts, true);
  };
  switch (shape) {
    case "circle":
      g.fillCircle(x, y, r * 0.92).strokeCircle(x, y, r * 0.92);
      break;
    case "oval":
      g.fillEllipse(x, y, s * 0.95, s * 0.62).strokeEllipse(x, y, s * 0.95, s * 0.62);
      break;
    case "square":
      g.fillRect(x - r * 0.8, y - r * 0.8, s * 0.8, s * 0.8).strokeRect(x - r * 0.8, y - r * 0.8, s * 0.8, s * 0.8);
      break;
    case "rectangle":
      g.fillRect(x - r * 0.95, y - r * 0.55, s * 0.95, s * 0.55).strokeRect(x - r * 0.95, y - r * 0.55, s * 0.95, s * 0.55);
      break;
    case "triangle":
      poly(3, -Math.PI / 2, r * 1.02, r * 1.02);
      break;
    case "diamond":
      poly(4, -Math.PI / 2, r * 0.7, r * 0.98);
      break;
    case "pentagon":
      poly(5);
      break;
    case "hexagon":
      poly(6, 0);
      break;
    case "octagon":
      poly(8, Math.PI / 8);
      break;
    case "star": {
      const pts = Array.from({ length: 10 }, (_, i) => {
        const rr = i % 2 === 0 ? r : r * 0.45;
        const a = -Math.PI / 2 + (i * Math.PI) / 5;
        return new Phaser.Math.Vector2(x + rr * Math.cos(a), y + rr * Math.sin(a) + r * 0.06);
      });
      g.fillPoints(pts, true).strokePoints(pts, true);
      break;
    }
    case "heart": {
      const pts: Phaser.Math.Vector2[] = [];
      for (let t = 0; t < Math.PI * 2; t += 0.1) {
        const hx = 16 * Math.sin(t) ** 3;
        const hy = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
        pts.push(new Phaser.Math.Vector2(x + (hx / 17) * r, y - (hy / 17) * r + r * 0.1));
      }
      g.fillPoints(pts, true).strokePoints(pts, true);
      break;
    }
  }
}

/** Shapes, colours, "what comes next?" patterns and number sequences. */
export class Patterns extends MiniGame {
  readonly title = "Shape Patterns";
  private round?: Round;
  private rounds = 0;
  private lastText = "";

  constructor() {
    super("Patterns");
  }

  protected firstRound() {
    this.rounds = 0;
    this.newRound();
  }

  private kinds(): string[] {
    const L = this.level;
    if (!this.big) {
      const k = ["shape"];
      if (L >= 1) k.push("colorShape");
      if (L >= 2) k.push("ab");
      if (L >= 4) k.push("abc", "count");
      return k;
    }
    const k = ["abc", "plus"];
    if (L >= 1) k.push("minus");
    if (L >= 2) k.push("sides");
    if (L >= 3) k.push("skip", "corners");
    if (L >= 5) k.push("growing", "double");
    return k;
  }

  private newRound() {
    const kinds = this.kinds();
    let r = this.makeRound(kinds[this.rounds % kinds.length]);
    for (let i = 0; i < 4 && r.text + nameOf(r.options[r.answer]) === this.lastText; i++) r = this.makeRound(kinds[this.rounds % kinds.length]);
    this.lastText = r.text + nameOf(r.options[r.answer]);
    this.round = r;
    this.prompt(r.text, r.speech);
    this.redraw();
  }

  private makeRound(kind: string): Round {
    const L = this.level;
    const nOpts = this.big || L >= 3 ? 4 : 3;
    const withAnswer = (answer: Item, wrong: Item[], extra: Omit<Round, "options" | "answer">): Round => {
      const opts = shuffle([answer, ...wrong.slice(0, nOpts - 1)]);
      return { ...extra, options: opts, answer: opts.indexOf(answer) };
    };
    const color = () => rand(COLORS);
    switch (kind) {
      case "shape": {
        const pool = shuffle(BASIC.slice(0, L >= 1 ? 8 : 5));
        const [cn, c] = color();
        const target: Item = { shape: pool[0], color: c, colorName: cn };
        const wrong = pool.slice(1).map((s) => ({ shape: s, color: color()[1] }));
        return withAnswer(target, wrong, { text: `Tap the ${pool[0]}`, speech: `Can you find the ${pool[0]}?`, yes: `Yes! That's a ${pool[0]}!`, hint: `That's not a ${pool[0]}. Try again!` });
      }
      case "colorShape": {
        const s = rand(BASIC.slice(0, 6));
        const [cn, c] = color();
        const target: Item = { shape: s, color: c, colorName: cn };
        const wrong: Item[] = shuffle(COLORS.filter(([n]) => n !== cn)).slice(0, 1).map(([n, col]) => ({ shape: s, color: col, colorName: n }));
        const others = shuffle(BASIC.filter((b) => b !== s)).slice(0, 3).map((b) => ({ shape: b, color: c, colorName: cn }));
        return withAnswer(target, shuffle([...wrong, ...others]), { text: `Tap the ${cn} ${s}`, speech: `Find the ${cn} ${s}!`, yes: `Yes! The ${cn} ${s}!`, hint: `Look for a ${s} that is ${cn}.` });
      }
      case "ab":
      case "abc": {
        const unitLen = kind === "ab" ? 2 : this.big && L >= 2 ? rand([3, 4]) : 3;
        const shapes = shuffle(BASIC).slice(0, 4);
        const cols = shuffle(COLORS).slice(0, 4);
        // Unit like AB, ABC, AAB, ABB or ABCD.
        const units = unitLen === 2 ? [[0, 1]] : unitLen === 3 ? [[0, 1, 2], [0, 0, 1], [0, 1, 1]] : [[0, 1, 2, 3], [0, 0, 1, 1]];
        const unit = rand(units);
        const make = (i: number): Item => ({ shape: shapes[i], color: cols[i][1], colorName: cols[i][0] });
        const len = Math.max(5, unit.length * 2 + (L >= 3 ? 1 : 0));
        const seq = Array.from({ length: len }, (_, i) => make(unit[i % unit.length]));
        const answer = make(unit[len % unit.length]);
        const wrong = [0, 1, 2, 3].filter((i) => i !== unit[len % unit.length]).map(make);
        return withAnswer(answer, shuffle(wrong), {
          text: "What comes next?", seq, speech: `Look at the pattern: ${seq.map(nameOf).join(", ")}. What comes next?`,
          yes: `Yes! The ${nameOf(answer)} comes next!`, hint: "Say the pattern out loud and find what repeats.",
        });
      }
      case "count": {
        const n = Phaser.Math.Between(2, 8);
        const s = rand(BASIC.slice(0, 5));
        const [cn, c] = color();
        const seq = Array.from({ length: n }, () => ({ shape: s, color: c, colorName: cn }));
        const answer: Item = { n };
        const wrong = shuffle([n - 1, n + 1, n + 2, n - 2].filter((k) => k > 0)).map((k) => ({ n: k }));
        return withAnswer(answer, wrong, { text: `How many ${s}s?`, seq, speech: `Count the ${cn} ${s}s. How many are there?`, yes: `Yes! ${NUM[n]} ${s}s!`, hint: "Touch each one as you count." });
      }
      case "plus":
      case "minus":
      case "skip":
      case "growing":
      case "double": {
        let seq: number[];
        let rule: string;
        if (kind === "plus") {
          const step = rand(L >= 2 ? [2, 5, 10, 3] : [1, 2, 5, 10]);
          const start = Phaser.Math.Between(0, L >= 2 ? 30 : 10);
          seq = Array.from({ length: 5 }, (_, i) => start + i * step);
          rule = `add ${step} each time`;
        } else if (kind === "minus") {
          const step = rand(L >= 3 ? [2, 5, 10, 25] : [1, 2, 10]);
          const start = step * Phaser.Math.Between(6, 12) + Phaser.Math.Between(0, step - 1);
          seq = Array.from({ length: 5 }, (_, i) => start - i * step);
          rule = `take away ${step} each time`;
        } else if (kind === "skip") {
          const step = rand([3, 4, 6, 7, 8, 9, 11, 25, 50, 100]);
          const start = step * Phaser.Math.Between(0, 4);
          seq = Array.from({ length: 5 }, (_, i) => start + i * step);
          rule = `count in ${step}s`;
        } else if (kind === "growing") {
          const start = Phaser.Math.Between(1, 10);
          seq = [start];
          for (let i = 1; i < 5; i++) seq.push(seq[i - 1] + i);
          rule = "add one more each time: plus 1, plus 2, plus 3";
        } else {
          const start = rand([1, 2, 3, 5]);
          seq = Array.from({ length: 5 }, (_, i) => start * 2 ** i);
          rule = "double the number each time";
        }
        const ans = seq.pop()!;
        const diff = Math.abs(seq[3] - seq[2]) || 1;
        const wrong = shuffle([ans + 1, ans - 1, ans + diff, ans - diff, ans + 2].filter((k, i, a) => k !== ans && k >= 0 && a.indexOf(k) === i)).map((k) => ({ n: k }));
        return withAnswer({ n: ans }, wrong, {
          text: "What number comes next?", seq: seq.map((n) => ({ n })), speech: `Number pattern! ${seq.join(", ")}. What comes next?`,
          yes: `Yes! ${ans}! The rule is: ${rule}.`, hint: "Look at how much the numbers change each time.",
        });
      }
      case "sides":
      case "corners": {
        const pool: Shape[] = ["triangle", "square", "pentagon", "hexagon", "octagon", "circle"];
        const s = rand(pool.slice(0, 5));
        const n = SIDES[s]!;
        const word = kind === "sides" ? "sides" : "corners";
        const target: Item = { shape: s, color: color()[1] };
        const wrong = shuffle(pool.filter((p) => p !== s && SIDES[p] !== n)).map((p) => ({ shape: p, color: color()[1] }));
        return withAnswer(target, wrong, {
          text: `Which shape has ${n} ${word}?`, speech: `Which shape has ${NUM[n]} ${word}?`,
          yes: `Yes! A ${s} has ${NUM[n]} ${word}!`, hint: `Count the ${word} on each shape.`,
        });
      }
    }
    throw new Error(kind);
  }

  protected draw() {
    const r = this.round;
    if (!r) return;
    const a = this.area, u = this.u;
    const cx = a.x + a.w / 2;
    const hasSeq = !!r.seq;
    const optSize = Math.min(130 * u, (a.w - 30 * u) / (r.options.length * 1.18), a.h * (hasSeq ? 0.3 : 0.45));
    let y = a.y + 10 * u;

    if (r.seq) {
      const n = r.seq.length + (r.options[0].n !== undefined && r.text.startsWith("How many") ? 0 : 1);
      const numbers = r.seq[0].n !== undefined;
      const perRow = Math.min(n, a.w > 700 * u ? 10 : 6);
      const rowsN = Math.ceil(n / perRow);
      const cell = Math.min(110 * u, (Math.min(a.w, 900 * u) - 40 * u) / (perRow * (numbers ? 1.25 : 1.1)), (a.h - optSize - 80 * u) / (rowsN * 1.15));
      const pw = Math.min(a.w, perRow * cell * (numbers ? 1.25 : 1.1) + 40 * u);
      const ph = rowsN * cell * 1.15 + 30 * u;
      const box = this.add.container(cx, y + ph / 2);
      box.add(panel(this, pw, ph, 0xffffff, 0x90caf9, u));
      const g = this.add.graphics();
      box.add(g);
      const step = cell * (numbers ? 1.25 : 1.1);
      for (let i = 0; i < n; i++) {
        const row = Math.floor(i / perRow), col = i % perRow;
        const inRow = Math.min(perRow, n - row * perRow);
        const x = (col - (inRow - 1) / 2) * step;
        const yy = -ph / 2 + 15 * u + cell * 0.575 + row * cell * 1.15;
        const it = r.seq[i];
        if (!it) {
          const q = this.add.graphics();
          q.lineStyle(4 * u, 0xab47bc, 1).strokeRoundedRect(x - cell / 2, yy - cell / 2, cell, cell, 14 * u);
          box.add(q);
          const t = label(this, x, yy, "?", cell * 0.6, "#ab47bc").setOrigin(0.5);
          box.add(t);
          this.tweens.add({ targets: t, scale: 1.15, duration: 600, yoyo: true, repeat: -1 });
        } else if (it.n !== undefined) box.add(label(this, x, yy, String(it.n), Math.min(cell * 0.55, step / Math.max(2, String(it.n).length * 0.62)), "#37474f").setOrigin(0.5));
        else drawShape(g, it.shape!, x, yy, cell * 0.86, it.color!, 0x37474f);
      }
      this.stage.add(box);
      y += ph + 24 * u;
    } else y += Math.max(0, (a.h - optSize * 1.4) / 2 - 20 * u);

    // Options
    if (r.options[0].n !== undefined) {
      this.choices(r.options.map((o) => String(o.n)), cx, y + optSize * 0.45, Math.min(optSize * 0.9, 90 * u), a.w, (i, c, x) => this.pick(i, c, x));
      return;
    }
    const gap = 18 * u;
    r.options.forEach((o, i) => {
      const x = cx + (i - (r.options.length - 1) / 2) * (optSize + gap);
      const c = this.add.container(x, y + optSize / 2);
      c.add(panel(this, optSize, optSize, 0xfffdf5, 0xffca28, u, 22));
      const g = this.add.graphics();
      drawShape(g, o.shape!, 0, 0, optSize * 0.7, o.color!, 0x37474f);
      c.add(g);
      c.setSize(optSize, optSize).setInteractive({ useHandCursor: true });
      c.on("pointerdown", () => this.pick(i, c, x));
      this.stage.add(c);
    });
  }

  private pick(i: number, c: Phaser.GameObjects.Container, x: number) {
    const r = this.round;
    if (!r) return;
    if (i === r.answer) {
      this.round = undefined;
      this.rounds++;
      this.tweens.add({ targets: c, scale: 1.2, duration: 180, yoyo: true });
      this.fx.explode(20, c.x, c.y);
      const wait = this.win(1, r.yes);
      this.later(3200 + wait, () => this.newRound(), () => this.newRound());
    } else {
      sfx.tryAgain();
      this.shake(c, x);
      this.say(r.options[i].shape ? `That's a ${nameOf(r.options[i])}. ${r.hint}` : r.hint);
    }
  }
}
