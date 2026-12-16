import Phaser from "phaser";
import { DPR, save, vibrate } from "../config";
import { sfx, speak } from "../audio";
import { addStars, backdrop, confetti, goHome, label, roundButton, sparkles, starPill, unit } from "../kit";

export interface Area {
  x: number;
  y: number;
  w: number;
  h: number;
}

/**
 * Shared frame for the learning games: meadow backdrop, home button, star counter and a spoken
 * instruction card. A game keeps its round in plain fields and draws it in `draw()`, so it can be
 * redrawn at any time (for example when a phone is turned sideways).
 */
export abstract class MiniGame extends Phaser.Scene {
  protected u = 1;
  protected W = 0;
  protected H = 0;
  protected area: Area = { x: 0, y: 0, w: 0, h: 0 };
  protected grassTop = 0;
  protected fx!: Phaser.GameObjects.Particles.ParticleEmitter;
  protected stage!: Phaser.GameObjects.Container;
  /** Changes every time the screen is rebuilt, so old timers can tell their objects are gone. */
  protected gen = 0;
  private promptStr = "";
  private speech = "";
  private promptText?: Phaser.GameObjects.Text;
  private pill?: ReturnType<typeof starPill>;
  private conf?: Phaser.GameObjects.Particles.ParticleEmitter;

  abstract readonly title: string;
  /** Start the first round (called once, after the first draw). */
  protected abstract firstRound(): void;
  /** Draw the current round into `this.stage`, inside `this.area`. */
  protected abstract draw(): void;

  get big() {
    return save.age === "big";
  }

  create() {
    this.promptStr = "";
    this.speech = "";
    this.rebuild();
    const onResize = () => this.rebuild();
    this.scale.on("resize", onResize);
    this.input.keyboard?.on("keydown-ESC", () => goHome(this));
    this.events.once("shutdown", () => {
      this.scale.off("resize", onResize);
      try {
        speechSynthesis.cancel();
      } catch {
        /* none */
      }
    });
    this.firstRound();
  }

  private rebuild() {
    this.gen++;
    this.tweens.killAll();
    this.children.removeAll(true);
    this.W = this.scale.width;
    this.H = this.scale.height;
    this.cameras.main.setSize(this.W, this.H);
    this.u = unit(this);
    this.grassTop = backdrop(this, this.u);
    this.header();
    this.fx = sparkles(this);
    this.conf = confetti(this);
    this.stage = this.add.container(0, 0).setDepth(20);
    this.draw();
  }

  /** Redraw only the game area. */
  protected redraw() {
    this.gen++;
    this.stage.each((o: Phaser.GameObjects.GameObject) => this.tweens.killTweensOf(o));
    this.stage.removeAll(true);
    this.draw();
  }

  private header() {
    const u = this.u, m = 14 * u, W = this.W;
    const home = roundButton(this, m + 30 * u, m + 30 * u, 60 * u, "g_home", () => goHome(this));
    home.c.setDepth(30);
    this.pill = starPill(this, 0, m, u);
    this.pill.c.setX(W - m - this.pill.w).setDepth(30);

    const wide = W > 820 * DPR;
    const ph = 78 * u;
    const left = wide ? m + 74 * u : m;
    const right = wide ? W - m - this.pill.w - 14 * u : W - m;
    const py = wide ? m + 30 * u : m + 60 * u + 14 * u + ph / 2;
    const pw = right - left;
    const card = this.add.container(left + pw / 2, py).setDepth(30);
    const g = this.add.graphics();
    g.fillStyle(0x000000, 0.12).fillRoundedRect(-pw / 2, -ph / 2 + 5 * u, pw, ph, 26 * u);
    g.fillStyle(0xfffdf5, 0.96).fillRoundedRect(-pw / 2, -ph / 2, pw, ph, 26 * u);
    g.lineStyle(4 * u, 0xffca28, 1).strokeRoundedRect(-pw / 2, -ph / 2, pw, ph, 26 * u);
    const sb = 54 * u;
    const speaker = roundButton(this, -pw / 2 + sb / 2 + 12 * u, 0, sb, "g_speaker", () => speak(this.speech), 0xfff3c4, 1);
    const tw = pw - sb - 40 * u;
    this.promptText = label(this, -pw / 2 + sb + 26 * u, 0, this.promptStr, Math.min(30 * u, tw / 12), "#37474f", { wordWrap: { width: tw } }).setOrigin(0, 0.5);
    card.add([g, speaker.c, this.promptText]);
    const top = py + ph / 2 + 14 * u;
    this.area = { x: m, y: top, w: W - 2 * m, h: this.grassTop + 30 * u - top };
  }

  /** Show and say the instruction for this round. */
  protected prompt(text: string, speech: string, sayIt = true) {
    this.promptStr = text;
    this.speech = speech;
    this.promptText?.setText(text);
    if (sayIt) speak(speech);
  }

  /** Celebrate the end of a round and add stars. */
  protected win(stars: number, say: string) {
    addStars(stars, this.scene.key);
    this.pill?.refresh();
    this.conf?.explode(70, this.W / 2, this.H * 0.3);
    sfx.success();
    vibrate(40);
    speak(say);
  }

  /** Run later, but only if the screen hasn't been rebuilt in between (otherwise run `stale`). */
  protected later(ms: number, fn: () => void, stale?: () => void) {
    const g = this.gen;
    this.time.delayedCall(ms, () => (g === this.gen ? fn() : stale?.()));
  }

  protected say(text: string) {
    speak(text);
  }
}
