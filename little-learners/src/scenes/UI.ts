import Phaser from "phaser";
import { BRAND_GREEN, COLOR_HEX, DPR, FONT, RES, controls, persist, playerName, save, vibrate, type ColorName, type Learnable } from "../config";
import { goHome, label, panel } from "../kit";
import { BreathCoach, emoji, optionList, wobble } from "../coach";
import { QuestManager, flowerInfo, type Quest } from "../learn";
import { track } from "../track";
import { rainSound, setMusic, setVoice, sfx, speak, unlockAudio } from "../audio";

type C = Phaser.GameObjects.Container;
const RAIN_SECONDS = 6;

/** Everything drawn on top of the world: title, star counter, quest card, buttons, word bubbles, rain and confetti. */
export class UI extends Phaser.Scene {
  private qm!: QuestManager;
  private u = 1;
  private started = false;
  private night = false;
  private raining = false;
  private hud!: C;
  private starText?: Phaser.GameObjects.Text;
  private starPill?: C;
  private panel?: C;
  private nightGlyph?: Phaser.GameObjects.Image;
  private bubble?: C;
  private confetti!: Phaser.GameObjects.Particles.ParticleEmitter;
  private rain?: Phaser.GameObjects.Particles.ParticleEmitter;
  private said = new WeakMap<object, number>();
  private held: Record<"left" | "right", number | null> = { left: null, right: null };
  private nextQuestTimer?: Phaser.Time.TimerEvent;
  /** The helping card (big explorers): choose a kind response, or teach a friend to breathe. */
  private help?: C;
  private helpDim?: Phaser.GameObjects.Rectangle;
  private hint?: C;
  private hintDir = 0;

  constructor() {
    super("UI");
  }

  create() {
    this.started = true;
    this.night = false;
    this.raining = false;
    this.bubble = undefined;
    this.panel = undefined;
    this.help = undefined;
    this.helpDim = undefined;
    this.hint = undefined;
    this.hintDir = 0;
    this.qm = new QuestManager(save.quests, { isNight: () => this.night }, save.age === "big");
    this.hud = this.add.container(0, 0).setDepth(10);
    this.confetti = this.add.particles(0, 0, "conf", {
      speed: { min: 300, max: 750 }, angle: { min: 200, max: 340 }, gravityY: 900, rotate: { min: 0, max: 360 },
      lifespan: 2200, scale: { min: 0.6, max: 1.1 }, tint: [0xef5350, 0xffca28, 0x66bb6a, 0x42a5f5, 0xab47bc, 0xf06292],
      emitting: false,
    }).setDepth(50);

    this.build();
    const onResize = () => this.build();
    this.scale.on("resize", onResize);

    this.input.on("pointerup", (p: Phaser.Input.Pointer) => this.release(p.id));
    this.input.keyboard?.on("keydown-ESC", () => goHome(this));

    const ev = this.game.events;
    const onJump = () => this.questEvent("jump");
    const onNight = (n: boolean) => {
      this.night = n;
      this.nightGlyph?.setTexture(n ? "g_sun" : "g_moon");
      this.questEvent(n ? "night" : "day", n ? "Good night! Look at the moon and the twinkly stars." : "Good morning, sunshine!");
    };
    ev.on("learn", this.onLearn, this);
    ev.on("star", this.onStar, this);
    ev.on("planted", this.onPlanted, this);
    ev.on("landedIsland", onJump);
    ev.on("night", onNight);
    const onDir = (d: number) => this.showHint(d);
    ev.on("moodDir", onDir);
    this.events.once("shutdown", () => {
      ev.off("moodDir", onDir);
      this.scale.off("resize", onResize);
      ev.off("learn", this.onLearn, this);
      ev.off("star", this.onStar, this);
      ev.off("planted", this.onPlanted, this);
      ev.off("landedIsland", onJump);
      ev.off("night", onNight);
      this.nextQuestTimer?.remove();
      controls.left = controls.right = controls.jump = false;
    });
    this.begin();
  }

  // ---------------- layout ----------------

  private build() {
    const w = this.scale.width, h = this.scale.height;
    this.cameras.main.setSize(w, h);
    this.u = DPR * Phaser.Math.Clamp(Math.min(w, h) / DPR / 520, 0.72, 1.25);
    this.hud.removeAll(true);
    this.panel = undefined;
    this.buildTopBar();
    this.buildControls();
    if (this.qm.quest && this.started) this.buildPanel(this.qm.quest);
    this.closeHelp();
    const d = this.hintDir;
    this.hintDir = 0;
    this.showHint(d);
  }

  private text(x: number, y: number, s: string, size: number, color = "#263238", extra: Phaser.Types.GameObjects.Text.TextStyle = {}) {
    return this.add.text(x, y, s, { fontFamily: FONT, fontSize: `${Math.round(size)}px`, color, fontStyle: "600", ...extra });
  }

  private button(x: number, y: number, size: number, glyph: string, onDown: (p: Phaser.Input.Pointer) => void, fill = 0xffffff, alpha = 0.95) {
    const c = this.add.container(x, y);
    const g = this.add.graphics();
    g.fillStyle(0x000000, 0.12).fillCircle(0, size * 0.06, size / 2);
    g.fillStyle(fill, alpha).fillCircle(0, 0, size / 2);
    g.lineStyle(Math.max(2, size * 0.04), 0xffffff, 0.9).strokeCircle(0, 0, size / 2 - size * 0.02);
    const img = this.add.image(0, 0, glyph);
    img.setScale((size * 0.56) / img.width);
    c.add([g, img]);
    c.setSize(size, size);
    c.setInteractive(new Phaser.Geom.Circle(size / 2, size / 2, size / 2), Phaser.Geom.Circle.Contains);
    c.on("pointerdown", (p: Phaser.Input.Pointer) => {
      this.tweens.add({ targets: c, scale: 0.88, duration: 70, yoyo: true });
      vibrate(8);
      onDown(p);
    });
    return { c, img };
  }

  private buildTopBar() {
    const u = this.u, m = 14 * u, w = this.scale.width;
    const home = this.button(m + 30 * u, m + 30 * u, 60 * u, "g_home", () => goHome(this));
    this.hud.add(home.c);
    // Star counter
    const pill = this.add.container(m + 72 * u, m);
    const pw = 128 * u, ph = 58 * u;
    const g = this.add.graphics();
    g.fillStyle(0x000000, 0.12).fillRoundedRect(0, 4 * u, pw, ph, ph / 2);
    g.fillStyle(0xffffff, 0.95).fillRoundedRect(0, 0, pw, ph, ph / 2);
    const star = this.add.image(ph / 2 + 2 * u, ph / 2, "star");
    star.setScale((ph * 0.9) / star.width);
    this.starText = this.text(ph + 6 * u, ph / 2, String(save.stars), 32 * u, "#e65100").setOrigin(0, 0.5);
    pill.add([g, star, this.starText]);
    this.starPill = pill;
    this.hud.add(pill);

    // Music, day/night, rain
    const b = 60 * u, gap = 10 * u;
    let x = w - m - b / 2;
    const y = m + b / 2;
    const rain = this.button(x, y, b, "g_rain", () => this.makeRain());
    x -= b + gap;
    const night = this.button(x, y, b, this.night ? "g_sun" : "g_moon", () => {
      sfx.whoosh();
      this.game.events.emit("toggleNight");
    });
    this.nightGlyph = night.img;
    x -= b + gap;
    const music = this.button(x, y, b, save.music ? "g_music" : "g_mute", () => {
      save.music = !save.music;
      persist();
      setMusic(save.music);
      music.img.setTexture(save.music ? "g_music" : "g_mute");
      sfx.pop();
    });
    x -= b + gap;
    const voice = this.button(x, y, b, save.voice ? "g_voice" : "g_novoice", () => {
      save.voice = !save.voice;
      persist();
      setVoice(save.voice);
      voice.img.setTexture(save.voice ? "g_voice" : "g_novoice");
      if (save.voice) speak("Voice is on. I will read to you.");
      else sfx.pop();
    });
    this.hud.add([rain.c, night.c, music.c, voice.c]);
  }

  private buildControls() {
    const u = this.u, m = 18 * u, w = this.scale.width, h = this.scale.height;
    const c = 92 * u;
    const y = h - m - c / 2;
    const left = this.button(m + c / 2, y, c, "g_left", (p) => this.hold("left", p), 0xffffff, 0.72);
    const right = this.button(m + c * 1.5 + 16 * u, y, c, "g_right", (p) => this.hold("right", p), 0xffffff, 0.72);
    const jump = this.button(w - m - c * 0.55, y, c * 1.1, "g_up", () => (controls.jump = true), 0xfff59d, 0.85);
    left.c.on("pointerout", (p: Phaser.Input.Pointer) => this.release(p.id));
    right.c.on("pointerout", (p: Phaser.Input.Pointer) => this.release(p.id));
    this.hud.add([left.c, right.c, jump.c]);
  }

  private hold(dir: "left" | "right", p: Phaser.Input.Pointer) {
    this.held[dir] = p.id;
    controls[dir] = true;
  }

  private release(id: number) {
    for (const d of ["left", "right"] as const) {
      if (this.held[d] === id) {
        this.held[d] = null;
        controls[d] = false;
      }
    }
  }

  private begin() {
    unlockAudio();
    setMusic(save.music);
    this.game.events.emit("start");
    this.hud.setAlpha(0);
    this.tweens.add({ targets: this.hud, alpha: 1, duration: 500 });
    const name = playerName();
    speak(
      save.quests > 0
        ? `Welcome back to the Magic Meadow${name ? `, ${name}` : ""}! Tap anything to hear its name.`
        : "Welcome to the Magic Meadow! Tap anything to hear its name. Use the arrows to walk, and jump up to the floating islands!",
    );
    this.nextQuestTimer = this.time.delayedCall(save.quests > 0 ? 3500 : 7000, () => this.nextQuest());
  }

  // ---------------- quests ----------------

  private nextQuest() {
    this.nextQuestTimer?.remove();
    this.closeHelp();
    const q = this.qm.next();
    this.buildPanel(q, true);
    this.game.events.emit("mood", this.qm.mood());
    speak(q.speech);
  }

  private buildPanel(q: Quest, animate = false) {
    this.panel?.destroy();
    const w = this.scale.width, u = this.u, m = 14 * u;
    const topBar = 60 * u;
    const narrow = w < 860 * DPR;
    const pw = narrow ? w - 2 * m : Math.min(640 * u, w - 2 * (m + 214 * u));
    const ph = 82 * u;
    const px = w / 2, py = narrow ? m + topBar + 12 * u + ph / 2 : m + ph / 2;
    const p = this.add.container(px, py);
    const g = this.add.graphics();
    g.fillStyle(0x000000, 0.12).fillRoundedRect(-pw / 2, -ph / 2 + 5 * u, pw, ph, 26 * u);
    g.fillStyle(0xfffdf5, 0.96).fillRoundedRect(-pw / 2, -ph / 2, pw, ph, 26 * u);
    g.lineStyle(4 * u, q.done ? 0x66bb6a : 0xffca28, 1).strokeRoundedRect(-pw / 2, -ph / 2, pw, ph, 26 * u);
    p.add(g);

    const sb = 54 * u;
    const speaker = this.button(-pw / 2 + sb / 2 + 12 * u, 0, sb, "g_speaker", () => speak(q.speech, true, undefined, true), 0xfff3c4, 1);
    const skip = this.button(pw / 2 - 22 * u - 10 * u, 0, 44 * u, "g_next", () => {
      sfx.whoosh();
      this.nextQuest();
    }, 0xeceff1, 1);
    p.add([speaker.c, skip.c]);

    // Progress: one dot per thing to find.
    const dots = this.add.container(pw / 2 - 66 * u, 0);
    if (q.need > 1) {
      for (let i = 0; i < q.need; i++) {
        const d = this.add.circle(-(q.need - 1 - i) * 22 * u, 0, 8 * u, i < q.got ? 0x66bb6a : 0xe0e0e0).setStrokeStyle(2 * u, 0xffffff);
        dots.add(d);
      }
    }
    p.add(dots);

    const textLeft = -pw / 2 + sb + 26 * u;
    const textRight = pw / 2 - 66 * u - (q.need > 1 ? q.need * 22 * u : 0) - 10 * u;
    const size = Math.min(30 * u, (textRight - textLeft) / 11);
    const label = this.text(textLeft, 0, q.text, size, "#37474f", { wordWrap: { width: textRight - textLeft } }).setOrigin(0, 0.5);
    // Long quests shrink to fit the card.
    for (let fs = size; label.height > ph - 10 * u && fs > 14 * u; ) {
      fs *= 0.9;
      label.setFontSize(Math.round(fs));
    }
    if (q.color) {
      const col = COLOR_HEX[q.color];
      label.setText(q.text).setColor("#37474f");
      const sw = this.add.circle(textRight - 2 * u, 0, 12 * u, Phaser.Display.Color.HexStringToColor(col).color).setStrokeStyle(3 * u, 0x90a4ae);
      p.add(sw);
    }
    if (q.letter) {
      const big = this.text(textRight - 6 * u, 0, q.letter, 52 * u, "#22b573", { stroke: "#ffffff", strokeThickness: 6 * u }).setOrigin(1, 0.5);
      p.add(big);
    }
    p.add(label);

    if (q.math && !q.done) this.buildMath(p, q, pw, ph);

    this.hud.add(p);
    this.panel = p;
    if (animate) {
      p.setScale(0.6).setAlpha(0);
      this.tweens.add({ targets: p, scale: 1, alpha: 1, duration: 380, ease: "Back.out" });
    }
  }

  private buildMath(p: C, q: Quest, pw: number, ph: number) {
    const u = this.u, m = q.math!;
    const row = this.add.container(0, ph / 2 + 56 * u);
    const g = this.add.graphics();
    const total = m.op === "+" ? m.a + m.b : m.op === "×" ? m.a * m.b : m.a;
    const items: Phaser.GameObjects.GameObject[] = [];
    // Big sums would be too many apples: show them as rows of apples (×) or as a number sentence.
    const drawn = total <= 12 || (m.op === "×" && m.a <= 5 && m.b <= 6);
    const as = drawn ? Math.min(46 * u, (pw * 0.9) / ((m.op === "×" ? m.b : total) + 2.5)) : 56 * u;
    let x = 0;
    if (!drawn || m.op === "×") {
      let w = 0, h = as;
      if (!drawn) {
        const t = this.text(0, 0, `${m.a} ${m.op === "-" ? "−" : m.op} ${m.b} = ?`, 48 * u, "#37474f").setOrigin(0.5);
        items.push(t);
        w = t.width;
      } else {
        // m.a rows of m.b apples.
        const s = Math.min(as, (110 * u) / m.a);
        for (let r = 0; r < m.a; r++)
          for (let c = 0; c < m.b; c++) {
            const ap = this.add.image((c - (m.b - 1) / 2) * s * 1.05, (r - (m.a - 1) / 2) * s * 1.02, "apple");
            ap.setScale(s / ap.width);
            items.push(ap);
          }
        w = m.b * s * 1.05;
        h = m.a * s * 1.02;
      }
      g.fillStyle(0xffffff, 0.85).fillRoundedRect(-w / 2 - 14 * u, -h / 2 - 10 * u, w + 28 * u, h + 20 * u, 20 * u);
      row.add([g, ...items]);
      row.y += (h - as) / 2;
      p.add(row);
      this.mathAnswers(p, q, ph / 2 + 56 * u + (h - as) + as / 2 + 30 * u + 35 * u);
      return;
    }
    const apple = (faded: boolean) => {
      const a = this.add.image(x, 0, "apple").setAlpha(faded ? 0.3 : 1);
      a.setScale(as / a.width);
      items.push(a);
      if (faded) {
        const cross = this.add.text(x, 0, "×", { fontFamily: FONT, fontSize: `${Math.round(as)}px`, color: "#c62828", fontStyle: "700" }).setOrigin(0.5);
        items.push(cross);
      }
      x += as * 1.05;
    };
    if (m.op === "+") {
      for (let i = 0; i < m.a; i++) apple(false);
      const plus = this.text(x + as * 0.1, 0, "+", as * 0.9, "#37474f").setOrigin(0.5);
      items.push(plus);
      x += as * 1.2;
      for (let i = 0; i < m.b; i++) apple(false);
    } else {
      for (let i = 0; i < m.a; i++) apple(i >= m.a - m.b);
    }
    const width = x - as * 0.05;
    for (const it of items) (it as unknown as { x: number }).x -= width / 2 - as / 2;
    g.fillStyle(0xffffff, 0.85).fillRoundedRect(-width / 2 - 14 * u, -as / 2 - 10 * u, width + 28 * u, as + 20 * u, 20 * u);
    row.add([g, ...items]);
    p.add(row);

    this.mathAnswers(p, q, ph / 2 + 56 * u + as / 2 + 30 * u + 35 * u);
  }

  private mathAnswers(p: C, q: Quest, y: number) {
    const u = this.u, m = q.math!;
    const ab = 70 * u;
    const answers = this.add.container(0, y);
    m.options.forEach((n, i) => {
      const cx = (i - 1) * (ab + 22 * u);
      const c = this.add.container(cx, 0);
      const bg = this.add.graphics();
      bg.fillStyle(0x000000, 0.12).fillCircle(0, 5 * u, ab / 2);
      bg.fillStyle([0x81d4fa, 0xffcc80, 0xce93d8][i], 1).fillCircle(0, 0, ab / 2);
      bg.lineStyle(4 * u, 0xffffff, 1).strokeCircle(0, 0, ab / 2 - 2 * u);
      const t = this.text(0, 0, String(n), 40 * u, "#263238").setOrigin(0.5);
      if (t.width > ab - 16 * u) t.setScale((ab - 16 * u) / t.width);
      c.add([bg, t]).setSize(ab, ab).setInteractive(new Phaser.Geom.Circle(ab / 2, ab / 2, ab / 2), Phaser.Geom.Circle.Contains);
      c.on("pointerdown", () => {
        vibrate(10);
        const r = this.qm.onAnswer(n);
        speak(r.say);
        if (r.ok) {
          this.tweens.add({ targets: c, scale: 1.25, duration: 200, yoyo: true });
          this.succeed();
        } else {
          sfx.tryAgain();
          this.tweens.add({ targets: c, x: cx + 10 * u, duration: 60, yoyo: true, repeat: 3 });
        }
      });
      answers.add(c);
    });
    p.add(answers);
  }

  private questEvent(kind: Parameters<QuestManager["onEvent"]>[0], fallback?: string) {
    if (!this.started) return;
    const r = this.qm.onEvent(kind);
    if (r !== null) {
      if (r) speak(r);
      if (this.qm.quest?.done) this.succeed();
      else if (this.qm.quest) this.buildPanel(this.qm.quest);
    } else if (fallback) speak(fallback);
  }

  private succeed() {
    const q = this.qm.quest;
    if (!q) return;
    save.quests++;
    track("ll_meadow_quest", { kind: q.kind, age: save.age });
    this.buildPanel(q);
    this.game.events.emit("mood", this.qm.mood());
    sfx.success();
    vibrate(40);
    this.confetti.explode(70, this.scale.width / 2, this.scale.height * 0.3);
    this.game.events.emit("cheer");
    // Three reward stars fly to the counter.
    for (let i = 0; i < 3; i++) {
      const s = this.add.image(this.panel!.x, this.panel!.y + 40 * this.u, "star").setDepth(60);
      s.setScale((44 * this.u) / s.width);
      this.tweens.add({
        targets: s, x: this.starPill!.x + 30 * this.u, y: this.starPill!.y + 29 * this.u, delay: 500 + i * 180, duration: 650, ease: "Cubic.in",
        onComplete: () => {
          s.destroy();
          this.addStars(1);
        },
      });
    }
    persist();
    this.nextQuestTimer?.remove();
    this.nextQuestTimer = this.time.delayedCall(4200, () => this.nextQuest());
  }

  private addStars(n: number) {
    save.stars += n;
    persist();
    this.starText?.setText(String(save.stars));
    sfx.chime();
    if (this.starPill) this.tweens.add({ targets: this.starPill, scale: 1.15, duration: 110, yoyo: true });
  }

  // ---------------- world events ----------------

  private onStar() {
    this.addStars(1);
    this.questEvent("star");
  }

  private onPlanted(color: ColorName, x?: number, y?: number) {
    if (x === undefined || y === undefined || !this.started) return;
    this.showBubble(flowerInfo(color), x, y);
    this.questEvent("plant", `A ${color} flower!`);
  }

  private onLearn(info: Learnable, obj: object, x: number, y: number) {
    if (!this.started) return;
    const name = playerName();
    if (info.kind === "hero" && name) {
      info = { ...info, name, lines: [`That's you, ${name}! Use the arrows to walk, and the up button to jump.`, `Hi ${name}! Let's explore the meadow!`, `${name} is a super explorer!`] };
    }
    if (this.qm.helpTarget(info)) {
      this.showBubble(info, x, y);
      this.openHelp();
      return;
    }
    const before = this.qm.quest?.got ?? 0;
    const r = this.qm.onLearn(info, obj);
    if (r !== null) {
      speak(r);
      const q = this.qm.quest!;
      if (q.done) this.succeed();
      else if (q.got > before) this.buildPanel(q);
      else sfx.tryAgain();
    } else {
      const n = this.said.get(obj) ?? 0;
      speak(info.lines[n % info.lines.length]);
      this.said.set(obj, n + 1);
    }
    this.showBubble(info, x, y);
  }

  // ---------------- helping friends (big explorers) ----------------

  private closeHelp() {
    this.help?.destroy();
    this.helpDim?.destroy();
    this.help = undefined;
    this.helpDim = undefined;
  }

  private openHelp() {
    const q = this.qm.quest;
    if (!q || q.done || this.help) return;
    const u = this.u, W = this.scale.width, H = this.scale.height;
    controls.left = controls.right = false;
    this.helpDim = this.add.rectangle(0, 0, W, H, 0x263238, 0.3).setOrigin(0).setDepth(40).setInteractive();
    const c = this.add.container(W / 2, 0).setDepth(41);
    const w = Math.min(W - 28 * u, 620 * u), pad = 22 * u;
    const bg = this.add.graphics();
    c.add(bg);
    let y = 0;
    const head = (text: string, size: number, color: string) => {
      const t = label(this, 0, y, text, size * u, color, { wordWrap: { width: w - 60 * u }, align: "center" }).setOrigin(0.5, 0);
      c.add(t);
      y += t.height + 10 * u;
    };
    const name = playerName();
    if (q.kind === "feel" && q.feel) {
      const f = q.feel;
      const emo = this.qm.mood()?.emoji ?? "";
      c.add(emoji(this, 0, y + 34 * u, emo, 56 * u));
      y += 76 * u;
      head(`The ${f.animal} ${f.why}.`, 24, "#455a64");
      head(name ? `What could you say, ${name}?` : "What could you say?", 28, "#4a148c");
      y += 4 * u;
      let locked = false;
      const list = optionList(this, u, 0, y, w - 40 * u, f.options.map((o) => o.t), (i, item) => {
        if (locked || item.getData("tried")) return;
        const o = f.options[i];
        if (o.good) {
          locked = true;
          item.add(emoji(this, item.width / 2 - 26 * u, 0, "✅", 28 * u));
          const thanks = this.qm.onHelped();
          speak(`${o.why} The ${f.animal} says: ${thanks}`);
          this.time.delayedCall(900, () => {
            this.closeHelp();
            this.succeed();
          });
        } else {
          item.setData("tried", true);
          sfx.tryAgain();
          wobble(this, item, u);
          this.tweens.add({ targets: item, alpha: 0.55, duration: 300 });
          speak(`${o.why} Try another way.`);
        }
      });
      list.items.forEach((it) => c.add(it));
      y += list.height;
      speak(`The ${f.animal} ${f.why}. What could you say to help?`);
    } else {
      c.add(emoji(this, 0, y + 34 * u, "🐉", 56 * u));
      y += 76 * u;
      head("Dragon breathing", 30, "#4a148c");
      head(`Show the ${q.target} how: hold the balloon and breathe in slowly, then let go and breathe out like a dragon. 3 times!`, 20, "#455a64");
      const size = Math.min(170 * u, w * 0.4);
      const coach = new BreathCoach(this, 0, y + size * 0.62, size, u, () => {
        const thanks = this.qm.onHelped();
        speak(thanks);
        this.time.delayedCall(1200, () => {
          this.closeHelp();
          this.succeed();
        });
      }, 3, 0xffab91);
      c.add(coach.c);
      y += size * 1.24 + 70 * u;
      speak(`The ${q.target} is so grumpy! Let's teach it dragon breathing. Hold the balloon while you breathe in slowly, then let go and blow out like a dragon.`);
    }
    // A small close button, in case they'd rather keep exploring.
    const close = this.add.container(w / 2 - 26 * u, -pad + 26 * u);
    const cg = this.add.graphics();
    cg.fillStyle(0xeceff1, 1).fillCircle(0, 0, 20 * u);
    close.add([cg, label(this, 0, 0, "✕", 22 * u, "#546e7a").setOrigin(0.5)]).setSize(40 * u, 40 * u).setInteractive({ useHandCursor: true });
    close.on("pointerdown", () => {
      sfx.pop();
      this.closeHelp();
    });
    c.add(close);
    const total = y + 2 * pad;
    bg.fillStyle(0x000000, 0.15).fillRoundedRect(-w / 2, -pad + 7 * u, w, total, 28 * u);
    bg.fillStyle(0xfffdf5, 0.98).fillRoundedRect(-w / 2, -pad, w, total, 28 * u);
    bg.lineStyle(5 * u, 0xf06292, 1).strokeRoundedRect(-w / 2, -pad, w, total, 28 * u);
    const k = Math.min(1, (H - 28 * u) / total);
    c.setScale(k).setY(H / 2 - (total * k) / 2 + pad * k);
    c.setAlpha(0);
    this.tweens.add({ targets: c, alpha: 1, duration: 220 });
    this.help = c;
  }

  /** An arrow at the side of the screen pointing to the friend who needs help. */
  private showHint(dir: number) {
    if (dir === this.hintDir) return;
    this.hintDir = dir;
    this.hint?.destroy();
    this.hint = undefined;
    const target = this.qm.mood();
    if (!dir || !target) return;
    const u = this.u, W = this.scale.width, H = this.scale.height;
    const c = this.add.container(dir < 0 ? 16 * u : W - 16 * u, H * 0.5).setDepth(12);
    const t = label(this, 0, 0, dir < 0 ? `👈 ${target.emoji} ${target.animal}` : `${target.animal} ${target.emoji} 👉`, 24 * u, "#ad1457").setOrigin(0.5);
    const bw = t.width + 28 * u, bh = 52 * u;
    t.setX(dir < 0 ? bw / 2 : -bw / 2);
    c.add([panel(this, bw, bh, 0xffffff, 0xf06292, u, 26).setX(dir < 0 ? bw / 2 : -bw / 2), t]);
    this.tweens.add({ targets: c, x: c.x + dir * 8 * u, duration: 500, yoyo: true, repeat: -1, ease: "Sine.inOut" });
    this.hint = c;
  }

  private showBubble(info: Learnable, x: number, y: number) {
    this.bubble?.destroy();
    const u = this.u, w = this.scale.width;
    const b = this.add.container(0, 0).setDepth(30);
    const name = this.text(0, 0, info.name, 40 * u, "#263238").setOrigin(0.5, 1);
    // The first letter glows green so early readers notice it.
    const first = this.text(0, 0, info.name[0], 40 * u, "#22b573").setOrigin(0, 1);
    const rest = this.text(0, 0, info.name.slice(1), 40 * u, "#263238").setOrigin(0, 1);
    const nameW = first.width + rest.width;
    first.setX(-nameW / 2);
    rest.setX(-nameW / 2 + first.width);
    name.destroy();
    let subText = "";
    let subColor = "#607d8b";
    if (info.sound) subText = `"${info.sound}!"`;
    else if (info.colors.length === 1) {
      subText = info.colors[0];
      subColor = info.colors[0] === "white" ? "#90a4ae" : COLOR_HEX[info.colors[0]];
    } else if (info.colors.length > 1) subText = info.colors.join(" · ");
    const sub = this.text(0, 6 * u, subText, 24 * u, subColor, info.colors[0] === "yellow" ? { stroke: "#8d6e00", strokeThickness: 1 } : {}).setOrigin(0.5, 0);
    const bw = Math.max(nameW, sub.width) + 44 * u;
    const bh = 40 * u + (subText ? sub.height + 10 * u : 0) + 16 * u;
    const top = -40 * u - 12 * u;
    const g = this.add.graphics();
    const edge = info.colors[0] && info.colors[0] !== "white" ? Phaser.Display.Color.HexStringToColor(COLOR_HEX[info.colors[0]]).color : BRAND_GREEN;
    g.fillStyle(0x000000, 0.12).fillRoundedRect(-bw / 2, top + 5 * u, bw, bh, 22 * u);
    g.fillStyle(0xffffff, 0.97).fillRoundedRect(-bw / 2, top, bw, bh, 22 * u);
    g.lineStyle(4 * u, edge, 1).strokeRoundedRect(-bw / 2, top, bw, bh, 22 * u);
    g.fillStyle(0xffffff, 0.97).fillTriangle(-12 * u, top + bh - 2 * u, 12 * u, top + bh - 2 * u, 0, top + bh + 16 * u);
    b.add([g, first, rest, sub]);
    const bx = Phaser.Math.Clamp(x, bw / 2 + 10 * u, w - bw / 2 - 10 * u);
    const by = Math.max(y - bh - 30 * u, -top + 10 * u + (this.panel ? this.panel.y + 60 * u : 0));
    b.setPosition(bx, Math.min(by, this.scale.height - bh - 140 * u));
    b.setScale(0.4).setAlpha(0);
    this.tweens.add({ targets: b, scale: 1, alpha: 1, duration: 260, ease: "Back.out" });
    this.tweens.add({ targets: b, alpha: 0, delay: 2600, duration: 400, onComplete: () => b.destroy() });
    this.bubble = b;
  }

  private makeRain() {
    if (this.raining) return;
    this.raining = true;
    const w = this.scale.width, h = this.scale.height;
    this.rain?.destroy();
    this.rain = this.add.particles(0, 0, "drop", {
      x: { min: -w * 0.1, max: w * 1.1 }, y: -30, speedY: { min: 900 * DPR, max: 1200 * DPR }, speedX: -80 * DPR,
      lifespan: (h / (900 * DPR)) * 1000 + 200, quantity: 3, frequency: 16, scale: (DPR * 1.1) / RES, alpha: { start: 0.8, end: 0.5 },
    }).setDepth(5);
    rainSound(RAIN_SECONDS);
    this.game.events.emit("rain", RAIN_SECONDS);
    this.questEvent("rain", "Pitter patter! Rain is falling on the meadow.");
    this.time.delayedCall(RAIN_SECONDS * 1000 - 800, () => this.rain?.stop());
    this.time.delayedCall(RAIN_SECONDS * 1000 + 1500, () => {
      this.rain?.destroy();
      this.rain = undefined;
      this.raining = false;
      if (this.started) speak("Look! New flowers and a rainbow!", false);
    });
  }
}


