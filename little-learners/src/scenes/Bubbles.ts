import Phaser from "phaser";
import { FONT, vibrate } from "../config";
import { sfx } from "../audio";
import { MiniGame } from "./MiniGame";

const WORDS: Record<string, string> = {
  A: "apple", B: "ball", C: "cat", D: "dog", E: "egg", F: "fish", G: "goat", H: "hat", I: "igloo", J: "jam", K: "kite", L: "lion", M: "moon",
  N: "nest", O: "octopus", P: "pear", Q: "queen", R: "rainbow", S: "sun", T: "tree", U: "umbrella", V: "van", W: "whale", X: "fox", Y: "yo-yo", Z: "zebra",
};
const LETTERS = Object.keys(WORDS);
const SIGHT = ["the", "and", "see", "can", "run", "big", "red", "you", "go", "play", "jump", "look", "said", "here", "we", "like", "my", "up"];
/** How the voice should say a letter name (a lone "A" is often read as "uh"). */
const sayLetter = (l: string) => (l.toUpperCase() === "A" ? "Ay" : l.toUpperCase());

/** Bubbles float up with letters or words. Pop the one the voice asks for. */
export class Bubbles extends MiniGame {
  readonly title = "Bubble Letters";
  private target = "";
  private found = 0;
  private need = 3;
  private rounds = 0;
  private mode: "upper" | "lower" | "word" = "upper";
  private spawner?: Phaser.Time.TimerEvent;
  private alive: Phaser.GameObjects.Container[] = [];

  constructor() {
    super("Bubbles");
  }

  protected firstRound() {
    this.rounds = 0;
    this.newRound();
  }

  private newRound() {
    this.found = 0;
    this.mode = !this.big ? "upper" : this.rounds % 2 === 1 ? "word" : "lower";
    const pool = this.pool();
    let t = Phaser.Utils.Array.GetRandom(pool);
    while (t === this.target) t = Phaser.Utils.Array.GetRandom(pool);
    this.target = t;
    this.need = this.big ? 4 : 3;
    const shown = this.show(t);
    if (this.mode === "word") this.prompt(`Pop the word "${t}"`, `Pop every bubble with the word, ${t}.`);
    else this.prompt(`Pop the letter ${shown}`, `Pop the bubbles with the letter ${sayLetter(t)}. ${sayLetter(t)} is for ${WORDS[t]}!`);
    this.redraw();
  }

  /** Lowercase l and capital I look alike, so leave them out of the lowercase rounds. */
  private pool() {
    return this.mode === "word" ? SIGHT : this.mode === "lower" ? LETTERS.filter((l) => l !== "L" && l !== "I") : LETTERS;
  }

  private show(t: string) {
    return this.mode === "lower" ? t.toLowerCase() : t;
  }

  protected draw() {
    this.spawner?.remove();
    this.alive = [];
    if (!this.target) return;
    // Progress shells along the bottom of the play area.
    const u = this.u;
    for (let i = 0; i < this.need; i++) {
      const x = this.W / 2 + (i - (this.need - 1) / 2) * 46 * u;
      const d = this.add.circle(x, this.area.y + this.area.h - 18 * u, 14 * u, i < this.found ? 0x4fc3f7 : 0xffffff, 0.95).setStrokeStyle(3 * u, 0x0288d1);
      this.stage.add(d);
    }
    for (let i = 0; i < 4; i++) this.spawn(true);
    this.spawner = this.time.addEvent({ delay: this.big ? 750 : 950, loop: true, callback: () => this.spawn() });
  }

  private spawn(early = false) {
    this.alive = this.alive.filter((b) => b.active);
    if (this.alive.length >= (this.big ? 9 : 7)) return;
    const u = this.u, a = this.area;
    const size = Phaser.Math.Clamp(Math.min(a.w / 4.2, a.h / 3.2), 84 * u, (this.big ? 130 : 150) * u);
    const isTarget = Math.random() < 0.42;
    const pool = this.pool();
    let v = this.target;
    if (!isTarget) while (v === this.target) v = Phaser.Utils.Array.GetRandom(pool);
    const x = Phaser.Math.Between(a.x + size / 2, a.x + a.w - size / 2);
    const startY = early ? Phaser.Math.Between(a.y + a.h * 0.4, a.y + a.h) : a.y + a.h + size / 2;
    const c = this.add.container(x, startY);
    const img = this.add.image(0, 0, "bubble");
    img.setScale(size / img.width);
    const shown = this.show(v);
    const fs = this.mode === "word" ? size * (shown.length > 3 ? 0.28 : 0.34) : size * 0.5;
    const tints = ["#d81b60", "#1e88e5", "#43a047", "#8e24aa", "#ef6c00", "#00897b"];
    const t = this.add.text(0, 0, shown, { fontFamily: FONT, fontSize: `${Math.round(fs)}px`, color: Phaser.Utils.Array.GetRandom(tints), fontStyle: "700", stroke: "#ffffff", strokeThickness: 6 * u }).setOrigin(0.5);
    c.add([img, t]).setSize(size, size).setData("v", v);
    c.setInteractive(new Phaser.Geom.Circle(size / 2, size / 2, size / 2), Phaser.Geom.Circle.Contains);
    this.stage.add(c);
    this.alive.push(c);
    const rise = this.tweens.add({
      targets: c, y: a.y - size, duration: Phaser.Math.Between(7000, 10000) * (this.big ? 0.8 : 1) * ((startY - a.y + size) / (a.h + size * 1.5)),
      onComplete: () => c.destroy(),
    });
    this.tweens.add({ targets: c, x: x + Phaser.Math.Between(-30, 30) * u, duration: Phaser.Math.Between(1200, 2000), yoyo: true, repeat: -1, ease: "Sine.inOut" });
    c.on("pointerdown", () => this.tap(c, rise));
  }

  private tap(c: Phaser.GameObjects.Container, rise: Phaser.Tweens.Tween) {
    const v = c.getData("v") as string;
    if (v === this.target && this.found < this.need) {
      this.found++;
      sfx.pop();
      vibrate(15);
      this.fx.explode(16, c.x, c.y);
      rise.stop();
      this.tweens.killTweensOf(c);
      c.disableInteractive();
      this.tweens.add({ targets: c, scale: 1.4, alpha: 0, duration: 180, onComplete: () => c.destroy() });
      const shells = this.stage.list.filter((o) => o instanceof Phaser.GameObjects.Arc) as Phaser.GameObjects.Arc[];
      shells[this.found - 1]?.setFillStyle(0x4fc3f7);
      if (this.found >= this.need) {
        this.rounds++;
        const word = this.mode === "word" ? `${this.target}!` : `${sayLetter(this.target)}! ${sayLetter(this.target)} is for ${WORDS[this.target]}.`;
        this.win(1, `You found them all! ${word}`);
        this.spawner?.remove();
        this.later(3000, () => this.newRound(), () => this.newRound());
      } else {
        this.say(this.mode === "word" ? this.target : `${sayLetter(this.target)}!`);
      }
    } else if (v !== this.target) {
      sfx.tryAgain();
      this.tweens.add({ targets: c, angle: { from: -12, to: 12 }, duration: 70, yoyo: true, repeat: 2, onComplete: () => c.setAngle(0) });
      const shown = this.mode === "word" ? v : sayLetter(v);
      const want = this.mode === "word" ? this.target : sayLetter(this.target);
      this.say(`That's ${shown}. Find ${want}!`);
    }
  }
}
