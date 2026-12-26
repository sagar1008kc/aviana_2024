import Phaser from "phaser";
import { DPR, MAX_LEVEL, ROUNDS_PER_LEVEL, persist, playerName, progressOf, recordWin, save, vibrate } from "../config";
import { readAloud, setMusic, sfx, speak, unlockAudio } from "../audio";
import { track } from "../track";
import { PATHS, levelName } from "../paths";
import { addStars, backdrop, confetti, goHome, label, panel, roundButton, sparkles, starPill, unit } from "../kit";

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
  private levelBox?: Phaser.GameObjects.Container;

  abstract readonly title: string;
  /** Start the first round (called once, after the first draw). */
  protected abstract firstRound(): void;
  /** Draw the current round into `this.stage`, inside `this.area`. */
  protected abstract draw(): void;

  get big() {
    return save.age === "big";
  }

  /** 0-based level for this game and age. Games make rounds harder as it grows. */
  get level() {
    return progressOf(this.scene.key).level;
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
    this.levelToast();
  }

  /** The name of the level being played, from the game's learning path. */
  protected get levelTitle() {
    return levelName(this.scene.key, save.age, this.level);
  }

  /** On arrival, say which level this is and what it teaches. */
  private levelToast() {
    const name = this.levelTitle;
    if (!name) return;
    const u = this.u;
    const txt = `Level ${this.level + 1} · ${name}`;
    const t = label(this, 0, 0, txt, 22 * u, "#ffffff").setOrigin(0.5);
    const w = Math.min(this.W - 30 * u, t.width + 40 * u), h = t.height + 18 * u;
    if (t.width > w - 30 * u) t.setScale((w - 30 * u) / t.width);
    const g = this.add.graphics();
    g.fillStyle(0x2e7d32, 0.94).fillRoundedRect(-w / 2, -h / 2, w, h, h / 2);
    const c = this.add.container(this.W / 2, this.area.y + h / 2 + 4 * u, [g, t]).setDepth(40).setAlpha(0);
    this.tweens.add({ targets: c, alpha: 1, y: c.y + 6 * u, duration: 300, ease: "Back.out" });
    this.tweens.add({ targets: c, alpha: 0, delay: 3200, duration: 400, onComplete: () => c.destroy() });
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
    const music = roundButton(this, m + 100 * u, m + 30 * u, 60 * u, save.music ? "g_music" : "g_mute", () => {
      save.music = !save.music;
      persist();
      unlockAudio();
      setMusic(save.music);
      music.img.setTexture(save.music ? "g_music" : "g_mute");
    });
    music.c.setDepth(30);
    this.pill = starPill(this, 0, m, u);
    this.pill.c.setX(W - m - this.pill.w).setDepth(30);

    const wide = W > 900 * DPR;
    const ph = 78 * u;
    const left = wide ? m + 144 * u : m;
    const right = wide ? W - m - this.pill.w - 14 * u : W - m;
    const py = wide ? m + 30 * u : m + 60 * u + 14 * u + ph / 2;
    const pw = right - left;
    const card = this.add.container(left + pw / 2, py).setDepth(30);
    const g = this.add.graphics();
    g.fillStyle(0x000000, 0.12).fillRoundedRect(-pw / 2, -ph / 2 + 5 * u, pw, ph, 26 * u);
    g.fillStyle(0xfffdf5, 0.96).fillRoundedRect(-pw / 2, -ph / 2, pw, ph, 26 * u);
    g.lineStyle(4 * u, 0xffca28, 1).strokeRoundedRect(-pw / 2, -ph / 2, pw, ph, 26 * u);
    const sb = 54 * u;
    const speaker = roundButton(this, -pw / 2 + sb / 2 + 12 * u, 0, sb, "g_speaker", () => readAloud(this.speech), 0xfff3c4, 1);
    // Level and round progress on the right of the card.
    const lw = 92 * u;
    this.levelBox = this.add.container(pw / 2 - lw / 2 - 10 * u, 0);
    this.drawLevel(lw);
    const tw = pw - sb - 40 * u - lw;
    this.promptText = label(this, -pw / 2 + sb + 26 * u, 0, this.promptStr, Math.min(30 * u, tw / 12), "#37474f", { wordWrap: { width: tw } }).setOrigin(0, 0.5);
    this.fitPrompt(tw, ph);
    card.add([g, speaker.c, this.promptText, this.levelBox]);
    const top = py + ph / 2 + 14 * u;
    this.area = { x: m, y: top, w: W - 2 * m, h: this.grassTop + 30 * u - top };
  }

  /** Shrink long instructions so they always fit inside the card. */
  private fitPrompt(tw: number, ph: number) {
    const t = this.promptText;
    if (!t) return;
    let size = Math.min(30 * this.u, tw / 12);
    t.setFontSize(Math.round(size));
    while (t.height > ph - 10 * this.u && size > 12 * this.u) {
      size *= 0.9;
      t.setFontSize(Math.round(size));
    }
    t.setData("tw", tw).setData("ph", ph);
  }

  private drawLevel(lw = 92 * this.u) {
    const box = this.levelBox;
    if (!box) return;
    box.removeAll(true);
    const u = this.u;
    const p = progressOf(this.scene.key);
    const hasPath = !!PATHS[this.scene.key];
    if (hasPath) {
      // A soft green button shape, so it looks tappable: it opens the learning path.
      const bg = this.add.graphics();
      bg.fillStyle(0xe8f5e9, 1).fillRoundedRect(-lw / 2, -28 * u, lw, 56 * u, 16 * u);
      bg.lineStyle(2 * u, 0xa5d6a7, 1).strokeRoundedRect(-lw / 2, -28 * u, lw, 56 * u, 16 * u);
      box.add(bg);
    }
    box.add(label(this, 0, -12 * u, `Level ${p.level + 1}${hasPath ? " ▸" : ""}`, 20 * u, "#2e7d32").setOrigin(0.5));
    const d = Math.min(14 * u, lw / ROUNDS_PER_LEVEL - 3 * u);
    for (let i = 0; i < ROUNDS_PER_LEVEL; i++) {
      const x = (i - (ROUNDS_PER_LEVEL - 1) / 2) * (d + 4 * u);
      const on = i < p.round;
      box.add(this.add.circle(x, 14 * u, d / 2, on ? 0xffb300 : 0xe0e0e0).setStrokeStyle(2 * u, on ? 0xe65100 : 0xbdbdbd));
    }
    box.setSize(lw, 60 * u).setInteractive({ useHandCursor: true });
    box.removeAllListeners();
    box.on("pointerdown", () => {
      if (hasPath) return this.openPath();
      const left = ROUNDS_PER_LEVEL - p.round;
      speak(`Level ${p.level + 1}. ${left} more round${left === 1 ? "" : "s"} to the next level!`);
    });
  }

  /**
   * The learning path: every level and what it teaches. Levels already reached can be replayed.
   * Big explorers may jump ahead to any level (ages 6–10 vary a lot); little ones one level ahead.
   */
  private openPath() {
    const key = this.scene.key;
    const names = PATHS[key]?.[save.age];
    if (!names || this.children.getByName("path")) return;
    sfx.pop();
    const u = this.u, W = this.W, H = this.H;
    const p = progressOf(key);
    const best = Math.max(p.best ?? 0, p.level);
    const open = (i: number) => this.big || i <= best + 1;
    const layer = this.add.container(0, 0).setDepth(100).setName("path");
    const dim = this.add.rectangle(W / 2, H / 2, W, H, 0x000000, 0.4).setInteractive();
    layer.add(dim);
    const two = W > 760 * u;
    const rows = two ? 5 : 10;
    const pw = Math.min(W - 24 * u, two ? 820 * u : 460 * u);
    const titleH = 70 * u;
    const rh = Math.min(64 * u, (H - 40 * u - titleH - 30 * u) / rows);
    const ph = titleH + rows * rh + 24 * u;
    const box = this.add.container(W / 2, H / 2);
    box.add(panel(this, pw, ph, 0xfffdf5, 0x66bb6a, u));
    box.add(label(this, 0, -ph / 2 + 36 * u, `🗺️ ${this.title} path`, Math.min(32 * u, (pw - 130 * u) / 12), "#2e7d32").setOrigin(0.5));
    const close = () => {
      this.tweens.add({ targets: layer, alpha: 0, duration: 160, onComplete: () => layer.destroy() });
    };
    const x = roundButton(this, pw / 2 - 34 * u, -ph / 2 + 34 * u, 48 * u, "g_check", close, 0xe8f5e9, 1);
    box.add(x.c);
    dim.on("pointerdown", close);
    const colW = two ? (pw - 36 * u) / 2 : pw - 30 * u;
    names.forEach((name, i) => {
      const col = two ? Math.floor(i / rows) : 0, row = two ? i % rows : i;
      const cx = -pw / 2 + 15 * u + colW * col + colW / 2 + (two ? col * 6 * u : 0);
      const cy = -ph / 2 + titleH + row * rh + rh / 2;
      const here = i === p.level, done = i < best && !here, ok = open(i);
      const r = this.add.container(cx, cy);
      const g = this.add.graphics();
      const fill = here ? 0xfff3c4 : ok ? 0xffffff : 0xf1f1f1;
      g.fillStyle(fill, 1).fillRoundedRect(-colW / 2, -rh / 2 + 3 * u, colW, rh - 6 * u, 14 * u);
      g.lineStyle(3 * u, here ? 0xffb300 : 0xe0e0e0, 1).strokeRoundedRect(-colW / 2, -rh / 2 + 3 * u, colW, rh - 6 * u, 14 * u);
      const d = rh * 0.62;
      g.fillStyle(done ? 0x66bb6a : here ? 0xffb300 : ok ? 0x90caf9 : 0xbdbdbd, 1).fillCircle(-colW / 2 + d / 2 + 10 * u, 0, d / 2);
      r.add(g);
      const mark = done ? "✓" : ok ? String(i + 1) : "🔒";
      r.add(label(this, -colW / 2 + d / 2 + 10 * u, 0, mark, d * 0.5, "#ffffff").setOrigin(0.5));
      const t = label(this, -colW / 2 + d + 22 * u, 0, `${i + 1}. ${name}`, Math.min(22 * u, rh * 0.36), ok ? "#37474f" : "#9e9e9e").setOrigin(0, 0.5);
      const room = colW - d - 34 * u - (here ? 70 * u : 0);
      if (t.width > room) t.setScale(room / t.width);
      r.add(t);
      if (here) r.add(label(this, colW / 2 - 12 * u, 0, "Now", 18 * u, "#e65100").setOrigin(1, 0.5));
      r.setSize(colW, rh).setInteractive({ useHandCursor: true });
      r.on("pointerdown", () => {
        if (!ok) {
          sfx.tryAgain();
          speak("Finish the levels before it to open this one.");
          return;
        }
        if (i === p.level) return close();
        save.progress[`${key}:${save.age}`] = { level: i, round: 0, best: Math.max(best, i) };
        persist();
        track("ll_level_pick", { game: key, level: i, age: save.age });
        layer.destroy();
        this.drawLevel();
        speak(`Level ${i + 1}. ${name}!`);
        this.firstRound();
        this.levelToast();
      });
      box.add(r);
    });
    layer.add(box);
    box.setScale(0.85).setAlpha(0);
    this.tweens.add({ targets: box, scale: 1, alpha: 1, duration: 260, ease: "Back.out" });
    speak(this.big ? "Here is your learning path. Tap any level to play it." : "Here is your learning path. Tap a level to play it.");
  }

  /** Show and say the instruction for this round. */
  protected prompt(text: string, speech: string, sayIt = true) {
    this.promptStr = text;
    this.speech = speech;
    this.promptText?.setText(text);
    if (this.promptText) this.fitPrompt(this.promptText.getData("tw"), this.promptText.getData("ph"));
    if (sayIt) speak(speech);
  }

  /**
   * Celebrate the end of a round and add stars. Every few rounds the game moves up a level.
   * Returns extra milliseconds to wait before the next round (longer after a level-up party).
   */
  protected win(stars: number, say: string): number {
    const key = this.scene.key;
    const p = { ...progressOf(key) };
    p.round++;
    let levelUp = false, award = false;
    if (p.round >= ROUNDS_PER_LEVEL) {
      p.round = 0;
      award = recordWin(key, p.level + 1);
      if (p.level < MAX_LEVEL) p.level++;
      levelUp = true;
    }
    p.best = Math.max(p.best ?? 0, p.level);
    save.progress[`${key}:${save.age}`] = p;
    if (levelUp) track("ll_level_up", { game: key, level: p.level, age: save.age });
    addStars(stars + (levelUp ? 3 : 0), key);
    this.pill?.refresh();
    this.drawLevel();
    this.conf?.explode(levelUp ? 140 : 70, this.W / 2, this.H * 0.3);
    sfx.success();
    vibrate(40);
    const name = playerName();
    if (!levelUp) {
      // Now and then, cheer the player on by name.
      const cheer = name && Math.random() < 0.4 ? ` ${Phaser.Utils.Array.GetRandom(["Great job", "Well done", "Awesome", "You're a star", "Brilliant"])}, ${name}!` : "";
      speak(say + cheer);
      return 0;
    }
    const next = levelName(key, save.age, p.level);
    speak(`${say} Level up${name ? `, ${name}` : ""}! Welcome to level ${p.level + 1}${next ? `: ${next}` : ""}! Here are three bonus stars.${award ? " And you earned a Little Learners award! Ask a grown-up to print it from the Awards button." : ""}`);
    if (award) track("ll_award", { game: key, age: save.age });
    this.levelBanner(p.level + 1);
    return 2600;
  }

  private levelBanner(n: number) {
    const u = this.u;
    const c = this.add.container(this.W / 2, this.H * 0.45).setDepth(95);
    const w = Math.min(this.W - 40 * u, 460 * u), h = 170 * u;
    const g = this.add.graphics();
    g.fillStyle(0x000000, 0.18).fillRoundedRect(-w / 2, -h / 2 + 8 * u, w, h, 34 * u);
    g.fillStyle(0xfff8e1, 1).fillRoundedRect(-w / 2, -h / 2, w, h, 34 * u);
    g.lineStyle(6 * u, 0xffb300, 1).strokeRoundedRect(-w / 2, -h / 2, w, h, 34 * u);
    const star = this.add.image(-w / 2 + 70 * u, 0, "star");
    star.setScale((100 * u) / star.width);
    const name = playerName();
    const t1 = label(this, 30 * u, -30 * u, name ? `Level up, ${name}!` : "Level up!", Math.min(44 * u, (w - 160 * u) / Math.max(9, (name.length + 11) * 0.55)), "#e65100").setOrigin(0.5);
    const t2 = label(this, 30 * u, 24 * u, `Level ${n}  ·  +3 ★`, 32 * u, "#2e7d32").setOrigin(0.5);
    const nm = levelName(this.scene.key, save.age, n - 1);
    if (nm) {
      const t3 = label(this, 30 * u, 60 * u, nm, 20 * u, "#6a1b9a").setOrigin(0.5);
      if (t3.width > w - 170 * u) t3.setScale((w - 170 * u) / t3.width);
      c.add(t3);
    }
    c.add([g, star, t1, t2]);
    c.setScale(0.3).setAlpha(0);
    this.tweens.add({ targets: c, scale: 1, alpha: 1, duration: 420, ease: "Back.out" });
    this.tweens.add({ targets: star, angle: 360, duration: 1400, ease: "Cubic.out" });
    this.tweens.add({ targets: c, alpha: 0, scale: 0.9, delay: 3600, duration: 400, onComplete: () => c.destroy() });
    sfx.sparkle();
  }

  /**
   * A row of round answer buttons (or pills, for longer answers) centred on (cx, y).
   * Wraps onto two rows when they don't fit. Returns the height used.
   */
  protected choices(options: string[], cx: number, y: number, size: number, maxW: number, onPick: (i: number, c: Phaser.GameObjects.Container, x: number) => void) {
    const u = this.u;
    const fills = [0x81d4fa, 0xffcc80, 0xce93d8, 0xa5d6a7, 0xf48fb1];
    const longest = Math.max(...options.map((o) => o.length));
    const pill = longest > 3;
    const fs = size * (pill ? 0.42 : longest > 2 ? 0.4 : 0.5);
    const bw = pill ? Math.max(size, fs * 0.62 * longest + 34 * u) : size;
    const gap = 20 * u;
    const perRow = Math.max(1, Math.min(options.length, Math.floor((maxW + gap) / (bw + gap))));
    const rows = Math.ceil(options.length / perRow);
    options.forEach((txt, i) => {
      const r = Math.floor(i / perRow), col = i % perRow;
      const inRow = Math.min(perRow, options.length - r * perRow);
      const x = cx + (col - (inRow - 1) / 2) * (bw + gap);
      const yy = y + r * (size + 16 * u);
      const c = this.add.container(x, yy);
      const g = this.add.graphics();
      g.fillStyle(0x000000, 0.12).fillRoundedRect(-bw / 2, -size / 2 + 5 * u, bw, size, size / 2);
      g.fillStyle(fills[i % fills.length], 1).fillRoundedRect(-bw / 2, -size / 2, bw, size, size / 2);
      g.lineStyle(4 * u, 0xffffff, 1).strokeRoundedRect(-bw / 2 + 2 * u, -size / 2 + 2 * u, bw - 4 * u, size - 4 * u, size / 2 - 2 * u);
      c.add([g, label(this, 0, 0, txt, fs, "#263238").setOrigin(0.5)]);
      c.setSize(bw, size).setInteractive({ useHandCursor: true });
      c.on("pointerdown", () => {
        vibrate(10);
        onPick(i, c, x);
      });
      this.stage.add(c);
    });
    return rows * size + (rows - 1) * 16 * u;
  }

  /** Give a wrong answer button a little shake. */
  protected shake(c: Phaser.GameObjects.Container, x: number) {
    this.tweens.add({ targets: c, x: x + 10 * this.u, duration: 60, yoyo: true, repeat: 3, onComplete: () => c.setX(x) });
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
