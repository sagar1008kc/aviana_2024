import Phaser from "phaser";
import { vibrate } from "../config";
import { sfx } from "../audio";
import { label, panel, picture } from "../kit";
import { CLUES, SPELL_BIG, SPELL_LITTLE, hasPicture } from "../words";
import { MiniGame } from "./MiniGame";

const ABC = "ABCDEFGHIJKLMNOPRSTUWY";
const sayLetter = (l: string) => (l === "A" ? "Ay" : l);

interface Tile {
  ch: string;
  used: boolean;
}

/** Look at the picture (or, for older spellers, read a riddle) and tap letters in order to spell the word. */
export class Spell extends MiniGame {
  readonly title = "Spell It";
  private word = "";
  private pic = "";
  private clue = "";
  private reveal = true;
  private recent: string[] = [];
  private placed = 0;
  private tiles: Tile[] = [];

  private slotPos: [number, number][] = [];
  private tileViews: Phaser.GameObjects.Container[] = [];
  private done = false;

  constructor() {
    super("Spell");
  }

  protected firstRound() {
    this.recent = [];
    this.newWord();
  }

  /** Words for this age and level: the newest band, plus some easier ones for confidence. */
  private wordList() {
    const bands = this.big ? SPELL_BIG : SPELL_LITTLE;
    const L = this.level;
    const top = Math.min(bands.length - 1, Math.floor(L / 2));
    const list = [...bands[top], ...(top > 0 ? bands[top - 1].slice(0, 6) : [])];
    return list.filter(hasPicture);
  }

  private newWord() {
    const list = this.wordList();
    let w = Phaser.Utils.Array.GetRandom(list);
    for (let k = 0; k < 20 && this.recent.includes(w); k++) w = Phaser.Utils.Array.GetRandom(list);
    this.recent = [w, ...this.recent].slice(0, Math.min(8, list.length - 1));
    this.pic = w;
    this.word = w.toUpperCase();
    const L = this.level;
    this.clue = this.big && L >= 4 ? CLUES[w] ?? "" : "";
    this.reveal = !this.clue;
    this.placed = 0;
    this.done = false;
    const letters = this.word.split("");
    const decoys = this.big ? (L >= 4 ? 3 : 2) : L >= 4 ? 1 : 0;
    for (let i = 0; i < decoys; i++) letters.push(ABC[Phaser.Math.Between(0, ABC.length - 1)]);
    let mixed = Phaser.Utils.Array.Shuffle(letters.slice());
    for (let k = 0; k < 6 && mixed.slice(0, this.word.length).join("") === this.word; k++) mixed = Phaser.Utils.Array.Shuffle(letters.slice());
    this.tiles = mixed.map((ch) => ({ ch, used: false }));
    const lower = w;
    if (this.clue) this.prompt(this.clue, `Riddle! ${this.clue} Spell the answer. Tap the question mark for a picture hint.`);
    else if (this.big) this.prompt(`Spell the word: ?`, `What is this? Spell the word, ${lower}.`);
    else this.prompt(`Spell the word: ${lower}`, `Let's spell ${lower}. Tap the letters in order.`);
    this.redraw();
  }

  /** Little spellers see faint letters in the boxes; from level 4 only the first one. */
  private ghost(i: number) {
    if (this.big) return false;
    return this.level < 4 || i === 0;
  }

  protected draw() {
    this.tileViews = [];
    if (!this.word) return;
    const a = this.area, u = this.u;
    const L = this.word.length;
    const land = a.w > a.h * 1.3;
    const cols = Math.min(this.tiles.length, land ? 10 : this.tiles.length > 10 ? 7 : 5);
    const tileRows = Math.ceil(this.tiles.length / cols);
    // Sizes: picture, slots, tiles share the height.
    const slot = Math.min((a.w - 20 * u) / (L * 1.12), 84 * u, a.h * 0.16);
    const tile = Math.min((a.w - 20 * u) / (cols * 1.15), 84 * u, (a.h * 0.32) / tileRows);
    const picH = Math.min(260 * u, Math.max(80 * u, a.h - slot - tileRows * tile * 1.15 - 60 * u));
    const used = picH + 22 * u + slot + 26 * u + tileRows * tile * 1.15;
    const top = a.y + Math.max(0, (a.h - used) / 2);
    const cx = a.x + a.w / 2;

    // Picture card
    const pw = Math.min(picH * 1.35, a.w * 0.7);
    const pc = this.add.container(cx, top + picH / 2);
    pc.add(panel(this, pw, picH, 0xe3f2fd, 0xce93d8, u));
    pc.setSize(pw, picH).setInteractive({ useHandCursor: true });
    if (this.reveal || this.done) {
      const img = picture(this, this.pic, 0, 0, pw * 0.8, picH * 0.8);
      pc.add(img);
      pc.on("pointerdown", () => this.say(this.word.toLowerCase()));
      this.tweens.add({ targets: img, scale: img.scale * 1.04, duration: 900, yoyo: true, repeat: -1, ease: "Sine.inOut" });
    } else {
      pc.add(label(this, 0, 0, "?", picH * 0.6, "#ab47bc").setOrigin(0.5));
      pc.add(label(this, 0, picH / 2 - 8 * u, "Tap for a hint", Math.min(20 * u, picH * 0.12), "#7b1fa2").setOrigin(0.5, 1));
      pc.on("pointerdown", () => {
        this.reveal = true;
        sfx.sparkle();
        this.say(`Here's a picture. ${this.clue}`);
        this.redraw();
      });
    }
    this.stage.add(pc);

    // Slots
    const sy = top + picH + 22 * u + slot / 2;
    this.slotPos = [];
    for (let i = 0; i < L; i++) {
      const x = cx + (i - (L - 1) / 2) * slot * 1.12;
      this.slotPos.push([x, sy]);
      const g = this.add.graphics();
      g.fillStyle(0xffffff, 0.85).fillRoundedRect(x - slot / 2, sy - slot / 2, slot, slot, 12 * u);
      g.lineStyle(3 * u, i === this.placed && !this.done ? 0xab47bc : 0xb0bec5, 1).strokeRoundedRect(x - slot / 2, sy - slot / 2, slot, slot, 12 * u);
      this.stage.add(g);
      if (i < this.placed) this.stage.add(this.letterBox(x, sy, slot, this.word[i], true));
      else if (this.ghost(i)) this.stage.add(label(this, x, sy, this.word[i], slot * 0.6, "#cfd8dc").setOrigin(0.5));
    }

    // Letter tiles
    const ty0 = sy + slot / 2 + 26 * u + tile / 2;
    this.tiles.forEach((t, i) => {
      if (t.used) return;
      const r = Math.floor(i / cols), c = i % cols;
      const inRow = Math.min(cols, this.tiles.length - r * cols);
      const x = cx + (c - (inRow - 1) / 2) * tile * 1.15;
      const y = ty0 + r * tile * 1.15;
      const v = this.letterBox(x, y, tile, t.ch, false);
      v.setSize(tile, tile).setInteractive({ useHandCursor: true });
      v.on("pointerdown", () => this.tapTile(i));
      this.stage.add(v);
      this.tileViews[i] = v;
    });
  }

  private letterBox(x: number, y: number, s: number, ch: string, placed: boolean) {
    const u = this.u;
    const c = this.add.container(x, y);
    const g = this.add.graphics();
    g.fillStyle(0x000000, 0.14).fillRoundedRect(-s / 2, -s / 2 + 4 * u, s, s, 12 * u);
    g.fillStyle(placed ? 0xc8e6c9 : 0xfff3e0, 1).fillRoundedRect(-s / 2, -s / 2, s, s, 12 * u);
    g.lineStyle(3 * u, placed ? 0x43a047 : 0xffb74d, 1).strokeRoundedRect(-s / 2, -s / 2, s, s, 12 * u);
    c.add([g, label(this, 0, 0, ch, s * 0.6, placed ? "#1b5e20" : "#5d4037").setOrigin(0.5)]);
    return c;
  }

  private tapTile(i: number) {
    if (this.done) return;
    const t = this.tiles[i];
    const v = this.tileViews[i];
    const want = this.word[this.placed];
    if (t.ch === want) {
      t.used = true;
      this.placed++;
      sfx.pop();
      vibrate(12);
      this.say(sayLetter(t.ch));
      const [x, y] = this.slotPos[this.placed - 1];
      v.disableInteractive();
      this.tweens.add({
        targets: v, x, y, duration: 260, ease: "Back.out",
        onComplete: () => {
          this.fx.explode(8, x, y);
          if (this.placed >= this.word.length) this.finish();
          else this.redraw();
        },
      });
      if (this.placed >= this.word.length) this.done = true;
    } else {
      sfx.tryAgain();
      vibrate(20);
      const x = v.x;
      this.tweens.add({ targets: v, x: x + 8 * this.u, duration: 60, yoyo: true, repeat: 3, onComplete: () => v.setX(x) });
      this.say(`Look for the letter ${sayLetter(want)}.`);
      if (!this.big) {
        // Little helpers: the right tile gives a little hop.
        const k = this.tiles.findIndex((tt) => !tt.used && tt.ch === want);
        const right = this.tileViews[k];
        if (right) this.tweens.add({ targets: right, y: right.y - 14 * this.u, duration: 160, yoyo: true, repeat: 1 });
      }
    }
  }

  private finish() {
    this.redraw();
    const spelled = this.word.split("").map(sayLetter).join(", ");
    const solo = this.clue && !this.reveal;
    const wait = this.win(this.big ? 2 : 1, `${spelled}. ${this.word.toLowerCase()}! You spelled it!${solo ? " And you solved the riddle without a hint!" : ""}`);
    this.later(3800 + wait, () => this.newWord(), () => this.newWord());
  }
}
