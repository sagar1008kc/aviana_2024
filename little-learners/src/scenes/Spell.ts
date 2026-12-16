import Phaser from "phaser";
import { vibrate } from "../config";
import { sfx } from "../audio";
import { label, panel } from "../kit";
import { MiniGame } from "./MiniGame";

const LITTLE: [string, string][] = [
  ["COW", "cow"], ["SUN", "sun"], ["GOAT", "goat"], ["DUCK", "duck"], ["FROG", "frog"], ["STAR", "star"], ["MOON", "moon"], ["TREE", "tree"],
];
const BIG: [string, string][] = [
  ["SHEEP", "sheep"], ["BUNNY", "bunny"], ["APPLE", "apple"], ["CLOUD", "cloud1"], ["DAISY", "daisy"], ["CHICKEN", "chicken"],
  ["RAINBOW", "rainbow"], ["BASKET", "basket"], ["FLOWER", "bloom_pink"], ["BUTTERFLY", "bf_purple"], ["MOUNTAIN", "mountain"], ["BUBBLE", "bubble"],
];
const ABC = "ABCDEFGHIJKLMNOPRSTUWY";
const sayLetter = (l: string) => (l === "A" ? "Ay" : l);

interface Tile {
  ch: string;
  used: boolean;
}

/** Look at the picture and tap letters in order to spell its name. */
export class Spell extends MiniGame {
  readonly title = "Spell It";
  private word = "";
  private pic = "";
  private placed = 0;
  private tiles: Tile[] = [];
  private bag: [string, string][] = [];
  private slotPos: [number, number][] = [];
  private tileViews: Phaser.GameObjects.Container[] = [];
  private done = false;

  constructor() {
    super("Spell");
  }

  protected firstRound() {
    this.bag = [];
    this.newWord();
  }

  private newWord() {
    if (!this.bag.length) this.bag = Phaser.Utils.Array.Shuffle((this.big ? BIG : LITTLE).slice());
    [this.word, this.pic] = this.bag.shift()!;
    this.placed = 0;
    this.done = false;
    const letters = this.word.split("");
    if (this.big) {
      for (let i = 0; i < 2; i++) letters.push(ABC[Phaser.Math.Between(0, ABC.length - 1)]);
    }
    let mixed = Phaser.Utils.Array.Shuffle(letters.slice());
    for (let k = 0; k < 6 && mixed.slice(0, this.word.length).join("") === this.word; k++) mixed = Phaser.Utils.Array.Shuffle(letters.slice());
    this.tiles = mixed.map((ch) => ({ ch, used: false }));
    const lower = this.word.toLowerCase();
    this.prompt(`Spell the word: ${this.big ? "?" : lower}`, this.big ? `What is this? Spell the word, ${lower}.` : `Let's spell ${lower}. Tap the letters in order.`);
    this.redraw();
  }

  protected draw() {
    this.tileViews = [];
    if (!this.word) return;
    const a = this.area, u = this.u;
    const L = this.word.length;
    const land = a.w > a.h * 1.3;
    const cols = Math.min(this.tiles.length, land ? 9 : 5);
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
    const img = this.add.image(0, 0, this.pic);
    img.setScale(Math.min((pw * 0.8) / img.width, (picH * 0.8) / img.height));
    pc.add(img);
    pc.setSize(pw, picH).setInteractive({ useHandCursor: true });
    pc.on("pointerdown", () => this.say(this.word.toLowerCase()));
    this.stage.add(pc);
    this.tweens.add({ targets: img, scale: img.scale * 1.04, duration: 900, yoyo: true, repeat: -1, ease: "Sine.inOut" });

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
      else if (!this.big) this.stage.add(label(this, x, sy, this.word[i], slot * 0.6, "#cfd8dc").setOrigin(0.5));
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
    this.win(this.big ? 2 : 1, `${spelled}. ${this.word.toLowerCase()}! You spelled it!`);
    this.later(3800, () => this.newWord(), () => this.newWord());
  }
}
