import Phaser from "phaser";
import { DPR, RES } from "../config";
import { THINGS } from "../learn";
import { sfx } from "../audio";

const DAY = [
  [0xb9, 0xd8, 0xea],
  [0xf1, 0xf6, 0xf2],
];
const NIGHT = [
  [0x0e, 0x1a, 0x3e],
  [0x3d, 0x4f, 0x86],
];

/** The sky behind everything: gradient, sun, moon, clouds and night stars. Drawn in screen space. */
export class Sky extends Phaser.Scene {
  private grad!: Phaser.Textures.CanvasTexture;
  private bg!: Phaser.GameObjects.Image;
  private sun!: Phaser.GameObjects.Image;
  private moon!: Phaser.GameObjects.Image;
  private clouds: { img: Phaser.GameObjects.Image; base: number; y: number; speed: number; depth: number }[] = [];
  private stars: Phaser.GameObjects.Image[] = [];
  private gloom!: Phaser.GameObjects.Rectangle;
  private nightT = 0;
  private drift = 0;
  private S = 1;

  constructor() {
    super("Sky");
  }

  create() {
    this.nightT = 0;
    this.clouds = [];
    this.stars = [];
    this.grad = (this.textures.exists("skygrad") ? this.textures.get("skygrad") : this.textures.createCanvas("skygrad", 4, 256)) as Phaser.Textures.CanvasTexture;
    this.bg = this.add.image(0, 0, "skygrad").setOrigin(0);
    this.drawGradient();

    for (let i = 0; i < 70; i++) {
      this.stars.push(this.add.image(0, 0, "twinkle").setAlpha(0).setData("rx", Math.random()).setData("ry", Math.random() * 0.62));
    }

    this.sun = this.add.image(0, 0, "sun").setInteractive({ useHandCursor: true });
    this.moon = this.add.image(0, 0, "moon").setAlpha(0).setInteractive({ useHandCursor: true });
    this.tweens.add({ targets: this.sun, angle: { from: -6, to: 6 }, duration: 3000, yoyo: true, repeat: -1, ease: "Sine.inOut" });
    this.sun.on("pointerdown", (p: Phaser.Input.Pointer) => this.tapSky(this.sun, this.nightT > 0.5 ? THINGS.moon : THINGS.sun, p));
    this.moon.on("pointerdown", (p: Phaser.Input.Pointer) => this.tapSky(this.moon, THINGS.moon, p));

    const defs = [
      [0.05, 0.12, "cloud1", 0.9],
      [0.35, 0.22, "cloud2", 0.7],
      [0.62, 0.08, "cloud1", 0.6],
      [0.85, 0.3, "cloud2", 0.85],
      [1.15, 0.16, "cloud1", 0.75],
    ] as const;
    for (const [x, y, key, s] of defs) {
      const img = this.add.image(0, 0, key).setAlpha(0.95).setInteractive({ useHandCursor: true });
      img.on("pointerdown", (p: Phaser.Input.Pointer) => this.tapSky(img, THINGS.cloud, p));
      this.clouds.push({ img, base: x, y, speed: 6 + Math.random() * 8, depth: s });
    }

    this.gloom = this.add.rectangle(0, 0, 10, 10, 0x6d7f91).setOrigin(0).setAlpha(0);

    this.layout();
    this.scale.on("resize", this.layout, this);
    const onNight = (night: boolean) => this.setNight(night);
    const onRain = (seconds: number) => {
      this.tweens.add({ targets: this.gloom, alpha: 0.35, duration: 800, yoyo: true, hold: seconds * 1000 - 1600 });
    };
    this.game.events.on("night", onNight);
    this.game.events.on("rain", onRain);
    this.events.once("shutdown", () => {
      this.scale.off("resize", this.layout, this);
      this.game.events.off("night", onNight);
      this.game.events.off("rain", onRain);
    });
  }

  private tapSky(img: Phaser.GameObjects.Image, info: typeof THINGS.sun, p: Phaser.Input.Pointer) {
    sfx.pop();
    const s = img.getData("s") as number;
    this.tweens.add({ targets: img, scale: s * 1.15, duration: 140, yoyo: true, ease: "Sine.out" });
    this.game.events.emit("learn", info, img, p.x, p.y);
  }

  private drawGradient() {
    const ctx = this.grad.getContext();
    const t = this.nightT;
    const mix = (i: number) =>
      `rgb(${DAY[i].map((c, k) => Math.round(c + (NIGHT[i][k] - c) * t)).join(",")})`;
    const g = ctx.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, mix(0));
    g.addColorStop(1, mix(1));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 4, 256);
    this.grad.refresh();
  }

  private layout() {
    const w = this.scale.width, h = this.scale.height;
    this.cameras.main.setSize(w, h);
    this.S = DPR * Phaser.Math.Clamp(Math.min(w, h) / DPR / 600, 0.6, 1.3);
    this.bg.setDisplaySize(w, h);
    const sunS = (this.S * 0.9) / RES;
    const portrait = h > w;
    const sx = portrait ? w * 0.74 : w * 0.7;
    const sy = portrait ? h * 0.2 : h * 0.24;
    this.sun.setPosition(sx, sy).setScale(sunS).setData("s", sunS);
    this.moon.setPosition(sx, sy).setScale(sunS).setData("s", sunS);
    for (const c of this.clouds) {
      const s = (this.S * c.depth) / RES;
      c.img.setScale(s).setData("s", s);
    }
    for (const st of this.stars) st.setPosition(st.getData("rx") * w, st.getData("ry") * h).setScale((this.S * (0.6 + Math.random())) / RES);
    this.gloom.setSize(w, h);
  }

  setNight(night: boolean) {
    this.tweens.addCounter({
      from: this.nightT,
      to: night ? 1 : 0,
      duration: 1600,
      ease: "Sine.inOut",
      onUpdate: (tw) => {
        this.nightT = tw.getValue() ?? 0;
        this.drawGradient();
        const w = this.scale.width, h = this.scale.height;
        const sx = h > w ? w * 0.74 : w * 0.7;
        const sy = h > w ? h * 0.2 : h * 0.24;
        this.sun.setAlpha(1 - this.nightT).setY(sy + this.nightT * h * 0.4).setX(sx);
        this.moon.setAlpha(this.nightT).setY(sy + (1 - this.nightT) * h * 0.4);
        for (const c of this.clouds) c.img.setAlpha(0.95 - this.nightT * 0.65);
      },
    });
    for (const st of this.stars) {
      this.tweens.killTweensOf(st);
      if (night) {
        this.tweens.add({ targets: st, alpha: { from: 0, to: 0.4 + Math.random() * 0.6 }, delay: 600 + Math.random() * 1500, duration: 600 });
        this.tweens.add({ targets: st, scale: st.scale * 0.5, yoyo: true, repeat: -1, delay: Math.random() * 2000, duration: 700 + Math.random() * 900 });
      } else {
        this.tweens.add({ targets: st, alpha: 0, duration: 500 });
      }
    }
  }

  update(_t: number, dt: number) {
    const world = this.scene.get("World") as Phaser.Scene | undefined;
    const scroll = world?.cameras?.main?.scrollX ?? 0;
    this.drift += dt / 1000;
    const w = this.scale.width, h = this.scale.height;
    const span = w + 700 * this.S;
    for (const c of this.clouds) {
      const x = c.base * span - (scroll * 0.06 * c.depth * DPR) - this.drift * c.speed * this.S;
      c.img.setPosition(Phaser.Math.Wrap(x, -350 * this.S, span - 350 * this.S), c.y * h + 30 * this.S);
    }
  }
}
