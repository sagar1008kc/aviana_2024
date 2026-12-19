import Phaser from "phaser";
import { vibrate } from "../config";
import { sfx } from "../audio";
import { label, picture } from "../kit";
import { NUM } from "../learn";
import { OPPOSITE_PAIRS } from "../words";
import { MiniGame } from "./MiniGame";

/** Pictures for "find the same picture" boards: our drawings first, then emoji friends. */
const PICTURES = [
  "goat", "chicken", "cow", "sheep", "duck", "bunny", "frog", "butterfly", "sunflower", "apple", "star", "flower",
  "cat", "dog", "pig", "fox", "bee", "owl", "fish", "bear", "lion", "panda", "koala", "turtle", "whale", "car", "train", "rocket", "balloon", "cake",
];
const WORD_PICS = ["cat", "dog", "pig", "sun", "cow", "bee", "bus", "hat", "fish", "cake", "frog", "duck", "star", "moon", "tree", "ball", "book", "bear", "car", "kite", "lion", "egg"];

type Mode = "same" | "case" | "count" | "word" | "add" | "times" | "opposite" | "divide";
const MODE_SAY: Record<Mode, [string, string]> = {
  same: ["Find the matching pairs", "Flip two cards. Can you find the pictures that match?"],
  case: ["Match big and small letters", "Match each big letter with its small letter. Big A goes with small a!"],
  count: ["Match the number to the dots", "Match each number with the card that has that many dots."],
  word: ["Match the word to its picture", "Match each word with its picture. Read the word, then find it!"],
  add: ["Match the sum to its answer", "Match each sum with its answer. Three plus four goes with seven!"],
  times: ["Match times tables to answers", "Times table memory! Match each multiplication with its answer."],
  opposite: ["Match the opposites", "Match the opposites. Hot goes with cold!"],
  divide: ["Match the sharing sums", "Match each division with its answer."],
};

interface Face {
  pic?: string; // a word whose picture to show
  text?: string; // or text
  say: string;
}

interface Card {
  pair: string;
  face: Face;
  open: boolean;
  matched: boolean;
}

/** Flip cards to find matching pairs: pictures, letters, numbers, words, sums and opposites. */
export class Memory extends MiniGame {
  readonly title = "Memory Match";
  private cards: Card[] = [];
  private first: number | null = null;
  private lock = false;
  private rounds = 0;
  private moves = 0;
  private views: Phaser.GameObjects.Container[] = [];

  constructor() {
    super("Memory");
  }

  protected firstRound() {
    this.rounds = 0;
    this.newBoard();
  }

  private modes(): Mode[] {
    const L = this.level;
    if (!this.big) {
      const m: Mode[] = ["same"];
      if (L >= 2) m.push("case");
      if (L >= 3) m.push("count");
      if (L >= 4) m.push("word");
      return m;
    }
    if (L === 0) return ["same", "word"];
    const m: Mode[] = ["word", "add"];
    if (L >= 2) m.push("opposite");
    if (L >= 3) m.push("times");
    if (L >= 5) m.push("divide");
    return m;
  }

  private pairs() {
    const L = this.level;
    return this.big ? Math.min(10, 6 + Math.floor(L / 2)) : Math.min(6, 3 + Math.floor((L + 1) / 2));
  }

  private makePairs(mode: Mode, n: number): [Face, Face][] {
    const shuffle = <T,>(a: T[]) => Phaser.Utils.Array.Shuffle(a.slice());
    const uniq = <T,>(make: () => [string, T], count: number) => {
      const seen = new Map<string, T>();
      for (let g = 0; seen.size < count && g < 500; g++) {
        const [k, v] = make();
        if (!seen.has(k)) seen.set(k, v);
      }
      return [...seen.values()];
    };
    switch (mode) {
      case "same":
        return shuffle(PICTURES).slice(0, n).map((w) => {
          const f = { pic: w, say: w };
          return [f, f];
        });
      case "word":
        return shuffle(WORD_PICS).slice(0, n).map((w) => [{ text: w, say: w }, { pic: w, say: w }]);
      case "case":
        return shuffle("ABDEFGHMNQRT".split("")).slice(0, n).map((l) => [{ text: l, say: `big ${l === "A" ? "Ay" : l}` }, { text: l.toLowerCase(), say: `small ${l === "A" ? "Ay" : l}` }]);
      case "count":
        return shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]).slice(0, n).map((k) => [{ text: String(k), say: NUM[k] }, { text: "●".repeat(k).replace(/(.{5})/g, "$1\n").trim(), say: `${NUM[k]} dots` }]);
      case "opposite":
        return shuffle(OPPOSITE_PAIRS).slice(0, n).map(([a, b]) => [{ text: a, say: a }, { text: b, say: b }]);
      case "add": {
        const max = this.level >= 4 ? 50 : 20;
        return uniq(() => {
          const a = Phaser.Math.Between(1, max / 2), b = Phaser.Math.Between(1, max / 2);
          return [String(a + b), [{ text: `${a} + ${b}`, say: `${a} plus ${b}` }, { text: String(a + b), say: String(a + b) }] as [Face, Face]];
        }, n);
      }
      case "times":
        return uniq(() => {
          const a = Phaser.Math.Between(2, this.level >= 5 ? 12 : 10), b = Phaser.Math.Between(2, this.level >= 5 ? 12 : 6);
          return [String(a * b), [{ text: `${a} × ${b}`, say: `${a} times ${b}` }, { text: String(a * b), say: String(a * b) }] as [Face, Face]];
        }, n);
      case "divide":
        return uniq(() => {
          const b = Phaser.Math.Between(2, 10), q = Phaser.Math.Between(2, 10);
          return [String(q), [{ text: `${b * q} ÷ ${b}`, say: `${b * q} divided by ${b}` }, { text: String(q), say: String(q) }] as [Face, Face]];
        }, n);
    }
  }

  private newBoard() {
    const modes = this.modes();
    const mode = modes[this.rounds % modes.length];
    const pairs = this.makePairs(mode, this.pairs());
    this.cards = Phaser.Utils.Array.Shuffle(
      pairs.flatMap(([a, b], i) => [a, b].map((face) => ({ pair: String(i), face, open: false, matched: false }))),
    );
    this.first = null;
    this.lock = false;
    this.moves = 0;
    const [text, speech] = MODE_SAY[mode];
    this.prompt(text, speech);
    this.redraw();
  }

  protected draw() {
    this.views = [];
    const n = this.cards.length;
    if (!n) return;
    const a = this.area, u = this.u;
    // Choose the grid shape that gives the biggest cards.
    let best = { cols: 1, rows: n, size: 0 };
    for (let cols = 2; cols <= n; cols++) {
      const rows = Math.ceil(n / cols);
      const gap = 12 * u;
      const cw = (a.w - gap * (cols - 1)) / cols;
      const chh = (a.h - gap * (rows - 1)) / rows;
      // A full last row looks tidier, so it wins unless the cards would be much smaller.
      const size = Math.min(cw, chh / 1.15, 190 * u) * (n % cols === 0 ? 1 : 0.9);
      if (size > best.size) best = { cols, rows, size };
    }
    const { cols, rows } = best;
    const size = Math.min((a.w - 12 * u * (cols - 1)) / cols, (a.h - 12 * u * (rows - 1)) / rows / 1.15, 190 * u);
    const cw = size, ch = size * 1.15, gap = 12 * u;
    const gw = cols * cw + (cols - 1) * gap, gh = rows * ch + (rows - 1) * gap;
    const x0 = a.x + (a.w - gw) / 2 + cw / 2, y0 = a.y + (a.h - gh) / 2 + ch / 2;
    this.cards.forEach((card, i) => {
      const r = Math.floor(i / cols), c = i % cols;
      const v = this.add.container(x0 + c * (cw + gap), y0 + r * (ch + gap));
      this.paint(v, card, cw, ch);
      v.setSize(cw, ch).setInteractive({ useHandCursor: true });
      v.on("pointerdown", () => this.flip(i));
      this.stage.add(v);
      this.views[i] = v;
    });
  }

  private paint(v: Phaser.GameObjects.Container, card: Card, w: number, h: number) {
    v.removeAll(true);
    const u = this.u;
    const g = this.add.graphics();
    const up = card.open || card.matched;
    g.fillStyle(0x000000, 0.14).fillRoundedRect(-w / 2, -h / 2 + 5 * u, w, h, 18 * u);
    if (up) {
      g.fillStyle(card.matched ? 0xf1f8e9 : 0xffffff, 1).fillRoundedRect(-w / 2, -h / 2, w, h, 18 * u);
      g.lineStyle(5 * u, card.matched ? 0x66bb6a : 0xffca28, 1).strokeRoundedRect(-w / 2, -h / 2, w, h, 18 * u);
      v.add(g);
      const f = card.face;
      if (f.pic) v.add(picture(this, f.pic, 0, 0, w * 0.78, h * 0.78));
      else {
        const t = f.text ?? "";
        const lines = t.split("\n");
        const longest = Math.max(...lines.map((l) => l.length));
        const dots = t.includes("●");
        const fs = Math.min(h * (dots ? 0.8 / Math.max(2, lines.length + 0.6) : 0.5), (w * (dots ? 1.3 : 1.55)) / Math.max(1.6, longest));
        v.add(label(this, 0, 0, t, fs, dots ? "#e65100" : "#37474f", { align: "center", lineSpacing: dots ? -fs * 0.25 : 0 }).setOrigin(0.5));
      }
    } else {
      g.fillStyle(0x22b573, 1).fillRoundedRect(-w / 2, -h / 2, w, h, 18 * u);
      g.lineStyle(5 * u, 0xffffff, 0.9).strokeRoundedRect(-w / 2 + 6 * u, -h / 2 + 6 * u, w - 12 * u, h - 12 * u, 13 * u);
      v.add(g);
      const s = this.add.image(0, 0, "star");
      s.setScale((w * 0.42) / s.width).setAlpha(0.9);
      v.add(s);
    }
  }

  private flip(i: number) {
    const card = this.cards[i];
    if (this.lock || card.open || card.matched) return;
    card.open = true;
    sfx.pop();
    vibrate(10);
    this.turn(i);
    this.say(card.face.say);
    if (this.first === null) {
      this.first = i;
      return;
    }
    const j = this.first;
    this.first = null;
    const other = this.cards[j];
    this.moves++;
    if (other.pair === card.pair) {
      card.matched = other.matched = true;
      this.later(350, () => {
        for (const k of [i, j]) {
          this.paint(this.views[k], this.cards[k], this.views[k].width, this.views[k].height);
          this.fx.explode(14, this.views[k].x, this.views[k].y);
        }
      });
      sfx.chime();
      if (this.cards.every((c) => c.matched)) {
        this.rounds++;
        const pairs = this.cards.length / 2;
        const sharp = this.moves <= pairs + 2;
        const wait = this.win(sharp ? 3 : 2, `You found all the pairs in ${this.moves} turns! ${sharp ? "Super sharp memory! Bonus star!" : "Amazing memory!"}`);
        this.later(3600 + wait, () => this.newBoard(), () => this.newBoard());
      } else {
        const f = card.face, g = other.face;
        this.later(500, () => this.say(f.say === g.say ? `Match! ${f.say}!` : `Match! ${g.say} and ${f.say}!`));
      }
    } else {
      this.lock = true;
      const close = () => {
        card.open = other.open = false;
        this.lock = false;
      };
      this.later(1100, () => {
        close();
        this.turn(i);
        this.turn(j);
      }, () => {
        close();
        this.redraw();
      });
    }
  }

  /** Flip animation: squash to nothing, repaint, open back up. */
  private turn(i: number) {
    const v = this.views[i];
    if (!v) return;
    this.tweens.add({
      targets: v, scaleX: 0, duration: 110, ease: "Sine.in",
      onComplete: () => {
        this.paint(v, this.cards[i], v.width, v.height);
        this.tweens.add({ targets: v, scaleX: 1, duration: 110, ease: "Sine.out" });
      },
    });
  }
}
