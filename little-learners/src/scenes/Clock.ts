import Phaser from "phaser";
import { sfx } from "../audio";
import { label, panel } from "../kit";
import { MiniGame } from "./MiniGame";

const ONES = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen"];
const TENS = ["", "", "twenty", "thirty", "forty", "fifty"];
const words = (n: number) => (n < 20 ? ONES[n] : `${TENS[Math.floor(n / 10)]}${n % 10 ? "-" + ONES[n % 10] : ""}`);

interface Time {
  h: number; // 1–12
  m: number; // 0–59
}

const digital = (t: Time) => `${t.h}:${String(t.m).padStart(2, "0")}`;
const next = (h: number) => (h % 12) + 1;

/** How a grown-up would say the time. */
function spoken(t: Time) {
  if (t.m === 0) return `${words(t.h)} o'clock`;
  if (t.m === 30) return `half past ${words(t.h)}`;
  if (t.m === 15) return `quarter past ${words(t.h)}`;
  if (t.m === 45) return `quarter to ${words(next(t.h))}`;
  return `${words(t.h)} ${t.m < 10 ? "oh " + words(t.m) : words(t.m)}`;
}

function addMinutes(t: Time, mins: number): Time {
  const total = ((t.h % 12) * 60 + t.m + mins + 720 * 4) % 720;
  const h = Math.floor(total / 60);
  return { h: h === 0 ? 12 : h, m: total % 60 };
}

type Kind = "read" | "show" | "later";

interface Round {
  kind: Kind;
  clock: Time; // the time on the big clock (read / later)
  answer: Time;
  options: Time[];
  text: string;
  speech: string;
  yes: string;
  hint: string;
}

/** Tell the time on a friendly clock: o'clock, half past, quarters, five minutes, then "what time will it be?". */
export class Clock extends MiniGame {
  readonly title = "Tick Tock Time";
  private round?: Round;
  private rounds = 0;

  constructor() {
    super("Clock");
  }

  protected firstRound() {
    this.rounds = 0;
    this.newRound();
  }

  /** Minute steps the clock can show at this age and level. */
  private steps(): number[] {
    const L = this.level;
    if (!this.big) return L < 2 ? [0] : L < 4 ? [0, 30] : [0, 15, 30, 45];
    if (L === 0) return [0, 30];
    if (L === 1) return [0, 15, 30, 45];
    if (L < 6) return Array.from({ length: 12 }, (_, i) => i * 5);
    return Array.from({ length: 60 }, (_, i) => i);
  }

  private kinds(): Kind[] {
    const L = this.level;
    if (!this.big) return L >= 3 ? ["read", "show"] : ["read"];
    const k: Kind[] = ["read", "show"];
    if (L >= 3) k.push("later");
    return k;
  }

  private randomTime(): Time {
    return { h: Phaser.Math.Between(1, 12), m: Phaser.Utils.Array.GetRandom(this.steps()) };
  }

  private wrongTimes(answer: Time, n: number): Time[] {
    const seen = new Set([digital(answer)]);
    const out: Time[] = [];
    const tries: Time[] = [
      { h: answer.h, m: (answer.m + 30) % 60 }, // hands mixed up
      { h: next(answer.h), m: answer.m },
      ...(answer.m % 5 === 0 && answer.m > 0 ? [{ h: answer.m / 5, m: (answer.h % 12) * 5 }] : []), // hour and minute hands swapped
      addMinutes(answer, 5), addMinutes(answer, -5), addMinutes(answer, 60), addMinutes(answer, -60), addMinutes(answer, 15),
    ];
    for (const t of Phaser.Utils.Array.Shuffle(tries)) {
      if (!this.steps().includes(t.m) && this.steps().length < 12) continue;
      if (seen.has(digital(t))) continue;
      seen.add(digital(t));
      out.push(t);
    }
    while (out.length < n) {
      const t = this.randomTime();
      if (!seen.has(digital(t))) {
        seen.add(digital(t));
        out.push(t);
      }
    }
    return out.slice(0, n);
  }

  private newRound() {
    const kinds = this.kinds();
    const kind = kinds[this.rounds % kinds.length];
    const nOpts = this.big && this.level >= 2 ? 4 : 3;
    let clock = this.randomTime();
    if (this.round && digital(this.round.clock) === digital(clock)) clock = { h: next(clock.h), m: clock.m };
    let answer = clock;
    let text: string, speech: string, hint: string;
    if (kind === "read") {
      text = "What time is it?";
      speech = "Look at the clock. What time is it?";
      hint = clock.m === 0 ? "When the long hand points to 12, it's o'clock. Look at the short hand." : "The short hand shows the hour. The long hand shows the minutes.";
    } else if (kind === "show") {
      text = `Find the clock that shows ${digital(clock)}`;
      speech = `Which clock shows ${spoken(clock)}?`;
      hint = "The short hand is for hours. The long hand is for minutes.";
    } else {
      const L = this.level;
      const add = Phaser.Utils.Array.GetRandom(L >= 6 ? [15, 20, 30, 45, 60, 90, 120, 25, 40] : [30, 60, 120, 15]);
      answer = addMinutes(clock, add);
      const span = add < 60 ? `${add} minutes` : add === 60 ? "1 hour" : add % 60 === 0 ? `${add / 60} hours` : `1 hour and ${add - 60} minutes`;
      text = `It is ${digital(clock)}. What time in ${span}?`;
      speech = `It is ${spoken(clock)} now. What time will it be in ${span}?`;
      hint = `Start at ${digital(clock)} and count on ${span}.`;
    }
    const options = Phaser.Utils.Array.Shuffle([answer, ...this.wrongTimes(answer, nOpts - 1)]);
    this.round = { kind, clock, answer, options, text, speech, hint, yes: `Yes! It's ${spoken(answer)}!` };
    this.prompt(text, speech);
    this.redraw();
  }

  /** A clock face with numbers and two hands, drawn into a container. */
  private face(c: Phaser.GameObjects.Container, t: Time, r: number, numbers = true) {
    const u = this.u;
    const g = this.add.graphics();
    g.fillStyle(0x000000, 0.14).fillCircle(0, r * 0.06, r);
    g.fillStyle(0xffffff, 1).fillCircle(0, 0, r);
    g.lineStyle(Math.max(3 * u, r * 0.07), 0x22b573, 1).strokeCircle(0, 0, r * 0.96);
    for (let i = 0; i < 60; i++) {
      const a = (i / 60) * Math.PI * 2;
      const big = i % 5 === 0;
      const r1 = r * (big ? 0.8 : 0.86), r2 = r * 0.9;
      g.lineStyle(big ? Math.max(2, r * 0.03) : Math.max(1, r * 0.012), 0x78909c, 1);
      g.lineBetween(Math.sin(a) * r1, -Math.cos(a) * r1, Math.sin(a) * r2, -Math.cos(a) * r2);
    }
    c.add(g);
    if (numbers) {
      for (let i = 1; i <= 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        c.add(label(this, Math.sin(a) * r * 0.64, -Math.cos(a) * r * 0.64, String(i), r * 0.2, "#37474f").setOrigin(0.5));
      }
    }
    const hands = this.add.graphics();
    const ha = (((t.h % 12) + t.m / 60) / 12) * Math.PI * 2;
    const ma = (t.m / 60) * Math.PI * 2;
    hands.lineStyle(Math.max(4, r * 0.085), 0x37474f, 1).lineBetween(0, 0, Math.sin(ha) * r * 0.45, -Math.cos(ha) * r * 0.45);
    hands.lineStyle(Math.max(3, r * 0.05), 0xe53935, 1).lineBetween(0, 0, Math.sin(ma) * r * 0.74, -Math.cos(ma) * r * 0.74);
    hands.fillStyle(0xffca28, 1).fillCircle(0, 0, r * 0.07);
    c.add(hands);
  }

  protected draw() {
    const r = this.round;
    if (!r) return;
    const a = this.area, u = this.u;
    const cx = a.x + a.w / 2;
    if (r.kind === "show") {
      // Pick the right clock from several small ones.
      const n = r.options.length;
      const land = a.w > a.h * 1.2;
      const cols = land || n <= 3 ? n : 2;
      const rows = Math.ceil(n / cols);
      const cell = Math.min((a.w - 20 * u) / cols, (a.h - 20 * u) / rows, 260 * u);
      const y0 = a.y + (a.h - rows * cell) / 2 + cell / 2;
      r.options.forEach((t, i) => {
        const row = Math.floor(i / cols), col = i % cols;
        const inRow = Math.min(cols, n - row * cols);
        const x = cx + (col - (inRow - 1) / 2) * cell;
        const c = this.add.container(x, y0 + row * cell);
        c.add(panel(this, cell * 0.92, cell * 0.92, 0xfffdf5, 0xffca28, u, 24));
        this.face(c, t, cell * 0.38, cell > 150 * u);
        c.setSize(cell * 0.92, cell * 0.92).setInteractive({ useHandCursor: true });
        c.on("pointerdown", () => this.pick(i, c, x));
        this.stage.add(c);
      });
      return;
    }
    const ansSize = Math.min(84 * u, a.h * 0.16);
    const ansRows = r.options.length > 3 && a.w < 640 * u ? 2 : 1;
    const ansH = ansRows * ansSize + (ansRows - 1) * 16 * u;
    const rad = Math.max(60 * u, Math.min((a.h - ansH - 50 * u) / 2, a.w / 2 - 20 * u, 200 * u));
    const used = rad * 2 + 30 * u + ansH;
    const cy = a.y + Math.max(0, (a.h - used) / 2) + rad;
    const c = this.add.container(cx, cy);
    this.face(c, r.clock, rad);
    this.stage.add(c);
    const ay = cy + rad + 30 * u + ansSize / 2;
    this.choices(r.options.map(digital), cx, ay, ansSize, Math.min(a.w, 640 * u), (i, b, x) => this.pick(i, b, x));
  }

  private pick(i: number, c: Phaser.GameObjects.Container, x: number) {
    const r = this.round;
    if (!r) return;
    if (digital(r.options[i]) === digital(r.answer)) {
      this.round = undefined;
      this.rounds++;
      this.tweens.add({ targets: c, scale: 1.15, duration: 180, yoyo: true });
      this.fx.explode(20, c.x, c.y);
      const wait = this.win(1, r.yes);
      this.later(3400 + wait, () => this.newRound(), () => this.newRound());
    } else {
      sfx.tryAgain();
      this.shake(c, x);
      this.say(`That one says ${spoken(r.options[i])}. ${r.hint}`);
    }
  }
}
