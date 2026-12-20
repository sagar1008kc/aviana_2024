// Shared pieces for the feelings and good-choices activities: emoji, a list of answer pills and a breathing coach.

import Phaser from "phaser";
import { vibrate } from "./config";
import { sfx, speak } from "./audio";
import { label, panel } from "./kit";
import { EMOJI_FONT } from "./words";

export function emoji(scene: Phaser.Scene, x: number, y: number, e: string, size: number) {
  return scene.add.text(x, y, e, { fontFamily: EMOJI_FONT, fontSize: `${Math.round(size)}px`, padding: { top: size * 0.12, bottom: size * 0.12 } }).setOrigin(0.5);
}

/**
 * A stack of wide answer pills, one per line, centred on x and starting at y.
 * Returns the containers and the height used.
 */
export function optionList(
  scene: Phaser.Scene, u: number, x: number, y: number, w: number, options: string[],
  onPick: (i: number, c: Phaser.GameObjects.Container) => void, size = 24,
) {
  const fills = [0xe3f2fd, 0xfff3e0, 0xf3e5f5, 0xe8f5e9];
  const edges = [0x64b5f6, 0xffb74d, 0xba68c8, 0x81c784];
  const gap = 12 * u;
  let yy = y;
  const items: Phaser.GameObjects.Container[] = [];
  options.forEach((t, i) => {
    const fs = size * u;
    const txt = label(scene, 0, 0, t, fs, "#263238", { wordWrap: { width: w - 40 * u }, align: "center" }).setOrigin(0.5);
    while (txt.height > fs * 2.6 && txt.style.fontSize && parseFloat(String(txt.style.fontSize)) > 13 * u) {
      txt.setFontSize(Math.round(parseFloat(String(txt.style.fontSize)) * 0.9));
    }
    const h = Math.max(58 * u, txt.height + 24 * u);
    const c = scene.add.container(x, yy + h / 2);
    c.add([panel(scene, w, h, fills[i % fills.length], edges[i % edges.length], u, 22), txt]);
    c.setSize(w, h).setInteractive({ useHandCursor: true });
    c.on("pointerdown", () => {
      vibrate(10);
      onPick(i, c);
    });
    items.push(c);
    yy += h + gap;
  });
  return { items, height: yy - y - gap };
}

/** Wiggle a wrong answer. */
export function wobble(scene: Phaser.Scene, c: Phaser.GameObjects.Container, u: number) {
  const x = c.x;
  scene.tweens.add({ targets: c, x: x + 10 * u, duration: 60, yoyo: true, repeat: 3, onComplete: () => c.setX(x) });
}

/**
 * Press-and-hold breathing: hold the balloon while breathing in (it grows), let go to breathe out slowly (it shrinks).
 * Three good breaths and it calls onDone. Draw it into any container.
 */
export class BreathCoach {
  readonly c: Phaser.GameObjects.Container;
  private balloon: Phaser.GameObjects.Container;
  private word: Phaser.GameObjects.Text;
  private dots: Phaser.GameObjects.Arc[] = [];
  private breaths = 0;
  private holding = false;
  private outBusy = false;
  private holdStart = 0;
  private grow?: Phaser.Tweens.Tween;
  private finished = false;
  private onUp: () => void;
  private readonly HOLD_MS = 2500;

  constructor(
    private scene: Phaser.Scene, x: number, y: number, size: number, u: number,
    private onDone: () => void, private need = 3, private tint = 0x81d4fa,
  ) {
    this.c = scene.add.container(x, y);
    const glow = scene.add.circle(0, 0, size * 0.62, 0xffffff, 0.45);
    this.balloon = scene.add.container(0, 0);
    const g = scene.add.graphics();
    g.fillStyle(this.tint, 1).fillCircle(0, 0, size / 2);
    g.fillStyle(0xffffff, 0.45).fillEllipse(-size * 0.16, -size * 0.18, size * 0.22, size * 0.14);
    g.lineStyle(4 * u, 0xffffff, 1).strokeCircle(0, 0, size / 2 - 2 * u);
    const face = emoji(scene, 0, 0, "😌", size * 0.42);
    this.balloon.add([g, face]).setScale(0.55);
    this.word = label(scene, 0, size * 0.62 + 18 * u, "Hold to breathe in", 26 * u, "#1565c0").setOrigin(0.5);
    for (let i = 0; i < need; i++) {
      const d = scene.add.circle((i - (need - 1) / 2) * 30 * u, size * 0.62 + 56 * u, 10 * u, 0xe0e0e0).setStrokeStyle(3 * u, 0xffffff);
      this.dots.push(d);
    }
    this.c.add([glow, this.balloon, this.word, ...this.dots]);
    const hit = scene.add.zone(0, 0, size * 1.2, size * 1.2).setInteractive({ useHandCursor: true });
    this.c.add(hit);
    hit.on("pointerdown", () => this.down());
    this.onUp = () => this.up();
    scene.input.on("pointerup", this.onUp);
    scene.input.on("gameout", this.onUp);
    this.c.once("destroy", () => {
      scene.input.off("pointerup", this.onUp);
      scene.input.off("gameout", this.onUp);
      this.grow?.stop();
    });
    scene.tweens.add({ targets: glow, scale: 1.08, duration: 900, yoyo: true, repeat: -1, ease: "Sine.inOut" });
  }

  private down() {
    if (this.finished || this.outBusy || this.holding) return;
    this.holding = true;
    this.holdStart = this.scene.time.now;
    this.word.setText("Breathe in... 1, 2, 3").setColor("#1565c0");
    speak("Breathe in slowly... one, two, three.");
    sfx.grow();
    this.grow?.stop();
    this.grow = this.scene.tweens.add({ targets: this.balloon, scale: 1, duration: this.HOLD_MS, ease: "Sine.out" });
  }

  private up() {
    if (!this.holding || this.finished) return;
    this.holding = false;
    this.grow?.stop();
    const held = this.scene.time.now - this.holdStart;
    if (held < this.HOLD_MS * 0.7) {
      this.word.setText("Slower! Hold while you breathe in").setColor("#e65100");
      speak("Slower, like smelling a flower. Hold the balloon the whole time you breathe in.");
      this.scene.tweens.add({ targets: this.balloon, scale: 0.55, duration: 400 });
      return;
    }
    this.outBusy = true;
    this.word.setText("Now breathe out... slowly").setColor("#2e7d32");
    speak("Now breathe out slowly, like blowing out a candle.");
    this.scene.tweens.add({
      targets: this.balloon, scale: 0.55, duration: 3000, ease: "Sine.inOut",
      onComplete: () => {
        this.outBusy = false;
        this.dots[this.breaths]?.setFillStyle(0x66bb6a);
        this.breaths++;
        sfx.chime();
        vibrate(20);
        if (this.breaths >= this.need) {
          this.finished = true;
          this.word.setText("Calm and ready!").setColor("#2e7d32");
          this.onDone();
        } else {
          this.word.setText("Hold to breathe in").setColor("#1565c0");
        }
      },
    });
  }
}
