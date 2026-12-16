import Phaser from "phaser";
import { vibrate } from "../config";
import { sfx } from "../audio";
import { MiniGame } from "./MiniGame";

const FACES: [string, string][] = [
  ["goat", "goat"], ["chicken", "chicken"], ["cow", "cow"], ["sheep", "sheep"], ["duck", "duck"], ["bunny", "bunny"],
  ["frog", "frog"], ["bf_blue", "butterfly"], ["sunflower", "sunflower"], ["apple", "apple"], ["star", "star"], ["hibiscus", "flower"],
];

interface Card {
  key: string;
  name: string;
  open: boolean;
  matched: boolean;
}

/** Flip cards to find matching pairs. The voice names each picture. */
export class Memory extends MiniGame {
  readonly title = "Memory Match";
  private cards: Card[] = [];
  private first: number | null = null;
  private lock = false;
  private rounds = 0;
  private views: Phaser.GameObjects.Container[] = [];

  constructor() {
    super("Memory");
  }

  protected firstRound() {
    this.rounds = 0;
    this.newBoard();
  }

  private newBoard() {
    const pairs = this.big ? Math.min(8, 6 + Math.floor(this.rounds / 2)) : Math.min(4, 3 + Math.floor(this.rounds / 2));
    const faces = Phaser.Utils.Array.Shuffle(FACES.slice()).slice(0, pairs);
    this.cards = Phaser.Utils.Array.Shuffle(faces.flatMap(([key, name]) => [0, 1].map(() => ({ key, name, open: false, matched: false }))));
    this.first = null;
    this.lock = false;
    this.prompt("Find the matching pairs", "Flip two cards. Can you find the pictures that match?");
    this.redraw();
  }

  protected draw() {
    this.views = [];
    const n = this.cards.length;
    if (!n) return;
    const a = this.area, u = this.u;
    // Choose the grid shape that gives the biggest cards.
    let best = { cols: 1, rows: n, size: 0 };
    for (let cols = 2; cols <= n; cols++) {
      const rows = Math.ceil(n / cols);
      const gap = 12 * u;
      const cw = (a.w - gap * (cols - 1)) / cols;
      const chh = (a.h - gap * (rows - 1)) / rows;
      const size = Math.min(cw, chh / 1.15, 190 * u);
      if (size > best.size) best = { cols, rows, size };
    }
    const { cols, rows, size } = best;
    const cw = size, ch = size * 1.15, gap = 12 * u;
    const gw = cols * cw + (cols - 1) * gap, gh = rows * ch + (rows - 1) * gap;
    const x0 = a.x + (a.w - gw) / 2 + cw / 2, y0 = a.y + (a.h - gh) / 2 + ch / 2;
    this.cards.forEach((card, i) => {
      const r = Math.floor(i / cols), c = i % cols;
      const v = this.add.container(x0 + c * (cw + gap), y0 + r * (ch + gap));
      this.paint(v, card, cw, ch);
      v.setSize(cw, ch).setInteractive({ useHandCursor: true });
      v.on("pointerdown", () => this.flip(i));
      this.stage.add(v);
      this.views[i] = v;
    });
  }

  private paint(v: Phaser.GameObjects.Container, card: Card, w: number, h: number) {
    v.removeAll(true);
    const u = this.u;
    const g = this.add.graphics();
    const up = card.open || card.matched;
    g.fillStyle(0x000000, 0.14).fillRoundedRect(-w / 2, -h / 2 + 5 * u, w, h, 18 * u);
    if (up) {
      g.fillStyle(card.matched ? 0xf1f8e9 : 0xffffff, 1).fillRoundedRect(-w / 2, -h / 2, w, h, 18 * u);
      g.lineStyle(5 * u, card.matched ? 0x66bb6a : 0xffca28, 1).strokeRoundedRect(-w / 2, -h / 2, w, h, 18 * u);
      v.add(g);
      const img = this.add.image(0, 0, card.key);
      img.setScale(Math.min((w * 0.78) / img.width, (h * 0.78) / img.height));
      v.add(img);
    } else {
      g.fillStyle(0x22b573, 1).fillRoundedRect(-w / 2, -h / 2, w, h, 18 * u);
      g.lineStyle(5 * u, 0xffffff, 0.9).strokeRoundedRect(-w / 2 + 6 * u, -h / 2 + 6 * u, w - 12 * u, h - 12 * u, 13 * u);
      v.add(g);
      const s = this.add.image(0, 0, "star");
      s.setScale((w * 0.42) / s.width).setAlpha(0.9);
      v.add(s);
    }
  }

  private flip(i: number) {
    const card = this.cards[i];
    if (this.lock || card.open || card.matched) return;
    card.open = true;
    sfx.pop();
    vibrate(10);
    this.turn(i);
    this.say(card.name);
    if (this.first === null) {
      this.first = i;
      return;
    }
    const j = this.first;
    this.first = null;
    const other = this.cards[j];
    if (other.key === card.key) {
      card.matched = other.matched = true;
      this.later(350, () => {
        for (const k of [i, j]) {
          this.paint(this.views[k], this.cards[k], this.views[k].width, this.views[k].height);
          this.fx.explode(14, this.views[k].x, this.views[k].y);
        }
      });
      sfx.chime();
      if (this.cards.every((c) => c.matched)) {
        this.rounds++;
        this.win(2, `You found all the pairs! Amazing memory!`);
        this.later(3600, () => this.newBoard(), () => this.newBoard());
      } else this.later(500, () => this.say(`Match! Two ${card.name === "sheep" ? "sheep" : card.name === "bunny" ? "bunnies" : card.name + "s"}!`));
    } else {
      this.lock = true;
      const close = () => {
        card.open = other.open = false;
        this.lock = false;
      };
      this.later(1100, () => {
        close();
        this.turn(i);
        this.turn(j);
      }, () => {
        close();
        this.redraw();
      });
    }
  }

  /** Flip animation: squash to nothing, repaint, open back up. */
  private turn(i: number) {
    const v = this.views[i];
    if (!v) return;
    this.tweens.add({
      targets: v, scaleX: 0, duration: 110, ease: "Sine.in",
      onComplete: () => {
        this.paint(v, this.cards[i], v.width, v.height);
        this.tweens.add({ targets: v, scaleX: 1, duration: 110, ease: "Sine.out" });
      },
    });
  }
}
