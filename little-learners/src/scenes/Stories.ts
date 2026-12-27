import Phaser from "phaser";
import { DPR, heroKey, persist, player, playerName, save, vibrate } from "../config";
import { setMusic, sfx, speak, unlockAudio } from "../audio";
import { addStars, backdrop, clearScene, confetti, goHome, label, panel, roundButton, sparkles, starPill, unit } from "../kit";
import { BreathCoach, emoji, optionList, wobble } from "../coach";
import { track } from "../track";
import { EPISODES, MOOD_EMOJI, SIZE_ITEMS, UNITS, fill, unitOf, type Beat, type Choice, type Episode, type Mood, type PickQ, type Prop, type SortItem } from "../stories";
import { paintRoom } from "./rooms";
import { FILM_HERO, isFilmOpen, openFilm } from "../film/player";

type C = Phaser.GameObjects.Container;
type Who = "hero" | "pal" | "pal2";
type Mode = "menu" | "film" | "play" | "choice" | "end" | "practice" | "done";

interface State {
  mood: Record<Who, Mood | null>;
  x: Record<Who, number>;
  props: Prop[];
  fallen: boolean;
  kicked: boolean;
}

/** How big each animal is next to the explorer, the same as in the meadow. */
const ANIMAL_SCALE: Record<string, number> = { goat: 1, chicken: 0.85, cow: 0.95, sheep: 0.9, duck: 0.75, frog: 0.75, bunny: 0.85 };
/** Animals drawn facing left (they get flipped to face right). */
const FACES_LEFT = new Set<string>([]);
const BLOCK_COLORS = [0xef5350, 0xffca28, 0x66bb6a, 0x42a5f5, 0xab47bc, 0xff7043, 0x26c6da, 0xec407a];

/**
 * Brave Heart Theater (big explorers): short animated stories about feelings and good choices.
 * Each story stars the player's own explorer, pauses for a choice, ends with a lesson and a practice game.
 */
export class Stories extends Phaser.Scene {
  private u = 1;
  private W = 0;
  private H = 0;
  mode: Mode = "menu";
  private ep = 0;
  beat = -1;
  private tok = 0;
  private paused = false;
  private wrongs = 0;
  private st = { x: 0, y: 0, w: 0, h: 0, ground: 0, actorH: 0, valance: 0 };
  private layer!: C;
  private stageMask?: Phaser.Display.Masks.GeometryMask;
  private actors: Partial<Record<Who, { c: C; img: Phaser.GameObjects.Image; bub: C; bubText: Phaser.GameObjects.Text; key: string }>> = {};
  private propObjs: { p: Prop; o: Phaser.GameObjects.GameObject & { x: number; y: number; alpha: number; angle: number }; blocks?: Phaser.GameObjects.Rectangle[] }[] = [];
  private captionText?: Phaser.GameObjects.Text;
  private captionBox = { tw: 0, th: 0 };
  private dots?: C;
  private nextBtn?: { c: C };
  private pauseBtn?: ReturnType<typeof roundButton>;
  private rain?: Phaser.GameObjects.Particles.ParticleEmitter;
  private fx!: Phaser.GameObjects.Particles.ParticleEmitter;
  private conf!: Phaser.GameObjects.Particles.ParticleEmitter;
  private pill?: ReturnType<typeof starPill>;
  private modalC?: C;
  private dim?: Phaser.GameObjects.Rectangle;
  private curtains: C[] = [];
  private lastAward = 0;
  /** Which group of stories the menu shows (-1: the group with the next story to watch). */
  private unit = -1;
  private readNow = false;
  /**
   * Film mode, used only offline to record the story videos (tools/film): the stage fills the whole screen,
   * nothing is spoken and nothing moves on by itself; the recorder starts each moment with filmBeat().
   */
  private film = false;
  private filmOpen?: () => void;

  constructor() {
    super("Stories");
  }

  private get episode(): Episode {
    return EPISODES[this.ep];
  }

  private t(s: string) {
    return fill(s, playerName(), player()?.kind ?? "boy");
  }

  create() {
    this.mode = "menu";
    this.beat = -1;
    this.paused = false;
    this.build();
    const onResize = () => this.build();
    this.scale.on("resize", onResize);
    this.input.keyboard?.on("keydown-ESC", () => (this.mode === "menu" ? goHome(this) : this.toMenu()));
    this.events.once("shutdown", () => {
      if (isFilmOpen()) window.__film?.close(true);
      this.scale.off("resize", onResize);
      this.tok++;
      try {
        speechSynthesis.cancel();
      } catch {
        /* none */
      }
    });
    const name = playerName();
    speak(`Welcome to Brave Heart Theater${name ? `, ${name}` : ""}! Pick a story video to watch. You'll help ${FILM_HERO.name} make good choices.`);
  }

  // ---------------- screen ----------------

  private build() {
    this.tok++;
    this.tweens.killAll();
    this.time.removeAllEvents();
    clearScene(this);
    this.actors = {};
    this.propObjs = [];
    this.curtains = [];
    this.modalC = undefined;
    this.dim = undefined;
    this.rain = undefined;
    this.W = this.scale.width;
    this.H = this.scale.height;
    this.cameras.main.setSize(this.W, this.H);
    this.u = unit(this);
    backdrop(this, this.u);
    this.fx = sparkles(this).setDepth(60);
    this.conf = confetti(this);
    if (!this.film) this.header();
    if (this.mode === "menu" || this.mode === "film") return this.menu();
    this.theater();
    switch (this.mode) {
      case "play":
        return this.runBeat(this.beat);
      case "choice":
        this.drawCast(this.fold(this.beat));
        this.setCaption(this.t(this.episode.beats[this.beat].say));
        return this.showChoice(this.episode.beats[this.beat].choice!);
      case "end":
        this.drawCast(this.fold(this.episode.beats.length - 1));
        return this.showEnd();
      case "practice":
        this.drawCast(this.fold(this.episode.beats.length - 1));
        return this.startPractice();
      case "done":
        this.drawCast(this.fold(this.episode.beats.length - 1));
        return this.showDone(this.lastAward);
    }
  }

  private header() {
    const u = this.u, m = 14 * u, W = this.W;
    const menu = this.mode === "menu";
    roundButton(this, m + 30 * u, m + 30 * u, 60 * u, menu ? "g_home" : "g_left", () => (menu ? goHome(this) : this.toMenu())).c.setDepth(30);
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
    if (!menu) {
      const left = m + 140 * u, right = W - m - this.pill.w - 12 * u;
      const title = `${this.episode.icon}  ${this.episode.title}`;
      const t = label(this, (left + right) / 2, m + 30 * u, title, 26 * u, "#4a148c", { stroke: "#ffffff", strokeThickness: 6 * u }).setOrigin(0.5).setDepth(30);
      if (t.width > right - left) t.setScale((right - left) / t.width);
    }
  }

  // ---------------- story menu ----------------

  private menu() {
    const u = this.u, m = 14 * u, W = this.W, H = this.H;
    const wide = W > 900 * DPR;
    let top = m + 60 * u + 10 * u;
    const titleY = wide ? m + 30 * u : top + 22 * u;
    const title = label(this, W / 2, titleY, "🎭 Brave Heart Theater", 34 * u, "#4a148c", { stroke: "#ffffff", strokeThickness: 7 * u }).setOrigin(0.5).setDepth(5);
    const maxTW = wide ? W - 2 * (m + 150 * u) - 2 * this.pill!.w : W - 2 * m;
    if (title.width > maxTW) title.setScale(maxTW / title.width);
    if (!wide) top = titleY + 28 * u;

    // The next story to watch, in learning order. Its group opens first.
    const nextUp = EPISODES.findIndex((e) => !(save.played[`ep:${e.id}`] ?? 0));
    if (this.unit < 0) this.unit = nextUp >= 0 ? unitOf(EPISODES[nextUp].id) : 0;

    // Group tabs: four in a row, or two rows of two on narrow screens.
    const availW = W - 2 * m;
    const gap = 10 * u;
    const perRow = availW / 4 - gap > 150 * u ? 4 : 2;
    const tw = Math.min(250 * u, (availW - gap * (perRow - 1)) / perRow), th = 52 * u;
    let y = top + 4 * u;
    const note = label(this, W / 2, y, `🎬 Story videos starring ${FILM_HERO.name} · you choose what she does`, 17 * u, "#6a1b9a").setOrigin(0.5, 0).setDepth(5);
    if (note.width > availW) note.setScale(availW / note.width);
    y += note.displayHeight + 10 * u;
    UNITS.forEach((un, k) => {
      const r = Math.floor(k / perRow), col = k % perRow;
      const x = W / 2 + (col - (perRow - 1) / 2) * (tw + gap);
      const ty = y + r * (th + gap) + th / 2;
      const on = k === this.unit;
      const seen = un.ids.filter((id) => (save.played[`ep:${id}`] ?? 0) > 0).length;
      const c = this.add.container(x, ty).setDepth(5);
      const g = this.add.graphics();
      g.fillStyle(0x000000, 0.12).fillRoundedRect(-tw / 2, -th / 2 + 4 * u, tw, th, th / 2);
      g.fillStyle(on ? 0x7b1fa2 : 0xffffff, 1).fillRoundedRect(-tw / 2, -th / 2, tw, th, th / 2);
      if (!on) g.lineStyle(3 * u, 0xce93d8, 1).strokeRoundedRect(-tw / 2, -th / 2, tw, th, th / 2);
      const t = label(this, 0, 0, `${un.icon} ${un.name}  ${seen}/${un.ids.length}`, 20 * u, on ? "#ffffff" : "#4a148c").setOrigin(0.5);
      if (t.width > tw - 18 * u) t.setScale((tw - 18 * u) / t.width);
      c.add([g, t]).setSize(tw, th).setInteractive({ useHandCursor: true });
      c.on("pointerdown", () => {
        if (this.unit === k) return;
        this.unit = k;
        sfx.pop();
        vibrate(8);
        speak(`${un.name}. Pick a story.`);
        this.build();
      });
    });
    y += Math.ceil(UNITS.length / perRow) * (th + gap) + 6 * u;

    // The stories in this group, as big cards.
    const ids = UNITS[this.unit].ids;
    const n = ids.length;
    const availH = H - 20 * u - y;
    let best = { cols: 2, rows: Math.ceil(n / 2), cw: 0, ch: 0 };
    for (let cols = 1; cols <= n; cols++) {
      const rows = Math.ceil(n / cols);
      const cw = Math.min(260 * u, (availW - gap * (cols - 1)) / cols);
      const ch = Math.min(cw * 0.9, (availH - gap * (rows - 1)) / rows);
      if (Math.min(cw, ch * 1.2) > Math.min(best.cw, best.ch * 1.2) + 0.5) best = { cols, rows, cw, ch };
    }
    const { cols, rows, cw, ch } = best;
    const y0 = y + Math.max(0, (availH - (rows * ch + (rows - 1) * gap)) / 2) + ch / 2;
    const fills = [0xfce4ec, 0xe3f2fd, 0xfff8e1, 0xf3e5f5, 0xe8f5e9];
    const edges = [0xf06292, 0x64b5f6, 0xffca28, 0xba68c8, 0x81c784];
    ids.forEach((id, k) => {
      const i = EPISODES.findIndex((e) => e.id === id);
      const ep = EPISODES[i];
      const r = Math.floor(k / cols), col = k % cols;
      const inRow = Math.min(cols, n - r * cols);
      const x = W / 2 + (col - (inRow - 1) / 2) * (cw + gap);
      const cy = y0 + r * (ch + gap);
      const c = this.add.container(x, cy).setDepth(4);
      const isNext = i === nextUp;
      c.add(panel(this, cw, ch, fills[k % fills.length], isNext ? 0x2e7d32 : edges[k % edges.length], u, 24));
      const ic = emoji(this, 0, -ch * 0.16, ep.icon, Math.min(ch * 0.36, cw * 0.36));
      c.add(ic);
      this.tweens.add({ targets: ic, y: ic.y - 4 * u, duration: 1000 + (k % 4) * 150, yoyo: true, repeat: -1, ease: "Sine.inOut" });
      const ts = Math.min(22 * u, cw / Math.max(9, ep.title.length * 0.56));
      c.add(label(this, 0, ch * 0.17, ep.title, ts, "#263238").setOrigin(0.5));
      c.add(label(this, 0, ch * 0.17 + ts * 1.15, ep.skill, Math.min(ts * 0.78, cw / Math.max(10, ep.skill.length * 0.6)), "#6a1b9a").setOrigin(0.5));
      c.add(label(this, -cw / 2 + 12 * u, -ch / 2 + 8 * u, String(i + 1), 18 * u, "#90a4ae"));
      const done = save.played[`ep:${ep.id}`] ?? 0;
      if (done > 0) c.add(label(this, cw / 2 - 10 * u, -ch / 2 + 8 * u, "✓", 22 * u, "#2e7d32").setOrigin(1, 0));
      if (isNext) {
        // "Watch next" ribbon on the next story in the learning path.
        const rb = label(this, 0, -ch / 2, "▶ Watch next", 17 * u, "#ffffff", { backgroundColor: "#2e7d32", padding: { x: 10 * u, y: 4 * u } }).setOrigin(0.5);
        c.add(rb);
        this.tweens.add({ targets: c, scale: 1.03, duration: 800, yoyo: true, repeat: -1, ease: "Sine.inOut" });
      }
      c.setSize(cw, ch).setInteractive({ useHandCursor: true });
      c.on("pointerdown", () => {
        vibrate(12);
        sfx.pop();
        this.tweens.killTweensOf(c);
        this.tweens.add({ targets: c, scale: 1.06, duration: 140, yoyo: true });
        this.time.delayedCall(200, () => this.startEpisode(i));
      });
    });
  }

  private toMenu() {
    if (this.mode !== "menu") this.unit = unitOf(this.episode.id);
    this.mode = "menu";
    this.paused = false;
    sfx.whoosh();
    try {
      speechSynthesis.cancel();
    } catch {
      /* none */
    }
    this.build();
  }

  /** Film mode (tools/film only): show story i on a full-screen stage, closed curtains and title first. */
  filmStart(i: number) {
    this.film = true;
    this.tok++;
    this.ep = Phaser.Math.Clamp(i, 0, EPISODES.length - 1);
    this.beat = -1;
    this.paused = false;
    this.mode = "play";
    this.build();
  }

  /** Film mode: open the curtains, or show moment i of the story (it animates from the moment before). */
  filmBeat(i: number) {
    if (!this.film) return;
    if (i < 0) return this.filmOpen?.();
    this.runBeat(i);
  }

  /** Film mode: the camera leans in on whoever is talking or feeling something, and pulls back for the wide moments. */
  private filmCamera(cur: State, b: Beat) {
    const cam = this.cameras.main;
    cam.setBounds(0, 0, this.W, this.H);
    const who = /(?:talk|hop|shake|angry|breathe|nod|cry):(hero|pal2|pal)\b/.exec(b.act ?? "")?.[1] as Who | undefined;
    const wide = !who || /\b(fall|bump|race|rain|sun|hearts|sparkle|kick)\b/.test(b.act ?? "") || !!b.props || !!b.choice;
    const zoom = wide ? 1 : 1.12;
    const fx = who ? Phaser.Math.Clamp(cur.x[who], 0.15, 0.85) : 0.5;
    const x = wide ? this.W / 2 : this.X(fx), y = wide ? this.H / 2 : this.st.ground - this.st.actorH * 0.6;
    cam.pan(x, y, 1100, "Sine.easeInOut", true);
    cam.zoomTo(zoom, 1100, "Sine.easeInOut", true);
  }

  /** Open a story: its narrated video, or with `animated` the story acted out on the stage (also used by tests). */
  startEpisode(i: number, animated = false) {
    unlockAudio();
    this.ep = Phaser.Math.Clamp(i, 0, EPISODES.length - 1);
    this.beat = -1;
    this.wrongs = 0;
    this.paused = false;
    this.mode = "play";
    track("ll_story_start", { story: this.episode.id, film: !animated });
    if (!animated) return this.playFilm();
    this.build();
  }

  /** The story as a video, over the paused canvas; it hands back for the lesson and practice game. */
  private playFilm() {
    this.mode = "film";
    this.tok++;
    try {
      speechSynthesis.cancel();
    } catch {
      /* none */
    }
    this.build();
    this.scene.pause();
    this.game.loop.sleep(); // the canvas is hidden under the video: stop drawing it
    const back = (mode: Mode) => {
      this.game.loop.wake();
      this.scene.resume();
      this.mode = mode;
      this.build();
    };
    openFilm({
      ep: this.episode,
      onDone: (wrongs) => {
        this.wrongs = wrongs;
        back("end");
      },
      onClose: () => {
        this.unit = unitOf(this.episode.id);
        back("menu");
        sfx.whoosh();
      },
      onFail: () => back("play"),
    });
  }

  // ---------------- the stage ----------------

  private theater() {
    const u = this.u, m = this.film ? 0 : 14 * u, W = this.W, H = this.H;
    const top = this.film ? 0 : m + 60 * u + 12 * u;
    const capH = this.film ? -26 * u : Phaser.Math.Clamp(H * 0.17, 96 * u, 150 * u);
    const w = W - 2 * m;
    const availH = H - top - capH - 26 * u;
    const portrait = H > W * 1.2;
    const h = this.film ? H : Math.min(availH, w * (portrait ? 0.95 : 0.78));
    // Stage and captions sit together in the middle of the space under the top bar.
    const y = top + Math.max(0, (availH - h) / 2);
    const valance = Math.min(34 * u, h * 0.08);
    const ground = y + h - Math.max(26 * u, h * 0.1);
    const actorH = Math.min((ground - y - valance) * (portrait ? 0.42 : 0.5), w * (portrait ? 0.3 : 0.24));
    this.st = { x: m, y, w, h, ground, actorH, valance };

    // Frame, floor and curtains.
    const g = this.add.graphics().setDepth(8);
    g.fillStyle(0xffffff, 0.18).fillRoundedRect(m, y, w, h, 20 * u);
    g.fillStyle(0x8bc34a, 1).fillRect(m, ground - 4 * u, w, y + h - ground + 4 * u);
    g.fillStyle(0x7cb342, 1).fillRect(m, ground - 4 * u, w, 6 * u);
    const rnd = new Phaser.Math.RandomDataGenerator(["stage"]);
    for (let i = 0; i < Math.round(w / (36 * u)); i++) {
      g.fillStyle(rnd.pick([0xffffff, 0xfff176, 0xf48fb1, 0xce93d8]), 1).fillCircle(m + rnd.between(10, w - 10), rnd.between(ground + 8 * u, y + h - 6 * u), 3 * u);
    }
    const cw = w * 0.06;
    const fr = this.add.graphics().setDepth(16);
    for (const side of [0, 1]) {
      const cx = side ? m + w - cw : m;
      fr.fillStyle(0xb71c1c, 1).fillRect(cx, y, cw, h);
      for (let k = 1; k < 4; k++) fr.fillStyle(0x8e1515, 0.7).fillRect(cx + (cw * k) / 4 - 2 * u, y, 4 * u, h);
    }
    fr.fillStyle(0xc62828, 1).fillRect(m, y, w, valance);
    for (let k = 0; k < w / (28 * u); k++) fr.fillStyle(0xffca28, 1).fillTriangle(m + k * 28 * u, y + valance, m + k * 28 * u + 28 * u, y + valance, m + k * 28 * u + 14 * u, y + valance + 10 * u);
    fr.lineStyle(6 * u, 0x6d4c41, 1).strokeRoundedRect(m, y, w, h, 20 * u);

    this.layer = this.add.container(0, 0).setDepth(10);
    const mask = this.make.graphics({}, false).fillRect(m, y, w, h);
    this.stageMask = mask.createGeometryMask();
    this.layer.setMask(this.stageMask);
    // Where the story happens: a bedroom, classroom, playground or kitchen (the meadow needs nothing extra).
    for (const o of paintRoom(this, this.episode.scene ?? "meadow", { x: m, y, w, h, ground }, u)) {
      (o as Phaser.GameObjects.Graphics).setDepth(9).setMask(this.stageMask);
    }

    if (this.film) {
      this.captionText = undefined;
      this.nextBtn = undefined;
      this.pauseBtn = undefined;
      return;
    }
    // Caption bar under the stage, with replay, pause and next.
    const cy = y + h + 12 * u + capH / 2;
    const cap = this.add.container(W / 2, cy).setDepth(20);
    cap.add(panel(this, w, capH, 0xfffdf5, 0xffca28, u, 24));
    const b = 54 * u;
    const replay = roundButton(this, -w / 2 + b / 2 + 12 * u, 0, b, "g_speaker", () => this.replay(), 0xfff3c4, 1);
    // A big "Next" pill where there's room (a round arrow on narrow phones).
    const nbw = w > 620 * u ? 150 * u : b;
    if (nbw > b) {
      const nb = this.add.container(w / 2 - nbw / 2 - 12 * u, 0);
      const nt = label(this, 0, 0, "Next ▶", 26 * u, "#2e7d32").setOrigin(0.5);
      nb.add([panel(this, nbw, b, 0xe8f5e9, 0x66bb6a, u, 27), nt]).setSize(nbw, b).setInteractive({ useHandCursor: true });
      nb.on("pointerdown", () => {
        vibrate(8);
        this.tweens.add({ targets: nb, scale: 0.92, duration: 70, yoyo: true });
        this.skipBeat();
      });
      this.nextBtn = { c: nb };
    } else this.nextBtn = roundButton(this, w / 2 - b / 2 - 12 * u, 0, b, "g_next", () => this.skipBeat(), 0xe8f5e9, 1);
    this.pauseBtn = roundButton(this, w / 2 - nbw - b / 2 - 22 * u, 0, b, this.paused ? "g_playg" : "g_pause", () => this.togglePause(), 0xe3f2fd, 1);
    const tw = w - b * 2 - nbw - 70 * u;
    this.captionBox = { tw, th: capH - 16 * u };
    this.captionText = label(this, -w / 2 + b + 26 * u, 0, "", 26 * u, "#263238", { wordWrap: { width: tw } }).setOrigin(0, 0.5);
    cap.add([replay.c, this.captionText, this.pauseBtn.c, this.nextBtn.c]);
    this.dots = this.add.container(W / 2, y + valance + 22 * u).setDepth(17);
  }

  private X(f: number) {
    return this.st.x + f * this.st.w;
  }

  private setCaption(s: string) {
    const t = this.captionText;
    if (!t) return;
    t.setText(s);
    let size = 26 * this.u;
    t.setFontSize(Math.round(size));
    while (t.height > this.captionBox.th && size > 12 * this.u) {
      size *= 0.92;
      t.setFontSize(Math.round(size));
    }
  }

  private drawDots() {
    const d = this.dots;
    if (!d || this.film) return;
    d.removeAll(true);
    const n = this.episode.beats.length, u = this.u;
    const sp = Math.min(18 * u, (this.st.w * 0.6) / n);
    for (let i = 0; i < n; i++) {
      const on = i <= this.beat;
      const cur = i === this.beat;
      d.add(this.add.circle((i - (n - 1) / 2) * sp, 0, (cur ? 7 : 5) * u, on ? 0xffca28 : 0xffffff, on ? 1 : 0.7).setStrokeStyle(2 * u, 0x6d4c41, 0.6));
    }
  }

  // ---------------- story state ----------------

  /** Where everyone is and how they feel after beat i (-1 = before the story starts). */
  private fold(i: number): State {
    const ep = this.episode;
    const s: State = { mood: { hero: null, pal: null, pal2: null }, x: { hero: 0.3, pal: 0.7, pal2: ep.pal2 ? 0.86 : 2 }, props: [], fallen: false, kicked: false };
    for (let k = 0; k <= i && k < ep.beats.length; k++) {
      const b = ep.beats[k];
      if (b.hero !== undefined) s.mood.hero = b.hero;
      if (b.pal !== undefined) s.mood.pal = b.pal;
      if (b.pal2 !== undefined) s.mood.pal2 = b.pal2;
      if (b.hx !== undefined) s.x.hero = b.hx;
      if (b.px !== undefined) s.x.pal = b.px;
      if (b.p2x !== undefined) s.x.pal2 = b.p2x;
      if (b.props) {
        s.props = b.props;
        s.fallen = false;
        s.kicked = false;
      }
      const acts = (b.act ?? "").split(" ");
      if (acts.includes("fall")) s.fallen = true;
      if (acts.includes("kick")) s.kicked = true;
    }
    return s;
  }

  private drawCast(s: State) {
    this.layer.removeAll(true);
    this.actors = {};
    this.propObjs = [];
    for (const p of s.props) this.addProp(p, s);
    const ep = this.episode;
    this.addActor("hero", heroKey("b"), s);
    this.addActor("pal", this.palKey(ep.pal), s);
    if (ep.pal2) this.addActor("pal2", this.palKey(ep.pal2), s);
    this.face(s);
  }

  /** Sam, the child friend, is drawn as the other explorer (the boy if you play the girl, and the other way round). */
  private palKey(pal: string) {
    if (pal !== "kid") return pal;
    return player()?.kind === "girl" ? "hero_b" : "girl_b";
  }

  private isKid(key: string) {
    return key.startsWith("hero_") || key.startsWith("girl_");
  }

  private addActor(who: Who, key: string, s: State) {
    const u = this.u, st = this.st;
    const c = this.add.container(this.X(s.x[who]), st.ground);
    const img = this.add.image(0, 0, key).setOrigin(0.5, 1);
    const k = st.actorH / 300;
    img.setScale(this.isKid(key) ? k * (who === "hero" ? 1 : 0.96) : k * (ANIMAL_SCALE[key] ?? 0.9));
    const shadow = this.add.ellipse(0, 0, img.displayWidth * 0.8, 12 * u, 0x33691e, 0.25);
    const bub = this.add.container(img.displayWidth * 0.34, -img.displayHeight - 6 * u);
    const r = Math.max(20 * u, st.actorH * 0.15);
    const bg = this.add.graphics();
    bg.fillStyle(0x000000, 0.12).fillCircle(0, 3 * u, r);
    bg.fillStyle(0xffffff, 1).fillCircle(0, 0, r);
    bg.fillTriangle(-r * 0.6, r * 0.6, -r * 0.1, r * 0.85, -r * 0.9, r * 1.25);
    const bubText = emoji(this, 0, 0, "", r * 1.25);
    bub.add([bg, bubText]);
    c.add([shadow, img, bub]);
    this.layer.add(c);
    const a = { c, img, bub, bubText, key };
    this.actors[who] = a;
    this.setMood(who, s.mood[who], false);
  }

  private setMood(who: Who, mood: Mood | null, animate = true) {
    const a = this.actors[who];
    if (!a) return;
    if (!mood) {
      a.bub.setVisible(false);
      return;
    }
    const same = a.bub.visible && a.bubText.text === MOOD_EMOJI[mood];
    a.bubText.setText(MOOD_EMOJI[mood]);
    a.bub.setVisible(true);
    if (animate && !same) {
      a.bub.setScale(0.2);
      this.tweens.add({ targets: a.bub, scale: 1, duration: 320, ease: "Back.out" });
    }
  }

  /** Turn everyone to face whoever they're talking to. */
  private face(s: State) {
    const hx = s.x.hero;
    const others = (["pal", "pal2"] as Who[]).filter((w) => this.actors[w] && s.x[w] > 0 && s.x[w] < 1);
    const target = others.length ? others.reduce((a, w) => a + s.x[w], 0) / others.length : hx + 1;
    const hero = this.actors.hero;
    hero?.img.setFlipX(target < hx);
    for (const w of ["pal", "pal2"] as Who[]) {
      const a = this.actors[w];
      if (!a) continue;
      const left = s.x[w] > hx; // should look left, toward the explorer
      a.img.setFlipX(FACES_LEFT.has(a.key) ? !left : left);
    }
    // Keep the feeling bubble over the head on the side they face.
    for (const w of ["hero", "pal", "pal2"] as Who[]) {
      const a = this.actors[w];
      if (a) a.bub.setX(Math.abs(a.bub.x) * (a.img.flipX ? -1 : 1));
    }
  }

  private addProp(p: Prop, s: State) {
    const st = this.st, u = this.u;
    const size = st.actorH * 0.5 * (p.s ?? 1);
    let x = this.X(p.x);
    const y = st.ground - (p.y ?? 0) * st.h;
    if (p.e === "tower") {
      const n = 10, bw = st.actorH * 0.3 * (p.s ?? 1), bh = st.actorH * 0.11 * (p.s ?? 1);
      const c = this.add.container(0, 0);
      const blocks: Phaser.GameObjects.Rectangle[] = [];
      for (let i = 0; i < n; i++) {
        const r = this.add.rectangle(x + ((i % 2) - 0.5) * 3 * u, y - bh / 2 - i * bh, bw, bh, BLOCK_COLORS[i % BLOCK_COLORS.length]).setStrokeStyle(3 * u, 0xffffff);
        if (s.fallen && p.fall) {
          const f = this.fallenBlock(i, x, bw, bh);
          r.setPosition(f.x, f.y).setAngle(f.a);
        }
        blocks.push(r);
        c.add(r);
      }
      this.layer.add(c);
      this.propObjs.push({ p, o: c, blocks });
      return;
    }
    if (p.e === "⚽" && s.kicked) {
      const target = s.props.find((q) => q.fall);
      if (target) x = this.X(target.x - 0.07);
    }
    const o = emoji(this, x, y, p.e, size).setOrigin(0.5, 0.9);
    if (s.fallen && p.fall) o.setAngle(80).setY(st.ground - size * 0.05);
    this.layer.add(o);
    this.propObjs.push({ p, o });
  }

  private fallenBlock(i: number, x: number, bw: number, bh: number) {
    const row = i % 3;
    return { x: x + (Math.floor(i / 3) - 1.5) * bw * 0.62 + (row - 1) * bw * 0.22, y: this.st.ground - bh / 2 - row * bh * 0.85, a: ((i * 53) % 50) - 25 };
  }

  // ---------------- playing the story ----------------

  private runBeat(i: number) {
    const tok = ++this.tok;
    this.mode = "play";
    this.rain?.destroy();
    this.rain = undefined;
    this.closeModal();
    for (const o of this.curtains) o.destroy();
    this.curtains = [];
    this.killLayerTweens(this.layer);
    if (i < 0) return this.intro(tok);
    const b = this.episode.beats[i];
    this.beat = i;
    const prev = this.fold(i - 1), cur = this.fold(i);
    this.drawCast(prev);
    this.drawDots();
    this.nextBtn?.c.setVisible(!b.choice);
    const text = this.t(b.say);
    this.setCaption(text);
    this.transition(prev, cur, b, tok);
    if (this.film) return this.filmCamera(cur, b);
    if (this.paused) return;
    // Only the 🔊 button reads aloud.
    const force = this.readNow;
    this.readNow = false;
    if (b.choice) {
      // Show the choices straight away while the question is read out (no waiting with nothing to tap).
      const ch = b.choice;
      speak(text, true, undefined, force);
      this.time.delayedCall(700, () => tok === this.tok && !this.paused && this.showChoice(ch));
      return;
    }
    speak(text, true, () => {
      if (tok !== this.tok) return;
      this.time.delayedCall(650, () => tok === this.tok && !this.paused && this.advance());
    }, force);
  }

  private intro(tok: number) {
    const st = this.st, u = this.u;
    this.drawCast(this.fold(-1));
    this.drawDots();
    this.nextBtn?.c.setVisible(true);
    // Closed curtains with the story's name, then they open.
    for (const side of [0, 1]) {
      const c = this.add.container(side ? st.x + st.w * 0.75 : st.x + st.w * 0.25, st.y + st.h / 2).setDepth(15.5);
      const g = this.add.graphics();
      g.fillStyle(0xc62828, 1).fillRect(-st.w / 4, -st.h / 2, st.w / 2, st.h);
      for (let k = 0; k < 6; k++) g.fillStyle(0x8e1515, 0.6).fillRect(-st.w / 4 + (st.w / 2) * (k / 6) + 4 * u, -st.h / 2, 5 * u, st.h);
      c.add(g);
      if (this.stageMask) c.setMask(this.stageMask);
      this.curtains.push(c);
    }
    const card = this.add.container(st.x + st.w / 2, st.y + st.h / 2).setDepth(18);
    const cw = Math.min(st.w * 0.8, 520 * u), ch = Math.min(st.h * 0.6, 220 * u);
    card.add(panel(this, cw, ch, 0xfff8e1, 0xffb300, u, 26));
    card.add(emoji(this, 0, -ch * 0.2, this.episode.icon, ch * 0.32));
    const tt = label(this, 0, ch * 0.12, this.episode.title, 34 * u, "#4a148c").setOrigin(0.5);
    if (tt.width > cw - 30 * u) tt.setScale((cw - 30 * u) / tt.width);
    card.add(tt);
    card.add(label(this, 0, ch * 0.32, `A story about: ${this.episode.skill}`, 20 * u, "#6a1b9a").setOrigin(0.5));
    this.curtains.push(card);
    card.setScale(0.6).setAlpha(0);
    this.tweens.add({ targets: card, scale: 1, alpha: 1, duration: 420, ease: "Back.out" });
    const name = playerName();
    const text = `Brave Heart Theater presents: ${this.episode.title}! Starring ${name || "you"}, and ${this.episode.palName}.`;
    this.setCaption(text);
    const curtainsOpen = () => {
      sfx.whoosh();
      this.tweens.add({ targets: card, alpha: 0, scale: 0.8, duration: 300 });
      this.curtains.slice(0, 2).forEach((c, side) => this.tweens.add({ targets: c, x: c.x + (side ? 1 : -1) * st.w * 0.5, duration: 1000, ease: "Cubic.inOut" }));
    };
    const open = () => {
      if (tok !== this.tok) return;
      curtainsOpen();
      this.time.delayedCall(1000, () => tok === this.tok && this.runBeat(0));
    };
    if (this.film) {
      this.filmOpen = curtainsOpen;
      return;
    }
    if (this.paused) return;
    speak(text, true, open);
  }

  private advance() {
    if (this.beat < this.episode.beats.length - 1) this.runBeat(this.beat + 1);
    else this.showEnd();
  }

  /** Next button (and tests): move on now. On a choice, tests pass `pickGood` to answer it. */
  skipBeat(pickGood = false) {
    if (this.mode === "choice" && pickGood) return this.answer(this.episode.beats[this.beat].choice!.options.findIndex((o) => o.good));
    if (this.mode !== "play") return;
    const b = this.episode.beats[this.beat];
    if (b?.choice) return;
    this.paused = false;
    this.pauseBtn?.img.setTexture("g_pause");
    sfx.pop();
    this.tok++;
    this.advance();
  }

  /** The 🔊 button: read this line aloud, or stop reading if it is already reading (the story carries on). */
  private replay() {
    if ("speechSynthesis" in window && (speechSynthesis.speaking || speechSynthesis.pending)) {
      speechSynthesis.cancel();
      return;
    }
    if (this.mode === "play") {
      this.paused = false;
      this.pauseBtn?.img.setTexture("g_pause");
      this.readNow = true;
      this.runBeat(this.beat);
    } else if (this.mode === "choice") {
      const ch = this.episode.beats[this.beat].choice!;
      speak(`${this.t(ch.ask)} ${ch.options.map((o, i) => `${["One", "Two", "Three", "Four"][i]}: ${this.t(o.t)}.`).join(" ")}`, true, undefined, true);
    }
  }

  private togglePause() {
    if (this.mode !== "play") return;
    this.paused = !this.paused;
    this.pauseBtn?.img.setTexture(this.paused ? "g_playg" : "g_pause");
    if (this.paused) {
      this.tok++;
      this.tweens.pauseAll();
      try {
        speechSynthesis.cancel();
      } catch {
        /* none */
      }
    } else {
      this.tweens.resumeAll();
      this.runBeat(this.beat);
    }
  }

  // ---------------- animation ----------------

  private transition(prev: State, cur: State, b: Beat, tok: number) {
    const st = this.st, u = this.u;
    const acts = (b.act ?? "").split(" ").filter(Boolean);
    const has = (a: string) => acts.includes(a);
    // New props fade in.
    if (b.props) {
      for (const po of this.propObjs) this.tweens.add({ targets: po.o, alpha: 0, duration: 300, onComplete: () => po.o.destroy() });
      this.propObjs = [];
      for (const p of b.props) this.addProp(p, { ...cur, fallen: false, kicked: false });
      for (const po of this.propObjs) {
        po.o.alpha = 0;
        this.tweens.add({ targets: po.o, alpha: 1, duration: 450, delay: 150 });
      }
    }
    // Moods.
    for (const w of ["hero", "pal", "pal2"] as Who[]) if (prev.mood[w] !== cur.mood[w]) this.setMood(w, cur.mood[w]);
    // Walking.
    const race = has("race");
    for (const w of ["hero", "pal", "pal2"] as Who[]) {
      const a = this.actors[w];
      if (!a || prev.x[w] === cur.x[w]) continue;
      const dist = Math.abs(cur.x[w] - prev.x[w]) * st.w;
      const speed = st.w * (race ? (w === "hero" ? 0.42 : 0.62) : 0.32);
      const dur = Phaser.Math.Clamp((dist / speed) * 1000, 500, 3200);
      a.img.setFlipX(FACES_LEFT.has(a.key) ? cur.x[w] > prev.x[w] : cur.x[w] < prev.x[w]);
      this.tweens.add({ targets: a.c, x: this.X(cur.x[w]), duration: dur, ease: race ? "Quad.in" : "Sine.inOut", onComplete: () => tok === this.tok && this.face(cur) });
      if (this.isKid(a.key)) {
        // Children walk with their two-step drawings.
        const base = a.key.split("_")[0];
        let step = false;
        const ev = this.time.addEvent({ delay: 140, repeat: Math.floor(dur / 140), callback: () => {
          if (!a.img.active) return;
          step = !step;
          a.img.setTexture(`${base}_${step ? "a" : "b"}`);
        } });
        this.time.delayedCall(dur + 20, () => {
          ev.remove();
          if (a.img.active) a.img.setTexture(`${base}_b`);
        });
      }
      this.tweens.add({ targets: a.img, y: -st.actorH * 0.06, duration: 150, yoyo: true, repeat: Math.max(0, Math.floor(dur / 300) - 1) });
      if (race) sfx.whoosh();
    }
    if (!acts.length) return;
    for (const act of acts) {
      const [kind, who = "hero"] = act.split(":") as [string, Who];
      const a = this.actors[who];
      switch (kind) {
        case "hop":
          if (a) {
            sfx.boing();
            this.tweens.add({ targets: a.c, y: st.ground - st.actorH * 0.28, duration: 220, yoyo: true, repeat: 1, ease: "Quad.out", delay: who === "pal" ? 150 : 0 });
          }
          break;
        case "angry":
          if (a) {
            this.shakeActor(a.c, 7);
            this.tweens.addCounter({ from: 0, to: 1, duration: 260, yoyo: true, repeat: 3, onUpdate: (tw) => a.img.setTint(Phaser.Display.Color.GetColor(255, Math.round(255 - 110 * tw.getValue()!), Math.round(255 - 110 * tw.getValue()!))), onComplete: () => a.img.clearTint() });
            this.floatEmoji("💢", a.c.x + st.actorH * 0.25, st.ground - a.img.displayHeight * 0.95, 0.35);
            this.floatEmoji("💨", a.c.x - st.actorH * 0.25, st.ground - a.img.displayHeight * 0.9, 0.3, 300);
          }
          break;
        case "shake":
          if (a) {
            this.shakeActor(a.c, 5);
            this.floatEmoji("😖", a.c.x + st.actorH * 0.3, st.ground - a.img.displayHeight, 0.25, 200);
          }
          break;
        case "breathe":
          if (a) {
            const sx = a.img.scaleX, sy = a.img.scaleY;
            this.tweens.add({ targets: a.img, scaleX: sx * 1.08, scaleY: sy * 1.08, duration: 1400, yoyo: true, repeat: 2, ease: "Sine.inOut", onComplete: () => a.img.setScale(sx, sy) });
            for (let k = 0; k < 3; k++) this.floatEmoji("🌬️", a.c.x + (a.img.flipX ? -1 : 1) * st.actorH * 0.35, st.ground - a.img.displayHeight * 0.75, 0.28, 1400 + k * 2800);
          }
          break;
        case "talk":
          if (a) {
            this.tweens.add({ targets: a.c, y: st.ground - 6 * u, duration: 160, yoyo: true, repeat: 4 });
            this.floatEmoji("💬", a.c.x + (a.img.flipX ? 1 : -1) * st.actorH * 0.3, st.ground - a.img.displayHeight - st.actorH * 0.05, 0.3);
          }
          break;
        case "nod":
          if (a) this.tweens.add({ targets: a.img, angle: 6, duration: 300, yoyo: true, repeat: 2 });
          break;
        case "cry":
          if (a) {
            for (let k = 0; k < 4; k++) {
              const d = emoji(this, a.c.x + (k % 2 ? 1 : -1) * st.actorH * 0.12, st.ground - a.img.displayHeight * 0.7, "💧", st.actorH * 0.14);
              this.layer.add(d);
              this.tweens.add({ targets: d, y: d.y + st.actorH * 0.4, alpha: 0, delay: k * 420, duration: 900, onComplete: () => d.destroy() });
            }
            const sy = a.img.scaleY;
            this.tweens.add({ targets: a.img, scaleY: sy * 0.94, duration: 500, yoyo: true, hold: 900 });
          }
          break;
        case "bump": {
          const pal = this.actors.pal;
          if (pal) {
            sfx.boing();
            this.tweens.add({ targets: pal.c, x: pal.c.x - st.w * 0.08, duration: 220, yoyo: true, ease: "Quad.in" });
          }
          break;
        }
        case "kick": {
          const ball = this.propObjs.find((po) => po.p.e === "⚽");
          const target = cur.props.find((q) => q.fall);
          if (ball && target) {
            sfx.pop();
            this.tweens.add({ targets: ball.o, x: this.X(target.x - 0.07), angle: 540, duration: 650, ease: "Sine.in" });
            this.tweens.add({ targets: ball.o, y: ball.o.y - st.actorH * 0.6, duration: 325, yoyo: true, ease: "Quad.out" });
          }
          break;
        }
        case "fall":
          this.time.delayedCall(has("bump") ? 260 : has("kick") ? 620 : 0, () => {
            if (tok !== this.tok) return;
            for (const po of this.propObjs) {
              if (!po.p.fall) continue;
              sfx.land();
              vibrate(30);
              if (po.blocks) {
                const bw = po.blocks[0].width, bh = po.blocks[0].height, x = this.X(po.p.x);
                po.blocks.forEach((r, i) => {
                  const f = this.fallenBlock(i, x, bw, bh);
                  this.tweens.add({ targets: r, x: f.x, y: f.y, angle: f.a, duration: 450 + i * 60, ease: "Bounce.out", delay: (9 - i) * 25 });
                });
              } else {
                this.tweens.add({ targets: po.o, angle: 80, y: st.ground - st.actorH * 0.03, duration: 380, ease: "Bounce.out" });
              }
              this.floatEmoji("💥", this.X(po.p.x), st.ground - st.actorH * 0.6, 0.4);
            }
          });
          break;
        case "race":
          break;
        case "rain": {
          const r = this.add.particles(0, 0, "drop", {
            x: { min: st.x, max: st.x + st.w }, y: st.y + st.valance, speedY: { min: 600 * DPR, max: 800 * DPR }, speedX: -40 * DPR,
            lifespan: ((st.ground - st.y) / (650 * DPR)) * 1000, quantity: 2, frequency: 30, scale: (DPR * 0.9) / 2, alpha: { start: 0.8, end: 0.4 },
          });
          this.layer.add(r);
          this.rain = r;
          break;
        }
        case "sun": {
          const s = emoji(this, st.x + st.w * 0.86, st.y + st.h * 0.5, "☀️", st.actorH * 0.5);
          this.layer.add(s);
          sfx.sparkle();
          this.tweens.add({ targets: s, y: st.y + st.valance + st.actorH * 0.4, duration: 1500, ease: "Sine.out" });
          this.tweens.add({ targets: s, angle: 360, duration: 9000, repeat: -1 });
          break;
        }
        case "hearts": {
          const hx = this.actors.hero?.c.x ?? this.X(0.5);
          const others = (["pal", "pal2"] as Who[]).map((w) => this.actors[w]?.c.x).filter((x): x is number => x !== undefined && x < st.x + st.w);
          const mid = others.length ? (hx + others.reduce((a, x) => a + x, 0) / others.length) / 2 : hx;
          for (let k = 0; k < 7; k++) this.floatEmoji(["❤️", "💖", "💕", "💛"][k % 4], mid + (k - 3) * st.actorH * 0.18, st.ground - st.actorH * 0.6, 0.22 + (k % 3) * 0.05, 200 + k * 260, st.actorH * 1.2);
          sfx.chime();
          break;
        }
        case "sparkle":
          this.time.delayedCall(300, () => {
            if (tok !== this.tok) return;
            sfx.sparkle();
            for (const w of ["hero", "pal", "pal2"] as Who[]) {
              const ac = this.actors[w];
              if (ac && ac.c.x < st.x + st.w) this.fx.explode(14, ac.c.x, st.ground - ac.img.displayHeight * 0.6);
            }
          });
          break;
        case "ring": {
          const clock = this.propObjs.find((po) => po.p.e === "⏰");
          if (clock) this.tweens.add({ targets: clock.o, angle: { from: -16, to: 16 }, duration: 70, yoyo: true, repeat: 10, onComplete: () => (clock.o.angle = 0) });
          for (let k = 0; k < 3; k++) this.time.delayedCall(k * 260, () => tok === this.tok && sfx.chime());
          break;
        }
      }
    }
  }

  /** Stop animations on everything in the stage (it is about to be redrawn). */
  private killLayerTweens(c: C) {
    c.each((o: Phaser.GameObjects.GameObject) => {
      this.tweens.killTweensOf(o);
      if (o instanceof Phaser.GameObjects.Container) this.killLayerTweens(o);
    });
  }

  private shakeActor(c: C, n: number) {
    const x = c.x;
    this.tweens.add({ targets: c, x: x + 7 * this.u, duration: 55, yoyo: true, repeat: n, onComplete: () => c.setX(x) });
  }

  private floatEmoji(e: string, x: number, y: number, size: number, delay = 0, rise = this.st.actorH * 0.5) {
    const o = emoji(this, x, y, e, this.st.actorH * size).setAlpha(0);
    this.layer.add(o);
    this.tweens.add({ targets: o, alpha: 1, duration: 200, delay });
    this.tweens.add({ targets: o, y: y - rise, duration: 1300, delay, ease: "Sine.out" });
    this.tweens.add({ targets: o, alpha: 0, duration: 400, delay: delay + 1000, onComplete: () => o.destroy() });
  }

  // ---------------- pop-up cards ----------------

  private closeModal() {
    this.modalC?.destroy();
    this.dim?.destroy();
    this.modalC = undefined;
    this.dim = undefined;
  }

  /** A card in the middle of the screen. `build` adds content from y = 0 down and returns the height used. */
  private modal(w: number, build: (c: C, w: number) => number, fillC = 0xfffdf5, edge = 0xab47bc) {
    this.closeModal();
    const u = this.u, pad = 22 * u;
    // The card sits at the bottom of the screen, so the stage stays in view above it. The top bar stays
    // usable (back and music), so a child is never stuck behind a pop-up.
    const top = 14 * u + 68 * u;
    this.dim = this.add.rectangle(0, top, this.W, this.H - top, 0x263238, 0.12).setOrigin(0).setDepth(40).setInteractive();
    const c = this.add.container(this.W / 2, 0).setDepth(41);
    const g = this.add.graphics();
    c.add(g);
    const h = build(c, w);
    g.fillStyle(0x000000, 0.15).fillRoundedRect(-w / 2, -pad + 7 * u, w, h + 2 * pad, 28 * u);
    g.fillStyle(fillC, 0.98).fillRoundedRect(-w / 2, -pad, w, h + 2 * pad, 28 * u);
    g.lineStyle(5 * u, edge, 1).strokeRoundedRect(-w / 2, -pad, w, h + 2 * pad, 28 * u);
    const total = h + 2 * pad;
    const k = Math.min(1, (this.H - top - 14 * u) / total);
    const y = this.H - 12 * u - total * k + pad * k;
    c.setScale(k).setY(y + 40 * u).setAlpha(0);
    this.tweens.add({ targets: c, alpha: 1, y, duration: 260, ease: "Cubic.out" });
    this.modalC = c;
    return c;
  }

  private modalWidth() {
    return Math.min(this.W - 28 * this.u, 640 * this.u);
  }

  private heading(c: C, y: number, text: string, w: number, size = 30, color = "#4a148c") {
    const t = label(this, 0, y, text, size * this.u, color, { wordWrap: { width: w - 40 * this.u }, align: "center" }).setOrigin(0.5, 0);
    c.add(t);
    return t.height;
  }

  private button(c: C, x: number, y: number, w: number, text: string, fillC: number, edge: number, onTap: () => void) {
    const u = this.u, h = 64 * u;
    const b = this.add.container(x, y + h / 2);
    const t = label(this, 0, 0, text, 26 * u, "#263238").setOrigin(0.5);
    if (t.width > w - 24 * u) t.setScale((w - 24 * u) / t.width);
    b.add([panel(this, w, h, fillC, edge, u, 32), t]).setSize(w, h).setInteractive({ useHandCursor: true });
    b.on("pointerdown", () => {
      vibrate(10);
      sfx.pop();
      onTap();
    });
    c.add(b);
    return b;
  }

  // ---------------- choices ----------------

  private showChoice(ch: Choice) {
    this.mode = "choice";
    this.tok++;
    const u = this.u;
    const ask = this.t(ch.ask);
    let locked = false;
    this.modal(this.modalWidth(), (c, w) => {
      let y = 0;
      y += this.heading(c, y, `🤔 ${ask}`, w) + 16 * u;
      const list = optionList(this, u, 0, y, w - 40 * u, ch.options.map((o) => this.t(o.t)), (i, item) => {
        if (locked || item.getData("tried")) return;
        const o = ch.options[i];
        track("ll_story_choice", { story: this.episode.id, good: o.good });
        if (o.good) {
          locked = true;
          this.answerGood(item, o.why);
        } else {
          item.setData("tried", true);
          this.wrongs++;
          sfx.tryAgain();
          wobble(this, item, u);
          item.add(emoji(this, item.width / 2 - 26 * u, 0, "✋", 28 * u));
          this.tweens.add({ targets: item, alpha: 0.55, duration: 300 });
          speak(`${this.t(o.why)} Try another choice.`);
        }
      });
      list.items.forEach((it) => c.add(it));
      return y + list.height;
    });
  }

  private answer(i: number) {
    const ch = this.episode.beats[this.beat].choice!;
    const item = this.modalC?.list.filter((o) => o instanceof Phaser.GameObjects.Container)[i] as C | undefined;
    if (item) this.answerGood(item, ch.options[i].why);
  }

  private answerGood(item: C, why: string) {
    const tok = ++this.tok;
    // Answered: the card stays up while the reason is said, then the story goes on.
    this.mode = "play";
    sfx.success();
    vibrate(30);
    item.add(emoji(this, item.width / 2 - 26 * this.u, 0, "✅", 28 * this.u));
    this.tweens.add({ targets: item, scale: 1.05, duration: 160, yoyo: true });
    const m = this.modalC;
    if (m) this.fx.explode(24, m.x + item.x * m.scale, m.y + item.y * m.scale);
    speak(this.t(why), true, () => {
      if (tok !== this.tok) return;
      this.closeModal();
      this.mode = "play";
      this.advance();
    });
  }

  // ---------------- lesson, practice, reward ----------------

  private showEnd() {
    this.mode = "end";
    track("ll_story_end", { story: this.episode.id, wrongChoices: this.wrongs });
    const tok = ++this.tok;
    const u = this.u, ep = this.episode;
    this.setCaption(ep.lessonSay);
    this.nextBtn?.c.setVisible(false);
    sfx.sparkle();
    this.modal(this.modalWidth(), (c, w) => {
      let y = 0;
      y += this.heading(c, y, "⭐ The End ⭐", w, 26, "#e65100") + 10 * u;
      y += this.heading(c, y, "Remember:", w, 22, "#607d8b") + 6 * u;
      y += this.heading(c, y, ep.lesson, w, 34, "#2e7d32") + 22 * u;
      this.button(c, 0, y, Math.min(w - 60 * u, 380 * u), `Let's practise: ${ep.practice.title} ▶`, 0xe8f5e9, 0x66bb6a, () => this.startPractice());
      return y + 64 * u;
    }, 0xfff8e1, 0xffb300);
    speak(`The end! Remember: ${ep.lessonSay}`, true, () => tok === this.tok && speak("Now let's practise! Tap the green button."));
  }

  private startPractice() {
    this.mode = "practice";
    this.tok++;
    const pr = this.episode.practice;
    this.setCaption(`Practice time: ${pr.title}`);
    this.nextBtn?.c.setVisible(false);
    if (pr.kind === "breathe") return this.breathe();
    if (pr.kind === "size") return this.sizeGame(this.sizeItems(), 0);
    if (pr.kind === "wait") return this.waitGame();
    if (pr.kind === "sort") return this.sortGame(Phaser.Utils.Array.Shuffle(pr.items.slice()).slice(0, 6), pr.bins, 0);
    if (pr.kind === "turtle") return this.turtleStop(pr.qs);
    return this.pickGame(pr.qs, 0);
  }

  /** Tests can finish the practice straight away. */
  finishPractice() {
    if (this.mode !== "practice") return;
    const n = 3 + (this.wrongs === 0 ? 1 : 0) + 1;
    const ep = this.episode;
    addStars(n, "Stories");
    save.played[`ep:${ep.id}`] = (save.played[`ep:${ep.id}`] ?? 0) + 1;
    track("ll_practice_done", { story: ep.id, practice: ep.practice.kind });
    persist();
    this.pill?.refresh();
    this.lastAward = n;
    this.conf.explode(120, this.W / 2, this.H * 0.3);
    sfx.success();
    vibrate(40);
    this.mode = "done";
    this.showDone(n);
  }

  private showDone(n: number) {
    this.tok++;
    this.setCaption(this.episode.lessonSay);
    this.nextBtn?.c.setVisible(false);
    const u = this.u, ep = this.episode;
    const name = playerName();
    const next = this.ep + 1 < EPISODES.length ? this.ep + 1 : -1;
    this.modal(this.modalWidth(), (c, w) => {
      let y = 0;
      y += this.heading(c, y, "🌟", w, 54) + 4 * u;
      y += this.heading(c, y, name ? `Great job, ${name}!` : "Great job!", w, 34, "#e65100") + 8 * u;
      y += this.heading(c, y, `+${n} ★  ·  ${ep.lesson}`, w, 22, "#2e7d32") + 22 * u;
      const bw = Math.min(w - 60 * u, 340 * u);
      if (next >= 0) {
        this.button(c, 0, y, bw, `Next: ${EPISODES[next].icon} ${EPISODES[next].title}`, 0xe3f2fd, 0x64b5f6, () => this.startEpisode(next));
        y += 64 * u + 14 * u;
      }
      this.button(c, 0, y, bw, "🎭 All stories", 0xf3e5f5, 0xba68c8, () => this.toMenu());
      return y + 64 * u;
    }, 0xfff8e1, 0xffb300);
    speak(`${name ? `Great job, ${name}!` : "Great job!"} You earned ${n} stars. ${next >= 0 ? "Watch the next story, or pick another one." : "You finished every story! Pick one to watch again."}`);
  }

  private breathe() {
    const u = this.u;
    const tok = this.tok;
    this.modal(this.modalWidth(), (c, w) => {
      let y = 0;
      y += this.heading(c, y, `🌬️ ${this.episode.practice.title}`, w, 28) + 6 * u;
      y += this.heading(c, y, "Press and hold the balloon while you breathe in. Let go and breathe out slowly. Do it 3 times.", w, 19, "#455a64") + 16 * u;
      const size = Math.min(200 * u, w * 0.45);
      const coach = new BreathCoach(this, 0, y + size * 0.62, size, u, () => {
        speak("Great breathing! Your body feels calm and strong. You can do this any time you feel upset.", true, () => tok === this.tok && this.finishPractice());
      });
      c.add(coach.c);
      return y + size * 1.24 + 70 * u;
    }, 0xe3f2fd, 0x64b5f6);
    speak("Let's practise calm breathing. Press and hold the balloon while you breathe in slowly. Then let go and breathe out. Let's do three.");
  }

  private sizeItems() {
    const little = Phaser.Utils.Array.Shuffle(SIZE_ITEMS.filter((s) => !s.big)).slice(0, 3);
    const big = Phaser.Utils.Array.Shuffle(SIZE_ITEMS.filter((s) => s.big)).slice(0, 2);
    return Phaser.Utils.Array.Shuffle([...little, ...big]);
  }

  private sizeGame(items: typeof SIZE_ITEMS, i: number) {
    if (i >= items.length) return this.finishPractice();
    const u = this.u, it = items[i];
    const tok = this.tok;
    let locked = false;
    this.modal(this.modalWidth(), (c, w) => {
      let y = 0;
      y += this.heading(c, y, "Big problem or little problem?", w, 26) + 4 * u;
      y += this.heading(c, y, `${i + 1} / ${items.length}`, w, 18, "#90a4ae") + 6 * u;
      const pic = emoji(this, 0, y + 46 * u, it.pic, 70 * u);
      c.add(pic);
      y += 100 * u;
      y += this.heading(c, y, it.t, w, 28, "#263238") + 20 * u;
      const bw = Math.min((w - 70 * u) / 2, 250 * u);
      const pick = (big: boolean, b: C) => {
        if (locked) return;
        if (big === it.big) {
          locked = true;
          sfx.success();
          this.tweens.add({ targets: b, scale: 1.08, duration: 150, yoyo: true });
          const say = it.big ? "Yes, that's a big problem. Stay calm, and get a grown-up to help right away." : "Yes! That's a little problem. Take a breath, then fix it or let it go.";
          speak(say, true, () => tok === this.tok && this.sizeGame(items, i + 1));
        } else {
          sfx.tryAgain();
          wobble(this, b, u);
          speak("Hmm, think again. Could you fix it yourself? Or do you need a grown-up right away?");
        }
      };
      const lb = this.button(c, -bw / 2 - 10 * u, y, bw, "🙂 Little problem", 0xe8f5e9, 0x66bb6a, () => pick(false, lb));
      const bb = this.button(c, bw / 2 + 10 * u, y, bw, "🚨 Big problem", 0xffebee, 0xef5350, () => pick(true, bb));
      return y + 64 * u;
    }, 0xfffdf5, 0x7986cb);
    speak(`${i === 0 ? "Is it a big problem, or a little problem? " : ""}${it.t}.`);
  }

  private waitGame() {
    const u = this.u, need = 5;
    const tok = this.tok;
    let green = false, got = 0, cycleId = 0;
    let light!: Phaser.GameObjects.Arc, word!: Phaser.GameObjects.Text;
    const dots: Phaser.GameObjects.Arc[] = [];
    const setLight = (g: boolean) => {
      green = g;
      light.setFillStyle(g ? 0x43a047 : 0xe53935);
      word.setText(g ? "GREEN! Tap now!" : "Red... wait...").setColor(g ? "#2e7d32" : "#c62828");
      if (g) sfx.pop();
    };
    const cycle = () => {
      const id = ++cycleId;
      setLight(false);
      this.time.delayedCall(Phaser.Math.Between(1500, 3200), () => {
        if (tok !== this.tok || id !== cycleId) return;
        setLight(true);
        this.time.delayedCall(1500, () => tok === this.tok && id === cycleId && cycle());
      });
    };
    this.modal(this.modalWidth(), (c, w) => {
      let y = 0;
      y += this.heading(c, y, "🚦 Red light, green light", w, 28) + 6 * u;
      y += this.heading(c, y, "Wait while the light is red. Tap GO only when it turns green!", w, 19, "#455a64") + 18 * u;
      const r = 46 * u;
      const box = this.add.graphics();
      box.fillStyle(0x37474f, 1).fillRoundedRect(-r - 12 * u, y, 2 * r + 24 * u, 2 * r + 24 * u, 22 * u);
      c.add(box);
      light = this.add.circle(0, y + 12 * u + r, r, 0xe53935).setStrokeStyle(4 * u, 0xffffff, 0.8);
      c.add(light);
      y += 2 * r + 24 * u + 12 * u;
      word = label(this, 0, y, "Red... wait...", 26 * u, "#c62828").setOrigin(0.5, 0);
      c.add(word);
      y += 46 * u;
      for (let i = 0; i < need; i++) {
        const d = this.add.circle((i - (need - 1) / 2) * 32 * u, y, 11 * u, 0xe0e0e0).setStrokeStyle(3 * u, 0xffffff);
        dots.push(d);
        c.add(d);
      }
      y += 30 * u;
      const go = this.button(c, 0, y, Math.min(w - 80 * u, 300 * u), "GO! 🏃", 0xfff59d, 0xfbc02d, () => {
        if (got >= need) return;
        if (green) {
          dots[got]?.setFillStyle(0x66bb6a);
          got++;
          sfx.chime();
          this.tweens.add({ targets: go, scale: 1.08, duration: 120, yoyo: true });
          if (got >= need) {
            cycleId++;
            word.setText("Super self-control!").setColor("#2e7d32");
            speak("Super self-control! You waited for green every time. Waiting is a superpower.", true, () => tok === this.tok && this.finishPractice());
          } else cycle();
        } else {
          sfx.tryAgain();
          wobble(this, go, u);
          speak("Whoa! Stop and wait for green.");
        }
      });
      return y + 64 * u;
    }, 0xfffdf5, 0x43a047);
    speak("Let's practise self-control! Wait while the light is red. Tap GO only when the light turns green.", true, () => tok === this.tok && cycle());
  }

  private pickGame(qs: PickQ[], i: number, title = this.episode.practice.title) {
    if (i >= qs.length) return this.finishPractice();
    const u = this.u, q = qs[i];
    const tok = this.tok;
    let locked = false;
    this.modal(this.modalWidth(), (c, w) => {
      let y = 0;
      y += this.heading(c, y, `${title}  ·  ${i + 1} / ${qs.length}`, w, 22, "#6a1b9a") + 6 * u;
      if (q.pic) {
        c.add(emoji(this, 0, y + 36 * u, q.pic, 56 * u));
        y += 80 * u;
      }
      y += this.heading(c, y, q.q, w, 26, "#263238") + 16 * u;
      const list = optionList(this, u, 0, y, w - 40 * u, q.options, (k, item) => {
        if (locked || item.getData("tried")) return;
        if (k === q.ok) {
          locked = true;
          sfx.success();
          item.add(emoji(this, item.width / 2 - 26 * u, 0, "✅", 28 * u));
          speak(q.why, true, () => tok === this.tok && this.pickGame(qs, i + 1, title));
        } else {
          item.setData("tried", true);
          sfx.tryAgain();
          wobble(this, item, u);
          this.tweens.add({ targets: item, alpha: 0.55, duration: 300 });
          speak("Hmm, is that the best choice? Try again.");
        }
      });
      list.items.forEach((it) => c.add(it));
      return y + list.height;
    }, 0xfffdf5, 0xab47bc);
    speak(q.q);
  }

  /** Tidy-up practice: one thing at a time, tap where it belongs. */
  private sortGame(items: SortItem[], bins: { e: string; name: string }[], i: number) {
    if (i >= items.length) {
      speak("All tidy! One small step at a time made the big job easy.", true);
      return this.finishPractice();
    }
    const u = this.u, it = items[i];
    const tok = this.tok;
    let locked = false;
    this.modal(this.modalWidth(), (c, w) => {
      let y = 0;
      y += this.heading(c, y, `🧹 ${this.episode.practice.title}  ·  ${i + 1} / ${items.length}`, w, 24) + 8 * u;
      const pic = emoji(this, 0, y + 50 * u, it.e, 80 * u);
      c.add(pic);
      this.tweens.add({ targets: pic, y: pic.y - 6 * u, duration: 700, yoyo: true, repeat: -1, ease: "Sine.inOut" });
      y += 108 * u;
      y += this.heading(c, y, `Where should the ${it.name} go?`, w, 26, "#263238") + 18 * u;
      const gap = 14 * u;
      const bw = Math.min((w - 40 * u - gap * (bins.length - 1)) / bins.length, 190 * u), bh = 118 * u;
      bins.forEach((bin, k) => {
        const bx = (k - (bins.length - 1) / 2) * (bw + gap);
        const b = this.add.container(bx, y + bh / 2);
        const txt = label(this, 0, bh * 0.28, bin.name, 22 * u, "#37474f").setOrigin(0.5);
        if (txt.width > bw - 14 * u) txt.setScale((bw - 14 * u) / txt.width);
        b.add([panel(this, bw, bh, [0xfff3e0, 0xe3f2fd, 0xf3e5f5][k % 3], [0xffb74d, 0x64b5f6, 0xba68c8][k % 3], u, 22), emoji(this, 0, -bh * 0.14, bin.e, 52 * u), txt]);
        b.setSize(bw, bh).setInteractive({ useHandCursor: true });
        b.on("pointerdown", () => {
          if (locked) return;
          vibrate(10);
          if (k === it.bin) {
            locked = true;
            sfx.success();
            this.tweens.killTweensOf(pic);
            this.tweens.add({ targets: pic, x: bx, y: y + bh * 0.3, scale: 0.4, duration: 420, ease: "Cubic.in" });
            this.tweens.add({ targets: b, scale: 1.08, duration: 140, yoyo: true, delay: 380 });
            this.time.delayedCall(820, () => tok === this.tok && this.sortGame(items, bins, i + 1));
          } else {
            sfx.tryAgain();
            wobble(this, b, u);
            speak(`Hmm, should the ${it.name} go in the ${bin.name.toLowerCase()}? Try another place.`);
          }
        });
        c.add(b);
      });
      return y + bh;
    }, 0xfffdf5, 0xffb74d);
    speak(i === 0 ? `Tidy-up time! Put each thing where it belongs. Where should the ${it.name} go?` : `Where should the ${it.name} go?`);
  }

  /** The turtle trick, step 1: stop. */
  private turtleStop(qs: PickQ[]) {
    const u = this.u;
    const tok = this.tok;
    let done = false;
    this.modal(this.modalWidth(), (c, w) => {
      let y = 0;
      y += this.heading(c, y, "🐢 The turtle trick  ·  Step 1 of 3", w, 24) + 6 * u;
      y += this.heading(c, y, "When anger starts to bubble, STOP. Freeze like a statue. Tap the stop sign!", w, 22, "#455a64") + 16 * u;
      const size = 120 * u;
      const b = this.add.container(0, y + size / 2);
      b.add([this.add.circle(0, 0, size / 2, 0xffffff, 0.6), emoji(this, 0, 0, "🛑", size * 0.8)]);
      b.setSize(size, size).setInteractive({ useHandCursor: true });
      this.tweens.add({ targets: b, scale: 1.08, duration: 600, yoyo: true, repeat: -1, ease: "Sine.inOut" });
      b.on("pointerdown", () => {
        if (done) return;
        done = true;
        vibrate(20);
        sfx.success();
        this.tweens.killTweensOf(b);
        this.tweens.add({ targets: b, scale: 1.3, alpha: 0, duration: 300 });
        speak("Stop! Great freezing.", true, () => tok === this.tok && this.turtleShell(qs));
      });
      c.add(b);
      return y + size + 10 * u;
    }, 0xffebee, 0xef5350);
    speak("Let's practise the turtle trick! Step one. When anger starts to bubble, stop! Freeze like a statue. Tap the stop sign.");
  }

  /** Step 2: tuck into your shell and take two slow breaths. */
  private turtleShell(qs: PickQ[]) {
    const u = this.u;
    const tok = this.tok;
    this.modal(this.modalWidth(), (c, w) => {
      let y = 0;
      y += this.heading(c, y, "🐢 Step 2 of 3: Tuck in and breathe", w, 24) + 6 * u;
      y += this.heading(c, y, "Hold the balloon while you breathe in. Let go and breathe out slowly. Two times.", w, 20, "#455a64") + 16 * u;
      const size = Math.min(180 * u, w * 0.42);
      const coach = new BreathCoach(this, 0, y + size * 0.62, size, u, () => {
        speak("Good breathing. Your body is calming down. Now, let's think.", true, () => tok === this.tok && this.pickGame(qs, 0, "🐢 Step 3: Think"));
      }, 2, 0xa5d6a7);
      c.add(coach.c);
      return y + size * 1.24 + 70 * u;
    }, 0xe8f5e9, 0x66bb6a);
    speak("Step two. Tuck into your shell like a turtle, and breathe. Press and hold the balloon while you breathe in, then let go and breathe out. Two times.");
  }
}
