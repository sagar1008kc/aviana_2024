import Phaser from "phaser";
import { AGE_LABEL, DPR, FONT, awardCount, cleanName, heroKey, persist, playerName, progressOf, save, vibrate, type Age } from "../config";
import { setMusic, sfx, speak, unlockAudio } from "../audio";
import { backdrop, clearScene, label, panel, roundButton, starPill, unit } from "../kit";
import { EPISODES } from "../stories";
import { playing, stopPlaying, track } from "../track";
import { isClueOpen, isClueRoute, openClueClub } from "../clue/app";
import { ClueProgress } from "../clue/progress";
import { LEVELS } from "../clue/levels";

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
  /** Only for big explorers (6–10). */
  bigOnly?: boolean;
}

const GAMES: GameCard[] = [
  { key: "Meadow", name: "Magic Meadow", sub: "Explore & discover", bigSub: "Explore & help friends", say: "Magic Meadow! Let's explore.", icon: "hero_b", color: 0xe8f5e9, edge: 0x66bb6a },
  { key: "Stories", name: "Brave Heart Theater", sub: "Feelings & good choices", say: "Brave Heart Theater! Let's watch a story.", icon: "ic_theater", color: 0xfce4ec, edge: 0xf06292, bigOnly: true },
  { key: "Clue", name: "Clue Club", sub: "Detective riddles", bigSub: "Listen, look, catch the culprit", say: "Clue Club! Twenty picture mysteries. Listen to the suspects, find the clue, and catch the culprit.", icon: "ic_clue", color: 0xe3f2fd, edge: 0x1e88e5, bigOnly: true },
  { key: "Bubbles", name: "Bubble Letters", sub: "Letters & numbers", bigSub: "Words, rhymes & numbers", say: "Bubble pop! Pop the right bubbles.", icon: "bubble", iconText: "Aa", color: 0xe1f5fe, edge: 0x4fc3f7 },
  { key: "Orchard", name: "Apple Orchard", sub: "Counting & adding", bigSub: "Math: + − × ÷", say: "Apple Orchard! Let's do apple math.", icon: "apple", color: 0xffebee, edge: 0xef5350 },
  { key: "Memory", name: "Memory Match", sub: "Find the pairs", bigSub: "Words, sums & pairs", say: "Memory Match! Find the pairs.", icon: "goat", color: 0xfff8e1, edge: 0xffca28 },
  { key: "Spell", name: "Spell It", sub: "Build words", bigSub: "Spelling & riddles", say: "Spell It! Let's build words.", icon: "", iconText: "ABC", color: 0xf3e5f5, edge: 0xab47bc },
  { key: "Patterns", name: "Shape Patterns", sub: "Shapes & colors", bigSub: "Patterns & sequences", say: "Shape Patterns! What comes next?", icon: "ic_shapes", color: 0xe8eaf6, edge: 0x7986cb },
  { key: "Clock", name: "Tick Tock Time", sub: "Tell the time", bigSub: "Time & minutes", say: "Tick tock! Let's tell the time.", icon: "ic_clock", color: 0xe0f2f1, edge: 0x26a69a },
];

let greeted = false;
/**
 * The age is chosen first every time Little Learners opens. Big explorers then pick who they are (boy or girl)
 * and type their name, once; after that, coming home goes straight to the games.
 */
type Stage = "age" | "player" | "games";
let stage: Stage = "age";
let pendingKind: "boy" | "girl" | null = null;
let pendingName = "";
/** The name box is a real text field over the canvas, so phones show their keyboard. */
let nameInput: HTMLInputElement | null = null;
/** While the name box has the keyboard open, the step shows a compact layout at the top of the screen. */
let typing = false;
/** Phones and tablets (iPads report a Mac browser, but they have touch points). Computers keep the full layout. */
const TOUCH = navigator.maxTouchPoints > 0 || window.matchMedia?.("(pointer: coarse)").matches;
/**
 * iPhones and iPads slide the whole page up when the keyboard opens. While typing, keep it where it is
 * (the box is already near the top, above the keyboard).
 */
function pinPage() {
  if (typing && (window.scrollY || document.documentElement.scrollTop || document.body.scrollTop)) {
    window.scrollTo(0, 0);
    document.documentElement.scrollTop = document.body.scrollTop = 0;
  }
}
window.addEventListener("scroll", pinPage, { passive: true });
window.visualViewport?.addEventListener("scroll", pinPage);
window.visualViewport?.addEventListener("resize", pinPage);

function removeNameInput() {
  const el = nameInput;
  nameInput = null;
  typing = false;
  el?.remove();
}

const ASK_AGE = "How old are you? Tap Little for ages three to five, or Big for ages six to ten.";
const ASK_PLAYER = "Who are you? Tap the boy or the girl, then type your name.";

/** The home screen: first pick an age, then pick a game. */
export class Hub extends Phaser.Scene {
  private u = 1;
  private leaving = false;

  constructor() {
    super("Hub");
  }

  create() {
    this.leaving = false;
    // Ignore taps for a moment after arriving, so a double tap in a game doesn't also press something here.
    this.input.enabled = false;
    window.setTimeout(() => this.sys.isActive() && (this.input.enabled = true), 500);
    stopPlaying(); // back at the hub: send the time spent in the last game
    this.build();
    // A direct link or a refresh on /little-learners/#clue-club… opens Clue Club straight away.
    if (isClueRoute()) this.openClue("direct");
    // A Clue Club link typed or pasted while Little Learners is open.
    const onHash = () => isClueRoute() && !isClueOpen() && this.sys.isActive() && this.openClue("navigated");
    window.addEventListener("hashchange", onHash);
    this.events.once("shutdown", () => window.removeEventListener("hashchange", onHash));
    // While Clue Club covers the screen the games stay as they are (rebuilding them there only costs memory).
    const onResize = () => !isClueOpen() && this.build();
    this.scale.on("resize", onResize);
    this.events.once("shutdown", () => {
      this.scale.off("resize", onResize);
      removeNameInput();
    });
    this.input.on("pointerdown", () => {
      // A tap anywhere on the game while typing closes the keyboard (the game would otherwise keep the focus in the box).
      if (typing) nameInput?.blur();
      this.wake();
    });
  }

  /** The first touch unlocks sound, starts the music and says hello. */
  private wake() {
    unlockAudio();
    if (greeted) return;
    greeted = true;
    setMusic(save.music);
    const name = playerName();
    speak(stage === "games" ? `Welcome to Little Learners${name ? `, ${name}` : ""}! Pick a game to play.` : stage === "player" ? ASK_PLAYER : `Welcome to Little Learners! ${ASK_AGE}`);
  }

  private build() {
    this.tweens.killAll();
    clearScene(this);
    const W = this.scale.width, H = this.scale.height;
    this.cameras.main.setSize(W, H);
    const u = (this.u = unit(this));
    const m = 14 * u;
    const grassTop = backdrop(this, u);

    // Top row: back to Avianaa, music, logo, stars
    // Leaving Little Learners takes two taps, so a child can't leave (and lose their place) by accident.
    let armed = false;
    const back = roundButton(this, m + 30 * u, m + 30 * u, 60 * u, "g_home", () => {
      if (!armed) {
        armed = true;
        sfx.pop();
        speak("Tap the house again to leave Little Learners.");
        const tip = label(this, m, m + 70 * u, "Tap again to leave", 18 * u, "#ffffff", { backgroundColor: "#37474f", padding: { x: 10 * u, y: 6 * u } }).setDepth(40);
        this.time.delayedCall(2600, () => {
          armed = false;
          tip.destroy();
        });
        return;
      }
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
    // Fit between the two buttons on the left and the star pill on the right; on narrow phones
    // there isn't room, so the logo sits just under the buttons instead.
    const room = W - 2 * (m + Math.max(pill.w, 130 * u) + 20 * u);
    if (room >= 150 * u) logo.setScale(Math.min(200 * u, room) / logo.width);
    else {
      logo.setScale(Math.min(180 * u, W - 2 * m) / logo.width);
      logo.setY(m + 64 * u + logo.displayHeight / 2);
    }
    const tag = label(this, W / 2, logo.y + logo.displayHeight / 2 + 4 * u, "Little Learners · Ages 3–10", 20 * u, "#2e7d32").setOrigin(0.5, 0);
    back.c.setDepth(5);
    music.c.setDepth(5);
    pill.c.setDepth(5);

    // While typing a name on a phone or tablet the logo steps aside, to leave the most room above the keyboard.
    if (typing && stage === "player") {
      logo.setVisible(false);
      tag.setVisible(false);
    }
    const top = typing && stage === "player" ? m + 64 * u : tag.y + tag.height + 14 * u;
    if (stage !== "player") removeNameInput();
    if (stage === "age") this.agePicker(top, grassTop + 26 * u);
    else if (stage === "player") this.playerPicker(top, grassTop + 26 * u);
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
        const pair = o.age === "big"; // two explorers side by side need a little more room
        img.setScale(Math.min((ch * (pair ? 0.62 : 0.72)) / img.height, (cw * (pair ? 0.2 : 0.3)) / img.width)).setX(-cw / 2 + cw * (pair ? 0.21 : 0.2));
        c.add(img);
        const tx = -cw / 2 + cw * (pair ? 0.44 : 0.4);
        const ns = pair ? Math.min(nameSize, (cw * 0.52) / 6.6) : nameSize;
        c.add(label(this, tx, -ns * 0.55, o.name, ns, "#263238").setOrigin(0, 0.5));
        c.add(label(this, tx, ns * 0.75, o.ages, ns * 0.8, "#e65100").setOrigin(0, 0.5));
      }
      if (o.age === "big") {
        // Big explorers can play as the boy or the girl, so show them both.
        const buddy = this.add.image(img.x, img.y, "girl_jump").setScale(img.scale);
        const dx = img.displayWidth * 0.36;
        img.setX(img.x - dx);
        buddy.setX(buddy.x + dx);
        c.add(buddy);
        this.tweens.add({ targets: buddy, y: buddy.y - 6 * u, duration: 1150, yoyo: true, repeat: -1, ease: "Sine.inOut" });
      }
      this.tweens.add({ targets: img, y: img.y - 6 * u, duration: 1000 + i * 250, yoyo: true, repeat: -1, ease: "Sine.inOut" });
      c.setSize(cw, ch).setInteractive({ useHandCursor: true });
      c.on("pointerdown", () => {
        unlockAudio();
        if (!greeted) {
          greeted = true;
          setMusic(save.music);
        }
        save.age = o.age;
        persist();
        track("ll_age", { age: o.age });
        sfx.chime();
        vibrate(12);
        if (o.age === "big" && !save.player) {
          stage = "player";
          pendingKind = null;
          pendingName = "";
          speak(`${o.say} ${ASK_PLAYER}`);
        } else {
          stage = "games";
          const name = playerName();
          speak(`${o.say}${name ? ` Hi ${name}!` : ""} Pick a game to play.`);
        }
        this.tweens.add({ targets: c, scale: 1.08, duration: 140, yoyo: true, onComplete: () => this.build() });
      });
    });
  }

  /** A round portrait: the girl from her picture, the boy from his drawing. */
  private avatar(kind: "boy" | "girl", x: number, y: number, size: number) {
    const c = this.add.container(x, y);
    const g = this.add.graphics();
    g.fillStyle(kind === "girl" ? 0xede7f6 : 0xe8f5e9, 1).fillCircle(0, 0, size / 2);
    c.add(g);
    if (kind === "girl" && this.textures.exists("girlAvatar")) {
      const img = this.add.image(0, 0, "girlAvatar");
      img.setScale(size / img.width);
      c.add(img);
    } else {
      const key = kind === "girl" ? "girl_b" : "hero_b";
      const img = this.add.image(0, 0, key);
      // Just the head: the top half of the drawing.
      img.setCrop(0, 0, img.width, img.height * 0.46).setOrigin(0.5, 0.23);
      img.setScale((size * 0.92) / img.width);
      c.add(img);
    }
    return c;
  }

  // ---------- step 1b (big explorers): who are you? ----------

  private playerPicker(top: number, bottom: number) {
    const u = this.u, W = this.scale.width, H = this.scale.height;
    const m = 14 * u;
    if (typing) return this.typingStep(top);
    const availH = Math.min(bottom, H - 30 * u) - top;
    const titleSize = Math.min(38 * u, W / 14);
    const gap = 18 * u;
    const cw = Math.min(220 * u, (W - 2 * m - gap) / 2);
    const fieldH = 60 * u, btnH = 64 * u;
    // The cards get whatever height is left, so the name box and "Let's play!" always fit (short laptop screens too).
    const rest = titleSize * 1.4 + 10 * u + 26 * u + 30 * u + fieldH + 22 * u + btnH;
    const ch = Math.max(90 * u, Math.min(cw * 1.1, availH * 0.5, availH - rest));
    const blockH = rest + ch;
    let y = top + Math.max(0, (availH - blockH) / 2);

    const title = label(this, W / 2, y, "Who are you?", titleSize, "#37474f", { stroke: "#ffffff", strokeThickness: 8 * u }).setOrigin(0.5, 0).setDepth(6);
    this.tweens.add({ targets: title, scale: 1.05, duration: 900, yoyo: true, repeat: -1, ease: "Sine.inOut" });
    y += titleSize * 1.4 + 10 * u;

    (["boy", "girl"] as const).forEach((kind, i) => {
      const on = pendingKind === kind;
      const x = W / 2 + (i - 0.5) * (cw + gap);
      const c = this.add.container(x, y + ch / 2).setDepth(6);
      c.add(panel(this, cw, ch, on ? (kind === "girl" ? 0xf3e5f5 : 0xe8f5e9) : 0xffffff, on ? 0x22b573 : 0xcfd8dc, u, 28));
      const avSize = Math.min(cw * 0.72, ch * 0.66);
      c.add(this.avatar(kind, 0, -ch / 2 + 14 * u + avSize / 2, avSize));
      c.add(label(this, 0, ch / 2 - 16 * u, kind === "girl" ? "Girl" : "Boy", Math.min(30 * u, cw / 5), "#263238").setOrigin(0.5, 1));
      if (on) {
        const tick = this.add.image(cw / 2 - 22 * u, -ch / 2 + 22 * u, "g_check");
        tick.setScale((36 * u) / tick.width);
        c.add(tick);
      }
      c.setSize(cw, ch).setInteractive({ useHandCursor: true });
      c.on("pointerdown", () => {
        pendingKind = kind;
        sfx.pop();
        vibrate(10);
        speak(kind === "girl" ? "You picked the girl explorer! Now type your name." : "You picked the boy explorer! Now type your name.");
        this.build();
      });
    });
    y += ch + 26 * u;

    label(this, W / 2, y, "What's your name?", Math.min(26 * u, W / 16), "#37474f", { stroke: "#ffffff", strokeThickness: 6 * u }).setOrigin(0.5, 0.5).setDepth(6);
    y += 30 * u;
    const fw = Math.min(360 * u, W - 2 * m);
    this.placeNameInput(W / 2 - fw / 2, y, fw, fieldH);
    y += fieldH + 22 * u;

    this.playButton(W / 2, y + btnH / 2, Math.min(280 * u, W - 2 * m), btnH);
  }

  private playButton(x: number, y: number, bw: number, btnH: number) {
    const u = this.u;
    const go = this.add.container(x, y).setDepth(6);
    const g = this.add.graphics();
    const ready = !!pendingKind;
    g.fillStyle(0x000000, 0.14).fillRoundedRect(-bw / 2, -btnH / 2 + 5 * u, bw, btnH, btnH / 2);
    g.fillStyle(ready ? 0x22b573 : 0xb0bec5, 1).fillRoundedRect(-bw / 2, -btnH / 2, bw, btnH, btnH / 2);
    const t = label(this, 0, 0, "Let's play!", 30 * u, "#ffffff").setOrigin(0.5);
    if (t.width > bw - 20 * u) t.setScale((bw - 20 * u) / t.width);
    go.add([g, t]);
    go.setSize(bw, btnH).setInteractive({ useHandCursor: true });
    go.on("pointerdown", () => this.savePlayer());
  }

  /**
   * The name step while the keyboard is open: just the question, the box and "Let's play!", near the top of the
   * screen so the keyboard never covers them and the phone has no reason to scroll the page.
   */
  private typingStep(top: number) {
    const u = this.u, W = this.scale.width, m = 14 * u;
    const fieldH = 60 * u, btnH = 64 * u;
    let y = top + 4 * u;
    const titleSize = Math.min(30 * u, W / 15);
    const t = label(this, W / 2, y + titleSize * 0.7, "What's your name?", titleSize, "#37474f", { stroke: "#ffffff", strokeThickness: 6 * u }).setOrigin(0.5).setDepth(6);
    if (pendingKind) {
      const av = titleSize * 1.6;
      this.avatar(pendingKind, W / 2 - t.width / 2 - av / 2 - 10 * u, t.y, av).setDepth(6);
    }
    y += titleSize * 1.4 + 12 * u;
    const wide = W > 700 * DPR;
    if (wide) {
      // Side by side on wide screens (phones turned sideways have little room above the keyboard).
      const bw = Math.min(220 * u, W * 0.3);
      const fw = Math.min(360 * u, W - 2 * m - bw - 16 * u);
      const x0 = W / 2 - (fw + 16 * u + bw) / 2;
      this.placeNameInput(x0, y, fw, fieldH);
      this.playButton(x0 + fw + 16 * u + bw / 2, y + fieldH / 2, bw, Math.min(btnH, fieldH + 4 * u));
    } else {
      const fw = Math.min(360 * u, W - 2 * m);
      this.placeNameInput(W / 2 - fw / 2, y, fw, fieldH);
      y += fieldH + 18 * u;
      this.playButton(W / 2, y + btnH / 2, Math.min(280 * u, W - 2 * m), btnH);
    }
  }

  private placeNameInput(x: number, y: number, w: number, h: number) {
    if (!nameInput) {
      const el = document.createElement("input");
      el.type = "text";
      el.maxLength = 14;
      el.autocomplete = "off";
      el.spellcheck = false;
      el.setAttribute("autocapitalize", "words");
      el.setAttribute("enterkeyhint", "go");
      el.setAttribute("aria-label", "Your name");
      el.placeholder = "Type your name";
      el.value = pendingName;
      Object.assign(el.style, {
        position: "fixed", zIndex: "5", boxSizing: "border-box", border: "4px solid #ffca28", borderRadius: "999px",
        background: "#fffdf5", color: "#263238", textAlign: "center", outline: "none", padding: "0 16px",
        fontFamily: FONT, fontWeight: "600", userSelect: "text", webkitUserSelect: "text", touchAction: "manipulation",
        boxShadow: "0 4px 0 rgba(0,0,0,.12)",
      } as Partial<CSSStyleDeclaration>);
      // Keep typing and taps inside the box away from the game. Phaser also listens for touches on the whole
      // window, so without this a tap on the box counts as a tap on the game behind it (e.g. "Let's play!").
      for (const ev of ["keydown", "keyup", "keypress", "touchstart", "touchmove", "touchend", "touchcancel", "pointerdown", "pointerup", "mousedown", "mouseup", "click"]) {
        el.addEventListener(ev, (e) => e.stopPropagation());
      }
      el.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
          el.blur();
          this.savePlayer();
        }
      });
      el.addEventListener("input", () => (pendingName = el.value));
      // On phones and tablets, move the box to the top BEFORE it takes the focus. Otherwise Safari (iPad above all)
      // scrolls the page to where the box was, and the box then ends up off the top of the screen.
      el.addEventListener("touchstart", (e) => {
        if (document.activeElement === el || nameInput !== el || stage !== "player") return;
        e.preventDefault();
        if (!typing) {
          typing = true;
          this.build();
        }
      }, { passive: false });
      el.addEventListener("touchend", (e) => {
        if (document.activeElement === el || nameInput !== el || !typing) return;
        e.preventDefault();
        el.focus({ preventScroll: true });
        pinPage();
      }, { passive: false });
      // Focus from anywhere else (a keyboard's Tab key, for example).
      el.addEventListener("focus", () => {
        if (typing || !TOUCH || nameInput !== el || stage !== "player") return;
        typing = true;
        this.build();
        pinPage();
      });
      // Keyboard closed: put the page back where it was and show the full step again.
      el.addEventListener("blur", () => {
        window.setTimeout(() => window.scrollTo(0, 0), 50);
        if (!typing) return;
        typing = false;
        window.setTimeout(() => {
          if (nameInput === el && stage === "player" && this.sys.isActive()) this.build();
        }, 0);
      });
      document.body.appendChild(el);
      nameInput = el;
    }
    // Canvas pixels → page pixels.
    Object.assign(nameInput.style, {
      left: `${x / DPR}px`, top: `${y / DPR}px`, width: `${w / DPR}px`, height: `${h / DPR}px`,
      fontSize: `${Math.max(18, Math.round((h * 0.42) / DPR))}px`,
    });
  }

  private savePlayer() {
    if (stage !== "player") return;
    if (!pendingKind) {
      sfx.tryAgain();
      speak("First tap the boy or the girl.");
      return;
    }
    const name = cleanName(nameInput?.value ?? pendingName);
    save.player = { kind: pendingKind, name };
    persist();
    track("ll_explorer", { kind: pendingKind, named: !!name });
    removeNameInput();
    stage = "games";
    sfx.success();
    vibrate(30);
    speak(name ? `Hi ${name}! Let's play. Pick a game.` : "Hi explorer! Let's play. Pick a game.");
    this.build();
  }

  // ---------- step 2: pick a game ----------

  private games(top: number, bottom: number) {
    const u = this.u, W = this.scale.width, H = this.scale.height;
    const m = 14 * u;

    // The chosen age, with a way to change it.
    const bh = 46 * u;
    const sy = top + bh / 2 + 4 * u;
    const chip = this.add.container(W / 2, sy).setDepth(6);
    const txt = label(this, 0, 0, save.age === "big" && save.player ? `${AGE_LABEL[save.age]}  ▾` : `${AGE_LABEL[save.age]}  ·  Change age`, 20 * u, "#ffffff").setOrigin(0.5);
    const bw = txt.width + 40 * u;
    const g = this.add.graphics();
    g.fillStyle(0x000000, 0.1).fillRoundedRect(-bw / 2, -bh / 2 + 4 * u, bw, bh, bh / 2);
    g.fillStyle(save.age === "big" ? 0x1e88e5 : 0x22b573, 1).fillRoundedRect(-bw / 2, -bh / 2, bw, bh, bh / 2);
    chip.add([g, txt]).setSize(bw, bh).setInteractive({ useHandCursor: true });
    const row: [Phaser.GameObjects.Container, number][] = [[chip, bw]];
    chip.on("pointerdown", () => {
      stage = "age";
      sfx.pop();
      speak(ASK_AGE);
      this.build();
    });
    // Big explorers also see who they're playing as, with a way to change it.
    const p = save.age === "big" ? save.player : undefined;
    if (p) {
      const av = 40 * u;
      const pc = this.add.container(0, sy).setDepth(6);
      const pt = label(this, 0, 0, `${p.name || (p.kind === "girl" ? "Girl" : "Boy")}  ✎`, 20 * u, "#37474f").setOrigin(0, 0.5);
      const pw = av + pt.width + 34 * u;
      const pg = this.add.graphics();
      pg.fillStyle(0x000000, 0.1).fillRoundedRect(-pw / 2, -bh / 2 + 4 * u, pw, bh, bh / 2);
      pg.fillStyle(0xffffff, 1).fillRoundedRect(-pw / 2, -bh / 2, pw, bh, bh / 2);
      pg.lineStyle(3 * u, p.kind === "girl" ? 0xb39ddb : 0x22b573, 1).strokeRoundedRect(-pw / 2, -bh / 2, pw, bh, bh / 2);
      pc.add([pg, this.avatar(p.kind, -pw / 2 + 6 * u + av / 2, 0, av)]);
      pt.setX(-pw / 2 + av + 16 * u);
      pc.add(pt).setSize(pw, bh).setInteractive({ useHandCursor: true });
      pc.on("pointerdown", () => {
        stage = "player";
        pendingKind = p.kind;
        pendingName = p.name;
        sfx.pop();
        speak(ASK_PLAYER);
        this.build();
      });
      row.push([pc, pw]);
    }
    // Awards: opens the printable Little Learners certificates on the main site.
    {
      const n = awardCount();
      const ac = this.add.container(0, sy).setDepth(6).setName("awards");
      const at = label(this, 0, 0, n ? `🏅 Awards · ${n}` : "🏅 Awards", 20 * u, "#5d4037").setOrigin(0.5);
      const aw = at.width + 36 * u;
      const ag = this.add.graphics();
      ag.fillStyle(0x000000, 0.1).fillRoundedRect(-aw / 2, -bh / 2 + 4 * u, aw, bh, bh / 2);
      ag.fillStyle(0xffd54f, 1).fillRoundedRect(-aw / 2, -bh / 2, aw, bh, bh / 2);
      ag.lineStyle(3 * u, 0xffa000, 1).strokeRoundedRect(-aw / 2, -bh / 2, aw, bh, bh / 2);
      ac.add([ag, at]).setSize(aw, bh).setInteractive({ useHandCursor: true });
      ac.on("pointerdown", () => {
        sfx.pop();
        track("ll_awards_open", { age: save.age, awards: n });
        window.location.href = "/certificates/little-learners/";
      });
      row.push([ac, aw]);
    }
    // Lay the chips out in one centred row, shrinking them together if the screen is narrow.
    {
      const gap = 12 * u;
      const total = row.reduce((a, [, w]) => a + w, 0) + gap * (row.length - 1);
      const k = Math.min(1, (W - 2 * m) / total);
      let x = W / 2 - (total * k) / 2;
      for (const [c, w] of row) {
        c.setScale(k).setX(x + (w * k) / 2);
        x += (w + gap) * k;
      }
    }

    // Game cards: the grid shape that gives the biggest cards.
    const gtop = sy + bh / 2 + 16 * u;
    const availW = W - 2 * m, availH = Math.min(bottom, H - 30 * u) - gtop;
    const gap = 14 * u;
    const games = GAMES.filter((gm) => !gm.bigOnly || save.age === "big");
    const n = games.length;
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
    games.forEach((gm, i) => {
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
    const c = this.add.container(x, y).setDepth(4).setName(`card:${gm.key}`);
    c.add(panel(this, w, h, gm.color, gm.edge, u, 28));
    const iconBox = h * 0.5;
    const iy = -h * 0.14;
    const icon = gm.key === "Meadow" ? heroKey("b") : gm.icon;
    if (icon) {
      const img = this.add.image(0, iy, icon);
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
    if (gm.key === "Clue") {
      const solved = new ClueProgress().solvedCount;
      c.add(label(this, -w / 2 + 14 * u, -h / 2 + 12 * u, `${solved}/${LEVELS.length}`, 18 * u, "#1565c0").setOrigin(0, 0));
    } else if (gm.key === "Stories") {
      const seen = EPISODES.filter((e) => (save.played[`ep:${e.id}`] ?? 0) > 0).length;
      c.add(label(this, -w / 2 + 14 * u, -h / 2 + 12 * u, `${seen}/${EPISODES.length}`, 18 * u, "#ad1457").setOrigin(0, 0));
    } else if (gm.key !== "Meadow") {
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
    track("ll_game_open", { game: gm.key, age: save.age });
    playing(gm.key);
    this.tweens.add({ targets: c, scale: 1.08, duration: 160, yoyo: true });
    this.time.delayedCall(380, () => {
      if (gm.key === "Clue") this.openClue("push");
      else if (gm.key === "Meadow") {
        this.scene.launch("Sky");
        this.scene.launch("World");
        this.scene.start("UI");
      } else this.scene.start(gm.key);
    });
  }

  /**
   * Clue Club is an HTML screen over the canvas (real buttons, keyboard and screen-reader support).
   * The games screen waits underneath, paused, and comes back when Clue Club closes or Back is pressed.
   */
  private openClue(mode: "push" | "navigated" | "direct") {
    stage = "games";
    removeNameInput();
    const keys = this.game.input.keyboard;
    if (keys) keys.enabled = false; // let the page's buttons have Space, Enter and the arrow keys
    this.input.enabled = false;
    this.scene.pause();
    this.game.loop.sleep(); // nothing on the canvas is visible: stop drawing it
    playing("Clue");
    openClueClub({
      mode,
      onClose: () => {
        if (keys) keys.enabled = true;
        this.game.loop.wake();
        stopPlaying();
        this.leaving = false;
        this.scene.resume();
        this.input.enabled = true;
        this.build();
      },
    });
  }
}
