// Shared building blocks for every screen: sizes, text, round buttons, the star counter,
// a meadow backdrop, confetti and moving between games.

import Phaser from "phaser";
import { BRAND_GREEN, DPR, FONT, RES, controls, persist, save, vibrate } from "./config";
import { setVoice, sfx, speak } from "./audio";
import { ART_PICS, EMOJI_FONT, EMOJI_PICS } from "./words";

/** UI size unit in canvas pixels: comfortable on a small phone, not huge on a big screen. */
export function unit(scene: Phaser.Scene) {
  const { width: w, height: h } = scene.scale;
  return DPR * Phaser.Math.Clamp(Math.min(w, h) / DPR / 520, 0.72, 1.25);
}

export function label(scene: Phaser.Scene, x: number, y: number, s: string, size: number, color = "#263238", extra: Phaser.Types.GameObjects.Text.TextStyle = {}) {
  return scene.add.text(x, y, s, { fontFamily: FONT, fontSize: `${Math.round(size)}px`, color, fontStyle: "600", ...extra });
}

export function roundButton(
  scene: Phaser.Scene, x: number, y: number, size: number, glyph: string,
  onDown: (p: Phaser.Input.Pointer) => void, fill = 0xffffff, alpha = 0.95,
) {
  const c = scene.add.container(x, y);
  const g = scene.add.graphics();
  g.fillStyle(0x000000, 0.12).fillCircle(0, size * 0.06, size / 2);
  g.fillStyle(fill, alpha).fillCircle(0, 0, size / 2);
  g.lineStyle(Math.max(2, size * 0.04), 0xffffff, 0.9).strokeCircle(0, 0, size / 2 - size * 0.02);
  const img = scene.add.image(0, 0, glyph);
  img.setScale((size * 0.56) / img.width);
  c.add([g, img]);
  c.setSize(size, size);
  c.setInteractive(new Phaser.Geom.Circle(size / 2, size / 2, size / 2), Phaser.Geom.Circle.Contains);
  // A quick second tap must not press the button that appears in the same place on the next screen
  // (home in a game, then home on the hub, used to leave Little Learners altogether).
  const born = performance.now();
  c.on("pointerdown", (p: Phaser.Input.Pointer) => {
    if (performance.now() - born < 450) return;
    scene.tweens.add({ targets: c, scale: 0.88, duration: 70, yoyo: true });
    vibrate(8);
    onDown(p);
  });
  return { c, img };
}

/** Turns reading aloud on and off for every game (off by default). */
export function voiceButton(scene: Phaser.Scene, x: number, y: number, size: number) {
  const b = roundButton(scene, x, y, size, save.voice ? "g_voice" : "g_novoice", () => {
    save.voice = !save.voice;
    persist();
    setVoice(save.voice);
    b.img.setTexture(save.voice ? "g_voice" : "g_novoice");
    if (save.voice) speak("Voice is on. I will read to you.");
    else sfx.pop();
  });
  return b;
}

/** A rounded card that can be tapped. */
export function panel(scene: Phaser.Scene, w: number, h: number, fill: number, edge: number, u: number, radius = 26) {
  const g = scene.add.graphics();
  g.fillStyle(0x000000, 0.12).fillRoundedRect(-w / 2, -h / 2 + 6 * u, w, h, radius * u);
  g.fillStyle(fill, 0.97).fillRoundedRect(-w / 2, -h / 2, w, h, radius * u);
  g.lineStyle(4 * u, edge, 1).strokeRoundedRect(-w / 2, -h / 2, w, h, radius * u);
  return g;
}

export function starPill(scene: Phaser.Scene, x: number, y: number, u: number) {
  const c = scene.add.container(x, y);
  const pw = 128 * u, ph = 58 * u;
  const g = scene.add.graphics();
  g.fillStyle(0x000000, 0.12).fillRoundedRect(0, 4 * u, pw, ph, ph / 2);
  g.fillStyle(0xffffff, 0.95).fillRoundedRect(0, 0, pw, ph, ph / 2);
  const star = scene.add.image(ph / 2 + 2 * u, ph / 2, "star");
  star.setScale((ph * 0.9) / star.width);
  const t = label(scene, ph + 6 * u, ph / 2, String(save.stars), 32 * u, "#e65100").setOrigin(0, 0.5);
  c.add([g, star, t]);
  return {
    c, w: pw, h: ph,
    refresh() {
      t.setText(String(save.stars));
      scene.tweens.add({ targets: c, scale: 1.15, duration: 110, yoyo: true });
    },
  };
}

export function addStars(n: number, game?: string) {
  save.stars += n;
  if (game) save.played[game] = (save.played[game] ?? 0) + 1;
  persist();
}

let skyMade = false;
/** Day sky, distant mountains, hills, grass and flowers, filling the screen. Returns the y where grass starts. */
export function backdrop(scene: Phaser.Scene, u: number, opts: { mountains?: boolean } = {}) {
  const { width: w, height: h } = scene.scale;
  if (!skyMade && !scene.textures.exists("skyday")) {
    const t = scene.textures.createCanvas("skyday", 4, 256)!;
    const ctx = t.getContext();
    const g = ctx.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, "#b9d8ea");
    g.addColorStop(1, "#f1f6f2");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 4, 256);
    t.refresh();
    skyMade = true;
  }
  scene.add.image(0, 0, "skyday").setOrigin(0).setDisplaySize(w, h).setDepth(-10);
  const groundH = 64 * u;
  const grassTop = h - groundH;
  const s = (u / DPR) * 1.1; // art scale relative to logical size
  const sun = scene.add.image(w - 90 * u, 90 * u, "sun").setScale((0.7 * u) / RES).setDepth(-9).setAlpha(0.95);
  scene.tweens.add({ targets: sun, angle: { from: -6, to: 6 }, duration: 3000, yoyo: true, repeat: -1, ease: "Sine.inOut" });
  for (const [fx, fy, k, sc, sp] of [[0.15, 0.2, "cloud1", 0.7, 9000], [0.6, 0.12, "cloud2", 0.6, 12000]] as const) {
    const cl = scene.add.image(w * fx, h * fy, k).setScale((sc * u) / RES).setDepth(-9).setAlpha(0.95);
    scene.tweens.add({ targets: cl, x: cl.x + 60 * u, duration: sp, yoyo: true, repeat: -1, ease: "Sine.inOut" });
  }
  if (opts.mountains !== false) {
    const m = scene.add.image(w * 0.3, grassTop - 70 * u, "mountain").setOrigin(0.5, 1).setScale((DPR * s * Math.max(0.55, w / DPR / 1400)) / RES).setDepth(-8).setAlpha(0.9);
    scene.add.image(w * 0.85, grassTop - 70 * u, "mountain").setOrigin(0.5, 1).setScale(m.scaleX * 0.7).setDepth(-8).setAlpha(0.85);
  }
  const k = DPR * s; // canvas pixels per logical art pixel
  const hillScale = k / RES;
  scene.add.tileSprite(0, grassTop + 8 * u, w, 300 * k - 4, "hillsNear").setOrigin(0, 1).setTileScale(hillScale).setDepth(-7);
  scene.add.tileSprite(0, grassTop - 6 * u, w, groundH + 6 * u, "ground").setOrigin(0).setTileScale(((groundH + 6 * u) / 130) / RES).setDepth(-6);
  const rnd = new Phaser.Math.RandomDataGenerator(["kit"]);
  const cols = ["red", "yellow", "blue", "pink", "purple", "orange", "white"];
  for (let i = 0; i < Math.round(w / (40 * u)); i++) {
    scene.add.image(rnd.between(0, w), rnd.between(grassTop + 14 * u, h - 14 * u), `f_${rnd.pick(cols)}`).setScale((0.9 * u) / RES).setDepth(-5);
  }
  return grassTop;
}

export function confetti(scene: Phaser.Scene) {
  return scene.add.particles(0, 0, "conf", {
    speed: { min: 300, max: 750 }, angle: { min: 200, max: 340 }, gravityY: 900, rotate: { min: 0, max: 360 },
    lifespan: 2200, scale: { min: 0.6, max: 1.1 }, tint: [0xef5350, 0xffca28, 0x66bb6a, 0x42a5f5, 0xab47bc, 0xf06292],
    emitting: false,
  }).setDepth(100);
}

export function sparkles(scene: Phaser.Scene) {
  return scene.add.particles(0, 0, "spark", {
    speed: { min: 120, max: 320 }, scale: { start: 0.7, end: 0 }, lifespan: 650, rotate: { min: 0, max: 180 },
    tint: [0xfff59d, 0xffffff, 0x81d4fa, 0xf8bbd0, 0xc5e1a5], emitting: false,
  }).setDepth(90);
}

/** Leave the current screen and open the home screen. */
export function goHome(scene: Phaser.Scene) {
  sfx.whoosh();
  try {
    speechSynthesis.cancel();
  } catch {
    /* no speech */
  }
  controls.left = controls.right = controls.jump = false;
  for (const k of ["Sky", "World", "UI"]) if (k !== scene.scene.key && scene.scene.isActive(k)) scene.scene.stop(k);
  scene.scene.start("Hub");
}

export const GREEN = BRAND_GREEN;

/** Draw the picture for a word in a box: our own drawing when there is one, otherwise its emoji. */
export function picture(scene: Phaser.Scene, word: string, x: number, y: number, boxW: number, boxH: number): Phaser.GameObjects.Image | Phaser.GameObjects.Text {
  const key = ART_PICS[word];
  if (key && scene.textures.exists(key)) {
    const img = scene.add.image(x, y, key);
    img.setScale(Math.min(boxW / img.width, boxH / img.height));
    return img;
  }
  const size = Math.min(boxW, boxH) * 0.82;
  return scene.add.text(x, y, EMOJI_PICS[word] ?? "❓", { fontFamily: EMOJI_FONT, fontSize: `${Math.round(size)}px`, padding: { top: size * 0.1, bottom: size * 0.1 } }).setOrigin(0.5);
}
