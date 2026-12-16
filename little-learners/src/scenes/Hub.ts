import Phaser from "phaser";
import { DPR, persist, save, vibrate, type Age } from "../config";
import { setMusic, sfx, speak, unlockAudio } from "../audio";
import { backdrop, label, panel, roundButton, starPill, unit } from "../kit";

interface GameCard {
  key: string;
  name: string;
  sub: string;
  say: string;
  icon: string;
  iconText?: string;
  color: number;
  edge: number;
}

const GAMES: GameCard[] = [
  { key: "Meadow", name: "Magic Meadow", sub: "Explore & discover", say: "Magic Meadow! Let's explore.", icon: "hero_b", color: 0xe8f5e9, edge: 0x66bb6a },
  { key: "Bubbles", name: "Bubble Letters", sub: "Letters & words", say: "Bubble Letters! Pop the right letters.", icon: "bubble", iconText: "Aa", color: 0xe1f5fe, edge: 0x4fc3f7 },
  { key: "Orchard", name: "Apple Orchard", sub: "Counting & math", say: "Apple Orchard! Let's count apples.", icon: "apple", color: 0xffebee, edge: 0xef5350 },
  { key: "Memory", name: "Memory Match", sub: "Find the pairs", say: "Memory Match! Find the pairs.", icon: "goat", color: 0xfff8e1, edge: 0xffca28 },
  { key: "Spell", name: "Spell It", sub: "Build words", say: "Spell It! Let's build words.", icon: "", iconText: "ABC", color: 0xf3e5f5, edge: 0xab47bc },
];

let greeted = false;

/** The home screen: pick a game, pick an age, see your stars. */
export class Hub extends Phaser.Scene {
  private u = 1;
  private leaving = false;

  constructor() {
    super("Hub");
  }

  create() {
    this.leaving = false;
    this.build();
    const onResize = () => this.build();
    this.scale.on("resize", onResize);
    this.events.once("shutdown", () => this.scale.off("resize", onResize));
    this.input.on("pointerdown", () => this.wake());
  }

  /** The first touch unlocks sound, starts the music and says hello. */
  private wake() {
    unlockAudio();
    if (greeted) return;
    greeted = true;
    setMusic(save.music);
    speak("Welcome to Little Learners! Pick a game to play.");
  }

  private build() {
    this.tweens.killAll();
    this.children.removeAll(true);
    const W = this.scale.width, H = this.scale.height;
    this.cameras.main.setSize(W, H);
    const u = (this.u = unit(this));
    const m = 14 * u;
    const grassTop = backdrop(this, u);

    // Top row: back to Avianaa, music, logo, stars
    const back = roundButton(this, m + 30 * u, m + 30 * u, 60 * u, "g_home", () => {
      sfx.pop();
      window.location.href = "/";
    });
    const music = roundButton(this, m + 100 * u, m + 30 * u, 60 * u, save.music ? "g_music" : "g_mute", () => {
      save.music = !save.music;
      persist();
      unlockAudio();
      setMusic(save.music);
      music.img.setTexture(save.music ? "g_music" : "g_mute");
    });
    const pill = starPill(this, 0, m, u);
    pill.c.setX(W - m - pill.w);
    const logo = this.add.image(W / 2, m + 32 * u, "logo");
    logo.setScale(Math.min(200 * u, W - 2 * (m + Math.max(pill.w, 130 * u) + 20 * u)) / logo.width);
    const tag = label(this, W / 2, logo.y + logo.displayHeight / 2 + 4 * u, "Little Learners · Ages 3–8", 20 * u, "#2e7d32").setOrigin(0.5, 0);

    // Age switch
    const sy = tag.y + tag.height + 26 * u;
    const ages: [Age, string][] = [["little", "Little · 3–5"], ["big", "Big · 6–8"]];
    const bw = Math.min(170 * u, (W - 2 * m - 12 * u) / 2), bh = 46 * u;
    ages.forEach(([age, text], i) => {
      const on = save.age === age;
      const c = this.add.container(W / 2 + (i - 0.5) * (bw + 12 * u), sy);
      const g = this.add.graphics();
      g.fillStyle(0x000000, 0.1).fillRoundedRect(-bw / 2, -bh / 2 + 4 * u, bw, bh, bh / 2);
      g.fillStyle(on ? 0x22b573 : 0xffffff, on ? 1 : 0.9).fillRoundedRect(-bw / 2, -bh / 2, bw, bh, bh / 2);
      const t = label(this, 0, 0, text, 21 * u, on ? "#ffffff" : "#455a64").setOrigin(0.5);
      c.add([g, t]).setSize(bw, bh).setInteractive({ useHandCursor: true });
      c.on("pointerdown", () => {
        if (save.age === age) return;
        save.age = age;
        persist();
        sfx.pop();
        vibrate(8);
        speak(age === "little" ? "Little explorer mode." : "Big explorer mode. Harder challenges!");
        this.build();
      });
    });

    // Game cards
    const top = sy + bh / 2 + 18 * u;
    const bottom = grassTop + 26 * u;
    const availW = W - 2 * m, availH = bottom - top;
    const gap = 14 * u;
    const landscape = W > H * 1.15;
    let cols = landscape ? (availW / availH > 3.2 ? 5 : 3) : 2;
    if (!landscape && availW > 700 * DPR) cols = 3;
    const rows = Math.ceil(GAMES.length / cols);
    const cw = Math.min(250 * u, (availW - gap * (cols - 1)) / cols, ((availH - gap * (rows - 1)) / rows) * 1.05);
    const ch = cw / 1.05;
    const gridH = rows * ch + (rows - 1) * gap;
    const y0 = top + (availH - gridH) / 2 + ch / 2;
    GAMES.forEach((gm, i) => {
      const r = Math.floor(i / cols);
      const inRow = Math.min(cols, GAMES.length - r * cols);
      const col = i - r * cols;
      const x = W / 2 + (col - (inRow - 1) / 2) * (cw + gap);
      const y = y0 + r * (ch + gap);
      this.card(gm, x, y, cw, ch);
    });

    label(this, W / 2, H - 10 * u, "Free · No ads · No login · Progress stays on this device", 14 * u, "#33691e").setOrigin(0.5, 1).setAlpha(0.85);
    back.c.setDepth(5);
    music.c.setDepth(5);
    pill.c.setDepth(5);
  }

  private card(gm: GameCard, x: number, y: number, w: number, h: number) {
    const u = this.u;
    const c = this.add.container(x, y).setDepth(4);
    c.add(panel(this, w, h, gm.color, gm.edge, u, 28));
    const iconBox = h * 0.5;
    const iy = -h * 0.14;
    if (gm.icon) {
      const img = this.add.image(0, iy, gm.icon);
      img.setScale(Math.min(iconBox / img.height, (w * 0.7) / img.width));
      c.add(img);
      this.tweens.add({ targets: img, y: iy - 6 * u, duration: 1100 + x % 400, yoyo: true, repeat: -1, ease: "Sine.inOut" });
    }
    if (gm.iconText) {
      const t = label(this, 0, iy, gm.iconText, iconBox * (gm.icon ? 0.38 : 0.5), gm.icon ? "#0277bd" : "#7b1fa2", gm.icon ? {} : { stroke: "#ffffff", strokeThickness: 8 * u }).setOrigin(0.5);
      c.add(t);
    }
    const nameSize = Math.min(26 * u, w / 8.5);
    c.add(label(this, 0, h * 0.2, gm.name, nameSize, "#263238").setOrigin(0.5));
    c.add(label(this, 0, h * 0.2 + nameSize * 1.05, gm.sub, nameSize * 0.68, "#607d8b").setOrigin(0.5));
    const done = save.played[gm.key] ?? 0;
    if (done > 0) {
      const b = label(this, w / 2 - 14 * u, -h / 2 + 12 * u, `★ ${done}`, 18 * u, "#e65100").setOrigin(1, 0);
      c.add(b);
    }
    c.setSize(w, h).setInteractive({ useHandCursor: true });
    c.on("pointerdown", () => this.open(gm, c));
  }

  private open(gm: GameCard, c: Phaser.GameObjects.Container) {
    if (this.leaving) return;
    this.leaving = true;
    unlockAudio();
    if (!greeted) {
      greeted = true;
      setMusic(save.music);
    }
    sfx.pop();
    vibrate(12);
    speak(gm.say);
    this.tweens.add({ targets: c, scale: 1.08, duration: 160, yoyo: true });
    this.time.delayedCall(380, () => {
      if (gm.key === "Meadow") {
        this.scene.launch("Sky");
        this.scene.launch("World");
        this.scene.start("UI");
      } else this.scene.start(gm.key);
    });
  }
}
