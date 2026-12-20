import Phaser from "phaser";
import { FONT, vibrate } from "../config";
import { sfx } from "../audio";
import { NUM } from "../learn";
import { MiniGame } from "./MiniGame";

const WORDS: Record<string, string> = {
  A: "apple", B: "ball", C: "cat", D: "dog", E: "egg", F: "fish", G: "goat", H: "hat", I: "igloo", J: "jam", K: "kite", L: "lion", M: "moon",
  N: "nest", O: "octopus", P: "pear", Q: "queen", R: "rainbow", S: "sun", T: "tree", U: "umbrella", V: "van", W: "whale", X: "fox", Y: "yo-yo", Z: "zebra",
};
const LETTERS = Object.keys(WORDS);
const VOWELS = ["A", "E", "I", "O", "U"];

/** Sight words, easiest first (Dolch pre-primer → grade 3). */
const SIGHT: string[][] = [
  ["the", "and", "see", "can", "run", "big", "red", "you", "go", "play", "jump", "look", "said", "here", "we", "like", "my", "up", "is", "it"],
  ["was", "they", "have", "what", "come", "want", "please", "under", "into", "saw", "well", "ran", "ride", "who", "black", "white", "eat", "four", "good", "new"],
  ["after", "again", "could", "every", "from", "going", "know", "once", "think", "walk", "when", "were", "thank", "them", "then", "just", "live", "round", "stop", "take"],
  ["always", "around", "because", "before", "both", "buy", "does", "found", "gave", "goes", "green", "many", "pull", "read", "right", "sing", "these", "those", "very", "which"],
  ["about", "better", "bring", "carry", "clean", "done", "draw", "drink", "eight", "fall", "far", "grow", "hold", "hurt", "keep", "laugh", "light", "myself", "never", "together"],
];

/** Rhyming families: pop every word that rhymes. */
const RHYMES: string[][] = [
  ["cat", "hat", "bat", "mat", "rat", "sat"], ["dog", "log", "frog", "fog", "jog"], ["sun", "run", "fun", "bun"], ["bee", "tree", "see", "free", "three"],
  ["cake", "lake", "make", "bake", "snake"], ["star", "car", "far", "jar"], ["ring", "sing", "king", "wing", "swing"], ["boat", "goat", "coat", "float"],
  ["light", "night", "kite", "bright", "white"], ["bear", "chair", "pear", "hair", "share"], ["moon", "spoon", "soon", "noon"], ["bell", "shell", "well", "smell", "tell"],
];

const OPPOSITES: [string, string][] = [
  ["hot", "cold"], ["big", "small"], ["up", "down"], ["fast", "slow"], ["happy", "sad"], ["day", "night"], ["open", "shut"], ["wet", "dry"],
  ["old", "new"], ["loud", "quiet"], ["full", "empty"], ["hard", "soft"], ["early", "late"], ["tall", "short"], ["light", "dark"], ["push", "pull"],
  ["first", "last"], ["win", "lose"], ["inside", "outside"], ["always", "never"], ["remember", "forget"], ["arrive", "leave"],
];

/** Tricky spellings for older readers: the right word, then common mistakes. */
const SPELLING: string[][] = [
  ["because", "becuase", "becaus", "beacuse"], ["friend", "freind", "frend", "friendd"], ["said", "sed", "siad", "sayd"],
  ["people", "peeple", "poeple", "pepole"], ["school", "skool", "shcool", "scool"], ["their", "thier", "theyr", "thair"],
  ["beautiful", "beutiful", "beatiful", "beautifull"], ["different", "diffrent", "diferent", "differant"], ["answer", "anser", "answar", "ansewr"],
  ["enough", "enuff", "enogh", "enouhg"], ["laugh", "laff", "lagh", "luagh"], ["thought", "thot", "thougt", "thougth"],
  ["Wednesday", "Wensday", "Wednsday", "Wedensday"], ["February", "Febuary", "Febrary", "Februry"], ["library", "libary", "liberry", "librery"],
];

/** How the voice should say a letter name (a lone "A" is often read as "uh"). */
const sayLetter = (l: string) => (l.toUpperCase() === "A" ? "Ay" : l.toUpperCase());
const rand = <T,>(a: readonly T[]) => a[Math.floor(Math.random() * a.length)];

type Mode = "upper" | "lower" | "number" | "vowel" | "sight" | "rhyme" | "opposite" | "even" | "odd" | "multiple" | "spelling";

interface Round {
  mode: Mode;
  key: string; // what makes this round different from the last
  text: string;
  speech: string;
  /** Values a bubble can show; `hit` says which are right. */
  targets: string[];
  others: string[];
  need: number;
  show: (v: string) => string;
  sayHit: (v: string) => string;
  sayMiss: (v: string) => string;
  winSay: string;
}

/** Bubbles float up with letters, numbers or words. Pop the ones the voice asks for. */
export class Bubbles extends MiniGame {
  readonly title = "Bubble Letters";
  private round?: Round;
  private found = 0;
  private rounds = 0;
  private spawner?: Phaser.Time.TimerEvent;
  private alive: Phaser.GameObjects.Container[] = [];

  constructor() {
    super("Bubbles");
  }

  protected firstRound() {
    this.rounds = 0;
    this.newRound();
  }

  /** Which kinds of rounds this age and level can get. */
  private modes(): Mode[] {
    const L = this.level;
    if (!this.big) {
      const m: Mode[] = ["upper"];
      if (L >= 1) m.push("number");
      if (L >= 2) m.push("lower");
      if (L >= 3) m.push("vowel");
      if (L >= 4) m.push("sight");
      return m;
    }
    // Big explorers start with words and numbers, not single letters (see paths.ts).
    const m: Mode[] = ["sight", "rhyme", "even"];
    if (L >= 1) m.push("opposite", "odd");
    if (L >= 2) m.push("multiple", "spelling");
    if (L >= 3) m.splice(m.indexOf("sight"), 1);
    return m;
  }

  private newRound() {
    this.found = 0;
    const modes = this.modes();
    let r = this.makeRound(modes[this.rounds % modes.length]);
    for (let k = 0; k < 5 && r.key === this.round?.key; k++) r = this.makeRound(r.mode);
    this.round = r;
    this.prompt(r.text, r.speech);
    this.redraw();
  }

  private makeRound(mode: Mode): Round {
    const L = this.level;
    const need = this.big ? 4 + Math.min(2, Math.floor(L / 3)) : 3 + Math.min(1, Math.floor(L / 3));
    const base = { mode, need, show: (v: string) => v };
    switch (mode) {
      case "upper":
      case "lower": {
        const pool = mode === "lower" ? LETTERS.filter((l) => l !== "L" && l !== "I") : LETTERS; // l and I look alike
        const t = rand(pool);
        const shown = mode === "lower" ? t.toLowerCase() : t;
        return {
          ...base, key: mode + t, text: `Pop the letter ${shown}`, targets: [t], others: pool.filter((x) => x !== t),
          speech: `Pop the bubbles with the letter ${sayLetter(t)}. ${sayLetter(t)} is for ${WORDS[t]}!`,
          show: (v) => (mode === "lower" ? v.toLowerCase() : v),
          sayHit: () => `${sayLetter(t)}!`, sayMiss: (v) => `That's ${sayLetter(v)}. Find ${sayLetter(t)}!`,
          winSay: `You found them all! ${sayLetter(t)} is for ${WORDS[t]}.`,
        };
      }
      case "number": {
        const max = L >= 3 ? 20 : 10;
        const t = String(Phaser.Math.Between(1, max));
        const others = Array.from({ length: max }, (_, i) => String(i + 1)).filter((x) => x !== t && !(t.length === 1 && x === t + t));
        return {
          ...base, key: "n" + t, text: `Pop the number ${t}`, targets: [t], others,
          speech: `Pop the bubbles with the number ${NUM[+t] ?? t}.`,
          sayHit: () => t, sayMiss: (v) => `That's ${v}. Find ${t}!`, winSay: `You found all the ${t}s! Great number spotting!`,
        };
      }
      case "vowel":
        return {
          ...base, key: "vowel", text: "Pop the vowels: A E I O U", targets: VOWELS, others: LETTERS.filter((l) => !VOWELS.includes(l)),
          speech: "Pop the vowels! The vowels are Ay, E, I, O and U.",
          sayHit: (v) => `${sayLetter(v)} is a vowel!`, sayMiss: (v) => `${sayLetter(v)} is not a vowel. Find Ay, E, I, O or U.`,
          winSay: "Vowel superstar! Ay, E, I, O, U!",
        };
      case "sight": {
        const list = SIGHT[Math.min(SIGHT.length - 1, this.big ? 1 + Math.floor(L / 2) : 0)];
        const easier = this.big ? SIGHT[Math.max(0, Math.min(SIGHT.length - 1, Math.floor(L / 2)))] : list;
        const t = rand(list);
        return {
          ...base, key: "s" + t, text: `Pop the word "${t}"`, targets: [t], others: [...new Set([...list, ...easier])].filter((x) => x !== t),
          speech: `Pop every bubble with the word, ${t}.`, sayHit: () => t, sayMiss: (v) => `That says ${v}. Find ${t}!`, winSay: `You found them all! ${t}!`,
        };
      }
      case "rhyme": {
        const fam = rand(RHYMES);
        const [say, ...rest] = Phaser.Utils.Array.Shuffle(fam.slice());
        const others = RHYMES.filter((f) => f !== fam).flat().filter((w) => !fam.includes(w));
        return {
          ...base, key: "r" + say, text: `Pop words that rhyme with "${say}"`, targets: rest, others,
          speech: `Rhyme time! Pop the words that rhyme with ${say}.`,
          sayHit: (v) => `${v}, ${say}!`, sayMiss: (v) => `${v} doesn't rhyme with ${say}.`, winSay: `Rhyme superstar! They all rhyme with ${say}!`,
        };
      }
      case "opposite": {
        const pairs = OPPOSITES.slice(0, Math.min(OPPOSITES.length, 10 + L * 2));
        const [a, b] = rand(pairs);
        const [ask, ans] = Math.random() < 0.5 ? [a, b] : [b, a];
        const others = pairs.flat().filter((w) => w !== ans && w !== ask);
        return {
          ...base, key: "o" + ask, text: `Pop the opposite of "${ask}"`, targets: [ans], others,
          speech: `Opposites! Pop the word that means the opposite of ${ask}.`,
          sayHit: () => `${ans}! The opposite of ${ask}.`, sayMiss: (v) => `${v} is not the opposite of ${ask}.`, winSay: `Yes! ${ask} and ${ans} are opposites!`,
        };
      }
      case "even":
      case "odd": {
        const max = L >= 4 ? 50 : 20;
        const all = Array.from({ length: max }, (_, i) => String(i + 1));
        const isEven = (v: string) => +v % 2 === 0;
        const want = mode === "even";
        return {
          ...base, key: mode, text: `Pop the ${mode} numbers`, targets: all.filter((v) => isEven(v) === want), others: all.filter((v) => isEven(v) !== want),
          speech: want ? "Pop the even numbers! Even numbers end in 0, 2, 4, 6 or 8." : "Pop the odd numbers! Odd numbers end in 1, 3, 5, 7 or 9.",
          sayHit: (v) => `${v} is ${mode}!`, sayMiss: (v) => `${v} is ${want ? "odd" : "even"}.`, winSay: `Brilliant! You know your ${mode} numbers!`,
        };
      }
      case "multiple": {
        const n = rand(L >= 6 ? [3, 4, 6, 7, 8, 9] : [2, 3, 5, 10]);
        const all = Array.from({ length: n * 10 }, (_, i) => String(i + 1));
        return {
          ...base, key: "m" + n, text: `Pop the multiples of ${n}`, targets: all.filter((v) => +v % n === 0), others: all.filter((v) => +v % n !== 0),
          speech: `Times table bubbles! Pop the numbers in the ${NUM[n] ?? n} times table.`,
          sayHit: (v) => `${v}! ${+v / n} times ${n}.`, sayMiss: (v) => `${v} is not in the ${n} times table.`, winSay: `Times table champion! Multiples of ${n}!`,
        };
      }
      case "spelling": {
        const set = rand(SPELLING);
        const [right, ...wrong] = set;
        const others = [...wrong, ...wrong];
        return {
          ...base, need: Math.min(need, 3), key: "sp" + right, text: `Pop the correct spelling`, targets: [right], others,
          speech: `Spelling detective! Pop the bubbles where ${right} is spelled correctly.`,
          sayHit: () => `Yes! ${right.split("").map(sayLetter).join(", ")}.`, sayMiss: () => "Oops, that spelling isn't right. Look carefully!",
          winSay: `Super spelling! ${right}, ${right.split("").map(sayLetter).join(", ")}.`,
        };
      }
    }
  }

  protected draw() {
    this.spawner?.remove();
    this.alive = [];
    const r = this.round;
    if (!r) return;
    // Progress shells along the bottom of the play area.
    const u = this.u;
    for (let i = 0; i < r.need; i++) {
      const x = this.W / 2 + (i - (r.need - 1) / 2) * 46 * u;
      const d = this.add.circle(x, this.area.y + this.area.h - 18 * u, 14 * u, i < this.found ? 0x4fc3f7 : 0xffffff, 0.95).setStrokeStyle(3 * u, 0x0288d1);
      this.stage.add(d);
    }
    for (let i = 0; i < 4; i++) this.spawn(true);
    const speedUp = Math.min(0.3, this.level * 0.04);
    this.spawner = this.time.addEvent({ delay: (this.big ? 750 : 950) * (1 - speedUp), loop: true, callback: () => this.spawn() });
  }

  private spawn(early = false) {
    const r = this.round;
    if (!r) return;
    this.alive = this.alive.filter((b) => b.active);
    if (this.alive.length >= (this.big ? 9 : 7)) return;
    const u = this.u, a = this.area;
    const wordy = ["sight", "rhyme", "opposite", "spelling"].includes(r.mode);
    const size = Phaser.Math.Clamp(Math.min(a.w / 4.2, a.h / 3.2), (wordy ? 96 : 84) * u, (this.big ? 136 : 150) * u);
    const v = Math.random() < 0.42 ? rand(r.targets) : rand(r.others);
    const x = Phaser.Math.Between(a.x + size / 2, a.x + a.w - size / 2);
    const startY = early ? Phaser.Math.Between(a.y + a.h * 0.4, a.y + a.h) : a.y + a.h + size / 2;
    const c = this.add.container(x, startY);
    const img = this.add.image(0, 0, "bubble");
    img.setScale(size / img.width);
    const shown = r.show(v);
    const fs = wordy ? Math.min(size * 0.34, (size * 1.5) / Math.max(3, shown.length)) : shown.length > 1 ? size * 0.42 : size * 0.5;
    const tints = ["#d81b60", "#1e88e5", "#43a047", "#8e24aa", "#ef6c00", "#00897b"];
    const t = this.add.text(0, 0, shown, { fontFamily: FONT, fontSize: `${Math.round(fs)}px`, color: rand(tints), fontStyle: "700", stroke: "#ffffff", strokeThickness: 6 * u }).setOrigin(0.5);
    c.add([img, t]).setSize(size, size).setData("v", v);
    c.setInteractive(new Phaser.Geom.Circle(size / 2, size / 2, size / 2), Phaser.Geom.Circle.Contains);
    this.stage.add(c);
    this.alive.push(c);
    const pace = (this.big ? 0.8 : 1) * (1 - Math.min(0.25, this.level * 0.03));
    const rise = this.tweens.add({
      targets: c, y: a.y - size, duration: Phaser.Math.Between(7000, 10000) * pace * ((startY - a.y + size) / (a.h + size * 1.5)),
      onComplete: () => c.destroy(),
    });
    this.tweens.add({ targets: c, x: x + Phaser.Math.Between(-30, 30) * u, duration: Phaser.Math.Between(1200, 2000), yoyo: true, repeat: -1, ease: "Sine.inOut" });
    c.on("pointerdown", () => this.tap(c, rise));
  }

  private tap(c: Phaser.GameObjects.Container, rise: Phaser.Tweens.Tween) {
    const r = this.round;
    if (!r) return;
    const v = c.getData("v") as string;
    const hit = r.targets.includes(v);
    if (hit && this.found < r.need) {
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
      if (this.found >= r.need) {
        this.rounds++;
        const wait = this.win(1, r.winSay);
        this.spawner?.remove();
        this.later(3000 + wait, () => this.newRound(), () => this.newRound());
      } else {
        this.say(r.sayHit(v));
      }
    } else if (!hit) {
      sfx.tryAgain();
      this.tweens.add({ targets: c, angle: { from: -12, to: 12 }, duration: 70, yoyo: true, repeat: 2, onComplete: () => c.setAngle(0) });
      this.say(r.sayMiss(v));
    }
  }
}
