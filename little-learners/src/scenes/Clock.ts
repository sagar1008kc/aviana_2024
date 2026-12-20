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

/** Twenty past, five to, quarter past... the way the time is said in words. */
function inWords(t: Time) {
  if (t.m === 0) return `${words(t.h)} o'clock`;
  if (t.m === 15) return `quarter past ${words(t.h)}`;
  if (t.m === 30) return `half past ${words(t.h)}`;
  if (t.m === 45) return `quarter to ${words(next(t.h))}`;
  const mins = (n: number) => `${words(n)}${n % 5 === 0 ? "" : n === 1 ? " minute" : " minutes"}`;
  return t.m < 30 ? `${mins(t.m)} past ${words(t.h)}` : `${mins(60 - t.m)} to ${words(next(t.h))}`;
}

/** A length of time, for "how long?" answers. */
function span(mins: number) {
  const h = Math.floor(mins / 60), m = mins % 60;
  if (!h) return `${m} min`;
  return m ? `${h} h ${m} min` : `${h} hour${h > 1 ? "s" : ""}`;
}
function spanSaid(mins: number) {
  const h = Math.floor(mins / 60), m = mins % 60;
  const hs = h ? `${h === 1 ? "1 hour" : `${h} hours`}` : "";
  return [hs, m ? `${m} minutes` : ""].filter(Boolean).join(" and ");
}

function addMinutes(t: Time, mins: number): Time {
  const total = ((t.h % 12) * 60 + t.m + mins + 720 * 4) % 720;
  const h = Math.floor(total / 60);
  return { h: h === 0 ? 12 : h, m: total % 60 };
}

type Kind = "read" | "show" | "later" | "words" | "before" | "elapsed" | "show24";

interface Round {
  kind: Kind;
  clock: Time; // the time on the big clock (read / later)
  answer: Time;
  options: Time[];
  /** "How long?" rounds: the end clock and answers as minutes. */
  end?: Time;
  mins?: number;
  minOpts?: number[];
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
    if (L === 0) return [0, 15, 30, 45];
    if (L === 4 || L === 9) return Array.from({ length: 60 }, (_, i) => i);
    return Array.from({ length: 12 }, (_, i) => i * 5);
  }

  private kinds(): Kind[] {
    const L = this.level;
    if (!this.big) return L >= 3 ? ["read", "show"] : ["read"];
    // Big: one new idea per level, mixed with what came before (see paths.ts).
    const byLevel: Kind[][] = [
      ["read", "show"], // quarters
      ["read", "show"], // five minutes
      ["later", "read", "later", "show"],
      ["words", "read", "words", "later"],
      ["read", "show", "words"], // every minute
      ["before", "later", "read"],
      ["elapsed", "later", "elapsed", "before"],
      ["show24", "elapsed", "show24", "read"],
      ["later", "before", "elapsed"], // longer spans
      ["read", "show", "words", "later", "before", "elapsed", "show24"],
    ];
    return byLevel[Math.min(L, byLevel.length - 1)];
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
    } else if (kind === "words") {
      text = `Which clock shows ${inWords(clock)}?`;
      speech = `Which clock shows ${inWords(clock)}?`;
      hint = "Past means after the hour. To means before the next hour. Each number is five minutes.";
    } else if (kind === "show24") {
      text = `Find the clock that shows ${clock.h + 12 === 24 ? 12 : clock.h + 12}:${String(clock.m).padStart(2, "0")}`;
      speech = `Which clock shows ${clock.h === 12 ? "twelve" : words(clock.h + 12)} ${clock.m === 0 ? "hundred" : clock.m < 10 ? "oh " + words(clock.m) : words(clock.m)}? That's in the afternoon.`;
      hint = "On a 24-hour clock, take away 12 to find the afternoon time. 15:00 is 3 o'clock.";
    } else if (kind === "elapsed") {
      const L = this.level;
      const mins = Phaser.Utils.Array.GetRandom(L >= 8 ? [25, 35, 50, 70, 85, 95, 110, 135, 150] : [15, 20, 30, 40, 45, 60, 90, 75]);
      const end = addMinutes(clock, mins);
      const opts = new Set([mins]);
      for (const d of Phaser.Utils.Array.Shuffle([5, -5, 10, -10, 60, -60, 15, 30])) if (opts.size < nOpts && mins + d > 0) opts.add(mins + d);
      const minOpts = Phaser.Utils.Array.Shuffle([...opts]);
      text = `How long from ${digital(clock)} to ${digital(end)}?`;
      speech = `The first clock is the start. The second clock is the end. How long is it from ${spoken(clock)} to ${spoken(end)}?`;
      hint = "Count on from the start: first to the next hour, then the minutes.";
      this.round = { kind, clock, answer: end, options: [], end, mins, minOpts, text, speech, hint, yes: `Yes! ${spanSaid(mins)}!` };
      this.prompt(text, speech);
      this.redraw();
      return;
    } else {
      const L = this.level;
      const back = kind === "before";
      const pool = L >= 8 ? [25, 40, 45, 75, 90, 105, 120, 150] : L >= 5 ? [15, 20, 30, 45, 60, 90] : [15, 30, 60, 120];
      const add = Phaser.Utils.Array.GetRandom(pool);
      answer = addMinutes(clock, back ? -add : add);
      const sp = spanSaid(add);
      text = back ? `It is ${digital(clock)}. What time was it ${sp} ago?` : `It is ${digital(clock)}. What time in ${sp}?`;
      speech = back ? `It is ${spoken(clock)} now. What time was it ${sp} ago?` : `It is ${spoken(clock)} now. What time will it be in ${sp}?`;
      hint = back ? `Start at ${digital(clock)} and count back ${sp}.` : `Start at ${digital(clock)} and count on ${sp}.`;
    }
    const options = Phaser.Utils.Array.Shuffle([answer, ...this.wrongTimes(answer, nOpts - 1)]);
    this.round = { kind, clock, answer, options, text, speech, hint, yes: kind === "words" ? `Yes! That's ${inWords(answer)}!` : `Yes! It's ${spoken(answer)}!` };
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
    if (r.kind === "elapsed" && r.end && r.minOpts) {
      // Two clocks, start and end, then the "how long?" answers.
      // Answers are wide pills ("1 h 15 min"), so they usually take two rows.
      const ansSize = Math.min(70 * u, a.h * 0.12);
      const pillW = ansSize * 0.42 * 0.62 * 10 + 34 * u + 20 * u;
      const perRow = Math.max(1, Math.floor(Math.min(a.w, 640 * u) / pillW));
      const ansRows = Math.ceil(r.minOpts.length / perRow);
      const ansH = ansRows * ansSize + (ansRows - 1) * 16 * u;
      const rad = Math.max(50 * u, Math.min((a.h - ansH - 90 * u) / 2, a.w / 4 - 24 * u, 160 * u));
      const used = rad * 2 + 40 * u + 30 * u + ansH;
      const cy = a.y + Math.max(0, (a.h - used) / 2) + rad;
      [[r.clock, "Start"], [r.end, "End"]].forEach(([t, name], i) => {
        const x = cx + (i ? 1 : -1) * (rad + 30 * u);
        const c = this.add.container(x, cy);
        this.face(c, t as Time, rad, rad > 70 * u);
        c.add(label(this, 0, rad + 22 * u, name as string, 24 * u, i ? "#c62828" : "#2e7d32", { stroke: "#ffffff", strokeThickness: 6 * u }).setOrigin(0.5));
        this.stage.add(c);
      });
      this.stage.add(label(this, cx, cy, "→", 46 * u, "#37474f").setOrigin(0.5));
      const ay = cy + rad + 40 * u + 30 * u + ansSize / 2;
      this.choices(r.minOpts.map(span), cx, ay, ansSize, Math.min(a.w, 640 * u), (i, b, x) => this.pickMins(i, b, x));
      return;
    }
    if (r.kind === "show" || r.kind === "words" || r.kind === "show24") {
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

  private pickMins(i: number, c: Phaser.GameObjects.Container, x: number) {
    const r = this.round;
    if (!r || !r.minOpts || r.mins === undefined) return;
    if (r.minOpts[i] === r.mins) {
      this.round = undefined;
      this.rounds++;
      this.tweens.add({ targets: c, scale: 1.15, duration: 180, yoyo: true });
      this.fx.explode(20, c.x, c.y);
      const wait = this.win(1, r.yes);
      this.later(3400 + wait, () => this.newRound(), () => this.newRound());
    } else {
      sfx.tryAgain();
      this.shake(c, x);
      this.say(`Not ${spanSaid(r.minOpts[i])}. ${r.hint}`);
    }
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
