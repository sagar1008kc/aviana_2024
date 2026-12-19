import Phaser from "phaser";
import { AGE_LABEL, persist, progressOf, save, vibrate, type Age } from "../config";
import { setMusic, sfx, speak, unlockAudio } from "../audio";
import { backdrop, label, panel, roundButton, starPill, unit } from "../kit";

interface GameCard {
  key: string;
  name: string;
  sub: string;
  bigSub?: string;
  say: string;
  icon: string;
  iconText?: string;
  color: number;
  edge: number;
}

const GAMES: GameCard[] = [
  { key: "Meadow", name: "Magic Meadow", sub: "Explore & discover", say: "Magic Meadow! Let's explore.", icon: "hero_b", color: 0xe8f5e9, edge: 0x66bb6a },
  { key: "Bubbles", name: "Bubble Letters", sub: "Letters & numbers", bigSub: "Words, rhymes & numbers", say: "Bubble pop! Pop the right bubbles.", icon: "bubble", iconText: "Aa", color: 0xe1f5fe, edge: 0x4fc3f7 },
  { key: "Orchard", name: "Apple Orchard", sub: "Counting & adding", bigSub: "Math: + − × ÷", say: "Apple Orchard! Let's do apple math.", icon: "apple", color: 0xffebee, edge: 0xef5350 },
  { key: "Memory", name: "Memory Match", sub: "Find the pairs", bigSub: "Words, sums & pairs", say: "Memory Match! Find the pairs.", icon: "goat", color: 0xfff8e1, edge: 0xffca28 },
  { key: "Spell", name: "Spell It", sub: "Build words", bigSub: "Spelling & riddles", say: "Spell It! Let's build words.", icon: "", iconText: "ABC", color: 0xf3e5f5, edge: 0xab47bc },
  { key: "Patterns", name: "Shape Patterns", sub: "Shapes & colors", bigSub: "Patterns & sequences", say: "Shape Patterns! What comes next?", icon: "ic_shapes", color: 0xe8eaf6, edge: 0x7986cb },
  { key: "Clock", name: "Tick Tock Time", sub: "Tell the time", bigSub: "Time & minutes", say: "Tick tock! Let's tell the time.", icon: "ic_clock", color: 0xe0f2f1, edge: 0x26a69a },
];

let greeted = false;
/** The age is chosen first every time Little Learners opens; after that, coming home goes straight to the games. */
let agePicked = false;

/** The home screen: first pick an age, then pick a game. */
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
    speak(agePicked ? "Welcome to Little Learners! Pick a game to play." : "Welcome to Little Learners! How old are you? Tap Little for ages three to five, or Big for ages six to ten.");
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
    const tag = label(this, W / 2, logo.y + logo.displayHeight / 2 + 4 * u, "Little Learners · Ages 3–10", 20 * u, "#2e7d32").setOrigin(0.5, 0);
    back.c.setDepth(5);
    music.c.setDepth(5);
    pill.c.setDepth(5);
    label(this, W / 2, H - 10 * u, "Free · No ads · No login · Progress stays on this device", 14 * u, "#33691e").setOrigin(0.5, 1).setAlpha(0.85).setDepth(5);

    const top = tag.y + tag.height + 14 * u;
    if (!agePicked) this.agePicker(top, grassTop + 26 * u);
    else this.games(top, grassTop + 26 * u);
  }

  // ---------- step 1: how old are you? ----------

  private agePicker(top: number, bottom: number) {
    const u = this.u, W = this.scale.width, H = this.scale.height;
    const m = 14 * u;
    const availH = Math.min(bottom, H - 40 * u) - top;
    const land = W > H * 1.1;
    const gap = 22 * u;
    const titleSize = Math.min(40 * u, W / 14);
    const titleH = titleSize * 1.4 + 10 * u;
    const cw = land ? Math.min(330 * u, (W - 2 * m - gap) / 2) : Math.min(420 * u, W - 2 * m);
    const ch = land ? Math.min(cw * 0.95, availH - titleH - 10 * u) : Math.min(cw * 0.52, (availH - titleH - gap) / 2);
    const blockH = titleH + (land ? ch : ch * 2 + gap);
    let y = top + Math.max(0, (availH - blockH) / 2);
    const title = label(this, W / 2, y, "How old are you?", titleSize, "#37474f", { stroke: "#ffffff", strokeThickness: 8 * u }).setOrigin(0.5, 0).setDepth(6);
    this.tweens.add({ targets: title, scale: 1.05, duration: 900, yoyo: true, repeat: -1, ease: "Sine.inOut" });
    y += titleH;
    const choices: { age: Age; name: string; ages: string; icon: string; fill: number; edge: number; say: string }[] = [
      { age: "little", name: "Little Explorer", ages: "Ages 3–5", icon: "bunny", fill: 0xfff8e1, edge: 0xffb300, say: "Little explorer! Let's play and learn." },
      { age: "big", name: "Big Explorer", ages: "Ages 6–10", icon: "hero_jump", fill: 0xe3f2fd, edge: 0x1e88e5, say: "Big explorer! Get ready for bigger challenges." },
    ];
    choices.forEach((o, i) => {
      const x = land ? W / 2 + (i - 0.5) * (cw + gap) : W / 2;
      const cy = land ? y + ch / 2 : y + ch / 2 + i * (ch + gap);
      const c = this.add.container(x, cy).setDepth(6);
      c.add(panel(this, cw, ch, o.fill, o.edge, u, 30));
      const img = this.add.image(0, 0, o.icon);
      const nameSize = Math.min(34 * u, cw / 9);
      if (land) {
        img.setScale(Math.min((ch * 0.45) / img.height, (cw * 0.5) / img.width)).setY(-ch * 0.14);
        c.add(img);
        c.add(label(this, 0, ch * 0.2, o.name, nameSize, "#263238").setOrigin(0.5));
        c.add(label(this, 0, ch * 0.2 + nameSize * 1.15, o.ages, nameSize * 0.8, "#e65100").setOrigin(0.5));
      } else {
        img.setScale(Math.min((ch * 0.72) / img.height, (cw * 0.3) / img.width)).setX(-cw / 2 + cw * 0.2);
        c.add(img);
        c.add(label(this, -cw / 2 + cw * 0.4, -nameSize * 0.55, o.name, nameSize, "#263238").setOrigin(0, 0.5));
        c.add(label(this, -cw / 2 + cw * 0.4, nameSize * 0.75, o.ages, nameSize * 0.8, "#e65100").setOrigin(0, 0.5));
      }
      this.tweens.add({ targets: img, y: img.y - 6 * u, duration: 1000 + i * 250, yoyo: true, repeat: -1, ease: "Sine.inOut" });
      if (save.age === o.age && save.played && Object.keys(save.played).length) {
        c.add(label(this, cw / 2 - 16 * u, -ch / 2 + 12 * u, "Last time", 16 * u, "#2e7d32").setOrigin(1, 0));
      }
      c.setSize(cw, ch).setInteractive({ useHandCursor: true });
      c.on("pointerdown", () => {
        unlockAudio();
        if (!greeted) {
          greeted = true;
          setMusic(save.music);
        }
        save.age = o.age;
        agePicked = true;
        persist();
        sfx.chime();
        vibrate(12);
        speak(`${o.say} Pick a game to play.`);
        this.tweens.add({ targets: c, scale: 1.08, duration: 140, yoyo: true, onComplete: () => this.build() });
      });
    });
  }

  // ---------- step 2: pick a game ----------

  private games(top: number, bottom: number) {
    const u = this.u, W = this.scale.width, H = this.scale.height;
    const m = 14 * u;

    // The chosen age, with a way to change it.
    const bh = 46 * u;
    const sy = top + bh / 2 + 4 * u;
    const chip = this.add.container(W / 2, sy).setDepth(6);
    const txt = label(this, 0, 0, `${AGE_LABEL[save.age]}  ·  Change age`, 20 * u, "#ffffff").setOrigin(0.5);
    const bw = txt.width + 40 * u;
    const g = this.add.graphics();
    g.fillStyle(0x000000, 0.1).fillRoundedRect(-bw / 2, -bh / 2 + 4 * u, bw, bh, bh / 2);
    g.fillStyle(save.age === "big" ? 0x1e88e5 : 0x22b573, 1).fillRoundedRect(-bw / 2, -bh / 2, bw, bh, bh / 2);
    chip.add([g, txt]).setSize(bw, bh).setInteractive({ useHandCursor: true });
    chip.on("pointerdown", () => {
      agePicked = false;
      sfx.pop();
      speak("How old are you? Tap Little for ages three to five, or Big for ages six to ten.");
      this.build();
    });

    // Game cards: the grid shape that gives the biggest cards.
    const gtop = sy + bh / 2 + 16 * u;
    const availW = W - 2 * m, availH = Math.min(bottom, H - 30 * u) - gtop;
    const gap = 14 * u;
    const n = GAMES.length;
    let best = { cols: 2, rows: Math.ceil(n / 2), cw: 0 };
    for (let cols = 2; cols <= n; cols++) {
      const rows = Math.ceil(n / cols);
      const cw = Math.min(250 * u, (availW - gap * (cols - 1)) / cols, ((availH - gap * (rows - 1)) / rows) * 1.05);
      if (cw > best.cw + 0.5) best = { cols, rows, cw };
    }
    const { cols, rows, cw } = best;
    const ch = cw / 1.05;
    const gridH = rows * ch + (rows - 1) * gap;
    const y0 = gtop + Math.max(0, (availH - gridH) / 2) + ch / 2;
    GAMES.forEach((gm, i) => {
      const r = Math.floor(i / cols);
      const inRow = Math.min(cols, n - r * cols);
      const col = i - r * cols;
      const x = W / 2 + (col - (inRow - 1) / 2) * (cw + gap);
      const y = y0 + r * (ch + gap);
      this.card(gm, x, y, cw, ch);
    });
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
    const sub = save.age === "big" && gm.bigSub ? gm.bigSub : gm.sub;
    c.add(label(this, 0, h * 0.2 + nameSize * 1.05, sub, Math.min(nameSize * 0.68, (w * 1.5) / Math.max(12, sub.length)), "#607d8b").setOrigin(0.5));
    const done = save.played[gm.key] ?? 0;
    if (done > 0) {
      const b = label(this, w / 2 - 14 * u, -h / 2 + 12 * u, `★ ${done}`, 18 * u, "#e65100").setOrigin(1, 0);
      c.add(b);
    }
    if (gm.key !== "Meadow") {
      const lv = progressOf(gm.key).level + 1;
      c.add(label(this, -w / 2 + 14 * u, -h / 2 + 12 * u, `Lv ${lv}`, 18 * u, "#2e7d32").setOrigin(0, 0));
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
