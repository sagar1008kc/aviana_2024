// Story settings for Brave Heart Theater: a bedroom (day and night), a classroom, a playground and a kitchen.
// Drawn with shapes at runtime, so they stay sharp on any screen and need no extra pictures or memory.

import Phaser from "phaser";
import { FONT } from "../config";
import type { SceneKind } from "../stories";

export interface StageBox {
  x: number;
  y: number;
  w: number;
  h: number;
  /** Where feet rest. */
  ground: number;
}

/** How high a kitchen table top is above the ground, as a fraction of the stage height (props use it as `y`). */
export const TABLE_Y = 0.2;

/**
 * Paint a setting behind the actors. Returns what was added, so the caller can clip it to the stage.
 * The meadow needs nothing: the sky and hills behind the stage show through.
 */
export function paintRoom(scene: Phaser.Scene, kind: SceneKind, b: StageBox, u: number): Phaser.GameObjects.GameObject[] {
  if (kind === "meadow") return [];
  const g = scene.add.graphics();
  const out: Phaser.GameObjects.GameObject[] = [g];
  const { x, y, w, h, ground } = b;
  const X = (f: number) => x + f * w;
  const Y = (f: number) => y + f * h;
  /** Where the back wall meets the floor. */
  const wb = ground - h * 0.16;

  const floorPlanks = (fill: number, line: number) => {
    g.fillStyle(fill, 1).fillRect(x, wb, w, y + h - wb);
    g.lineStyle(2 * u, line, 0.8);
    for (let yy = wb + 16 * u, k = 0; yy < y + h; yy += 18 * u, k++) {
      g.lineBetween(x, yy, x + w, yy);
      for (let xx = x + ((k % 2) * 60 + 20) * u; xx < x + w; xx += 120 * u) g.lineBetween(xx, yy - 18 * u, xx, yy);
    }
  };
  const window = (wx: number, wy: number, ww: number, wh: number, night: boolean, curtain: number) => {
    g.fillStyle(0xffffff, 1).fillRoundedRect(wx - 6 * u, wy - 6 * u, ww + 12 * u, wh + 12 * u, 8 * u);
    g.fillStyle(night ? 0x1a237e : 0xb3e5fc, 1).fillRect(wx, wy, ww, wh);
    if (night) {
      g.fillStyle(0xfff59d, 1).fillCircle(wx + ww * 0.7, wy + wh * 0.32, wh * 0.14);
      g.fillStyle(0x1a237e, 1).fillCircle(wx + ww * 0.76, wy + wh * 0.27, wh * 0.12);
      for (const [fx, fy] of [[0.2, 0.2], [0.35, 0.6], [0.55, 0.15], [0.15, 0.75], [0.8, 0.75]]) g.fillStyle(0xffffff, 0.9).fillCircle(wx + ww * fx, wy + wh * fy, 2.2 * u);
    } else {
      g.fillStyle(0xffffff, 0.95);
      for (const [fx, fy, r] of [[0.3, 0.35, 0.12], [0.42, 0.3, 0.15], [0.55, 0.36, 0.11], [0.75, 0.7, 0.09], [0.84, 0.66, 0.11]]) g.fillCircle(wx + ww * fx, wy + wh * fy, wh * r);
    }
    g.fillStyle(0xffffff, 1).fillRect(wx + ww / 2 - 3 * u, wy, 6 * u, wh).fillRect(wx, wy + wh / 2 - 3 * u, ww, 6 * u);
    g.fillStyle(curtain, 1);
    g.fillTriangle(wx - 12 * u, wy - 10 * u, wx + ww * 0.32, wy - 10 * u, wx - 12 * u, wy + wh + 18 * u);
    g.fillTriangle(wx + ww + 12 * u, wy - 10 * u, wx + ww * 0.68, wy - 10 * u, wx + ww + 12 * u, wy + wh + 18 * u);
    g.fillRect(wx - 16 * u, wy - 16 * u, ww + 32 * u, 8 * u);
  };
  const books = (sx: number, sy: number, sw: number) => {
    g.fillStyle(0x8d6e63, 1).fillRect(sx, sy, sw, 7 * u);
    const cols = [0xef5350, 0x42a5f5, 0x66bb6a, 0xffca28, 0xab47bc, 0x26a69a];
    const bw = Math.max(6 * u, sw / 9);
    for (let i = 0, bx = sx + 5 * u; bx + bw < sx + sw - 4 * u; i++, bx += bw + 3 * u) {
      const bh = (22 + ((i * 7) % 12)) * u;
      g.fillStyle(cols[i % cols.length], 1).fillRect(bx, sy - bh, bw, bh);
      g.fillStyle(0xffffff, 0.5).fillRect(bx + 1.5 * u, sy - bh + 4 * u, bw - 3 * u, 2.5 * u);
    }
  };

  switch (kind) {
    case "bedroom":
    case "night": {
      const night = kind === "night";
      g.fillStyle(night ? 0x3f4a8a : 0xf3e5f5, 1).fillRect(x, y, w, wb - y);
      g.fillStyle(night ? 0x5262a8 : 0xe7d3ee, 1);
      for (let yy = y + 20 * u, r = 0; yy < wb - 10 * u; yy += 34 * u, r++) {
        for (let xx = x + (r % 2 ? 17 : 0) * u; xx < x + w; xx += 34 * u) g.fillCircle(xx, yy, 3.5 * u);
      }
      g.fillStyle(night ? 0x2f3a75 : 0xce93d8, 1).fillRect(x, wb - 6 * u, w, 9 * u);
      floorPlanks(night ? 0x6d5040 : 0xdeb887, night ? 0x5a4033 : 0xc9a06a);
      window(X(0.11), Y(0.2), w * 0.19, h * 0.3, night, night ? 0x7e57c2 : 0xf48fb1);
      books(X(0.39), Y(0.32), w * 0.17);
      if (night) {
        // A little lamp on the shelf, glowing.
        const lx = X(0.39) + w * 0.17 - 16 * u, ly = Y(0.32);
        g.fillStyle(0xfff59d, 0.18).fillCircle(lx, ly - 22 * u, 70 * u);
        g.fillStyle(0xfff59d, 0.3).fillCircle(lx, ly - 22 * u, 36 * u);
        g.fillStyle(0xffb74d, 1).fillTriangle(lx - 13 * u, ly - 14 * u, lx + 13 * u, ly - 14 * u, lx, ly - 36 * u);
        g.fillStyle(0x8d6e63, 1).fillRect(lx - 2 * u, ly - 14 * u, 4 * u, 14 * u);
      } else {
        // A star picture on the wall.
        const px = X(0.64), py = Y(0.24), ps = h * 0.11;
        g.fillStyle(0xffffff, 1).fillRect(px - ps / 2 - 5 * u, py - ps / 2 - 5 * u, ps + 10 * u, ps + 10 * u);
        g.fillStyle(0x80deea, 1).fillRect(px - ps / 2, py - ps / 2, ps, ps);
        const star = new Phaser.Geom.Polygon(Array.from({ length: 10 }, (_, i) => {
          const a = -Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? ps * 0.18 : ps * 0.4;
          return new Phaser.Geom.Point(px + Math.cos(a) * r, py + Math.sin(a) * r);
        }));
        g.fillStyle(0xffca28, 1).fillPoints(star.points, true);
      }
      // Bed on the right, headboard against the wall.
      const bx = X(0.66), bw = w * 0.28, top = wb - h * 0.12;
      g.fillStyle(0x8d6e63, 1).fillRoundedRect(bx + bw - 16 * u, top - h * 0.12, 16 * u, wb + h * 0.07 - (top - h * 0.12), 6 * u);
      g.fillStyle(0x6d4c41, 1).fillRect(bx + 6 * u, wb + h * 0.02, 8 * u, h * 0.05);
      g.fillStyle(0xffffff, 1).fillRect(bx, top, bw - 16 * u, h * 0.06);
      g.fillStyle(night ? 0x5c6bc0 : 0x64b5f6, 1).fillRoundedRect(bx, top + h * 0.035, bw - 16 * u, h * 0.1, 8 * u);
      g.fillStyle(0xffffff, 0.35);
      for (let k = 0; k < 4; k++) g.fillCircle(bx + (bw - 16 * u) * (0.15 + k * 0.22), top + h * 0.085, 5 * u);
      g.fillStyle(0xfafafa, 1).fillEllipse(bx + bw - 16 * u - w * 0.045, top - 2 * u, w * 0.075, h * 0.055);
      // Round rug.
      g.fillStyle(night ? 0x7e57c2 : 0xf8bbd0, 0.9).fillEllipse(X(0.42), (wb + ground) / 2 + 6 * u, w * 0.44, (ground - wb) * 0.75);
      g.lineStyle(3 * u, 0xffffff, 0.6).strokeEllipse(X(0.42), (wb + ground) / 2 + 6 * u, w * 0.36, (ground - wb) * 0.55);
      if (night) g.fillStyle(0x0d1340, 0.22).fillRect(x, y, w, h);
      break;
    }
    case "classroom": {
      g.fillStyle(0xfff8e1, 1).fillRect(x, y, w, wb - y);
      g.fillStyle(0xffcc80, 1).fillRect(x, wb - 6 * u, w, 9 * u);
      // Tiled floor.
      g.fillStyle(0xcfd8dc, 1).fillRect(x, wb, w, y + h - wb);
      g.lineStyle(2 * u, 0xb0bec5, 1);
      for (let yy = wb + 22 * u; yy < y + h; yy += 22 * u) g.lineBetween(x, yy, x + w, yy);
      for (let xx = x + 30 * u; xx < x + w; xx += 44 * u) g.lineBetween(xx, wb, xx, y + h);
      // Bunting.
      const flags = [0xef5350, 0xffca28, 0x66bb6a, 0x42a5f5, 0xab47bc];
      const fy = Y(0.11), fw = 26 * u;
      for (let i = 0, fx = x + 10 * u; fx < x + w - fw; i++, fx += fw + 6 * u) g.fillStyle(flags[i % flags.length], 1).fillTriangle(fx, fy, fx + fw, fy, fx + fw / 2, fy + 22 * u);
      // Chalkboard.
      const bx = X(0.29), by = Y(0.18), bw = w * 0.42, bh = h * 0.3;
      g.fillStyle(0x8d6e63, 1).fillRoundedRect(bx - 8 * u, by - 8 * u, bw + 16 * u, bh + 16 * u, 8 * u);
      g.fillStyle(0x2e7d32, 1).fillRect(bx, by, bw, bh);
      g.fillStyle(0x8d6e63, 1).fillRect(bx, by + bh + 8 * u, bw, 6 * u);
      g.fillStyle(0xffffff, 1).fillRect(bx + bw * 0.7, by + bh + 3 * u, 18 * u, 5 * u);
      const chalk = scene.add.text(bx + bw / 2, by + bh / 2, "A B C   1 2 3\n☺  +  =", {
        fontFamily: FONT, fontSize: `${Math.round(Math.min(bh * 0.26, bw / 9))}px`, color: "#f1f8e9", align: "center", fontStyle: "600",
      }).setOrigin(0.5).setAlpha(0.9);
      out.push(chalk);
      // Clock.
      const cx = X(0.83), cy = Y(0.27), cr = Math.min(h * 0.075, w * 0.05);
      g.fillStyle(0xffffff, 1).fillCircle(cx, cy, cr);
      g.lineStyle(4 * u, 0x546e7a, 1).strokeCircle(cx, cy, cr);
      g.lineStyle(3 * u, 0x263238, 1).lineBetween(cx, cy, cx, cy - cr * 0.7).lineBetween(cx, cy, cx + cr * 0.45, cy);
      // Cubby shelves with coloured boxes.
      const sx = X(0.07), sw = w * 0.16, sy = wb - h * 0.2;
      g.fillStyle(0xbcaaa4, 1).fillRect(sx, sy, sw, wb - sy);
      const box = [0xef9a9a, 0x90caf9, 0xa5d6a7, 0xfff59d];
      for (let r = 0; r < 2; r++) for (let c = 0; c < 2; c++) g.fillStyle(box[r * 2 + c], 1).fillRect(sx + 6 * u + c * (sw / 2), sy + 6 * u + r * ((wb - sy) / 2), sw / 2 - 12 * u, (wb - sy) / 2 - 12 * u);
      // A small desk at the back.
      const dx = X(0.76), dw = w * 0.16, dy = wb - h * 0.11;
      g.fillStyle(0xa1887f, 1).fillRect(dx, dy, dw, 9 * u);
      g.fillStyle(0x795548, 1).fillRect(dx + 6 * u, dy + 9 * u, 6 * u, wb + h * 0.02 - dy - 9 * u).fillRect(dx + dw - 12 * u, dy + 9 * u, 6 * u, wb + h * 0.02 - dy - 9 * u);
      books(dx + dw * 0.15, dy, dw * 0.5);
      break;
    }
    case "playground": {
      // A white fence along the back, then a slide on the left and swings on the right.
      const fTop = wb - h * 0.1;
      g.fillStyle(0xffffff, 0.9);
      for (let xx = x + 6 * u; xx < x + w; xx += 26 * u) {
        g.fillRect(xx, fTop, 12 * u, wb - fTop);
        g.fillTriangle(xx, fTop, xx + 12 * u, fTop, xx + 6 * u, fTop - 8 * u);
      }
      g.fillRect(x, fTop + 10 * u, w, 7 * u).fillRect(x, wb - 18 * u, w, 7 * u);
      // Sandpit.
      g.fillStyle(0xffe082, 1).fillEllipse(X(0.5), ground + (y + h - ground) * 0.35, w * 0.3, (y + h - ground) * 0.8);
      // Slide.
      const lx = X(0.1), top = wb - h * 0.36, pw = w * 0.07;
      g.lineStyle(5 * u, 0x78909c, 1).lineBetween(lx, ground, lx, top).lineBetween(lx + pw, ground, lx + pw, top);
      for (let yy = ground - 16 * u; yy > top + 6 * u; yy -= 18 * u) g.lineBetween(lx, yy, lx + pw, yy);
      g.fillStyle(0x42a5f5, 1).fillRect(lx - 4 * u, top - 6 * u, pw + 8 * u, 10 * u);
      g.fillStyle(0xff7043, 1).fillPoints([
        new Phaser.Geom.Point(lx + pw, top - 4 * u), new Phaser.Geom.Point(lx + pw + 12 * u, top - 4 * u),
        new Phaser.Geom.Point(lx + pw + w * 0.16, ground - 6 * u), new Phaser.Geom.Point(lx + pw + w * 0.16 - 4 * u, ground + 4 * u),
        new Phaser.Geom.Point(lx + pw + w * 0.13, ground + 4 * u),
      ], true);
      // Swings.
      const sx1 = X(0.74), sx2 = X(0.94), sTop = wb - h * 0.4;
      g.lineStyle(7 * u, 0xe53935, 1).lineBetween(sx1 - 14 * u, ground, sx1, sTop).lineBetween(sx2 + 14 * u, ground, sx2, sTop).lineBetween(sx1, sTop, sx2, sTop);
      for (const f of [0.3, 0.7]) {
        const cx = sx1 + (sx2 - sx1) * f, seat = ground - h * 0.12;
        g.lineStyle(2.5 * u, 0x607d8b, 1).lineBetween(cx - 12 * u, sTop, cx - 12 * u, seat).lineBetween(cx + 12 * u, sTop, cx + 12 * u, seat);
        g.fillStyle(0xffca28, 1).fillRoundedRect(cx - 16 * u, seat, 32 * u, 7 * u, 3 * u);
      }
      break;
    }
    case "kitchen": {
      g.fillStyle(0xe0f7fa, 1).fillRect(x, y, w, wb - y);
      // Checked floor.
      const t = 26 * u;
      g.fillStyle(0xfafafa, 1).fillRect(x, wb, w, y + h - wb);
      g.fillStyle(0xb0bec5, 1);
      for (let yy = wb, r = 0; yy < y + h; yy += t, r++) for (let xx = x + (r % 2) * t; xx < x + w; xx += 2 * t) g.fillRect(xx, yy, t, Math.min(t, y + h - yy));
      // Counter and cupboards along the back wall, with tiles above.
      const cx0 = X(0.3), cx1 = X(0.95), cTop = wb - h * 0.2;
      g.fillStyle(0xffffff, 1).fillRect(cx0, cTop - h * 0.12, cx1 - cx0, h * 0.12);
      g.lineStyle(1.5 * u, 0xb2ebf2, 1);
      for (let xx = cx0; xx < cx1; xx += 18 * u) g.lineBetween(xx, cTop - h * 0.12, xx, cTop);
      for (let yy = cTop - h * 0.12; yy < cTop; yy += 18 * u) g.lineBetween(cx0, yy, cx1, yy);
      g.fillStyle(0xa1887f, 1).fillRect(cx0, cTop, cx1 - cx0, wb - cTop);
      g.fillStyle(0xeceff1, 1).fillRect(cx0 - 4 * u, cTop - 4 * u, cx1 - cx0 + 8 * u, 9 * u);
      g.lineStyle(2 * u, 0x8d6e63, 1);
      for (let xx = cx0 + (cx1 - cx0) / 4; xx < cx1 - 4 * u; xx += (cx1 - cx0) / 4) g.lineBetween(xx, cTop + 10 * u, xx, wb - 6 * u);
      g.fillStyle(0xffe082, 1);
      for (let xx = cx0 + (cx1 - cx0) / 8; xx < cx1; xx += (cx1 - cx0) / 4) g.fillCircle(xx + 10 * u, cTop + (wb - cTop) / 2, 3.5 * u);
      window(X(0.52), Y(0.17), w * 0.18, h * 0.2, false, 0xef5350);
      // A pot plant on the counter.
      g.fillStyle(0xff8a65, 1).fillRect(X(0.86), cTop - 22 * u, 20 * u, 18 * u);
      g.fillStyle(0x66bb6a, 1).fillCircle(X(0.86) + 10 * u, cTop - 30 * u, 13 * u).fillCircle(X(0.86) + 2 * u, cTop - 26 * u, 9 * u).fillCircle(X(0.86) + 19 * u, cTop - 26 * u, 9 * u);
      // Fridge.
      const fx = X(0.08), fw = w * 0.15, fTop = Y(0.2);
      g.fillStyle(0xeceff1, 1).fillRoundedRect(fx, fTop, fw, wb + h * 0.02 - fTop, 10 * u);
      g.lineStyle(3 * u, 0xb0bec5, 1).strokeRoundedRect(fx, fTop, fw, wb + h * 0.02 - fTop, 10 * u).lineBetween(fx, fTop + (wb - fTop) * 0.38, fx + fw, fTop + (wb - fTop) * 0.38);
      g.fillStyle(0x90a4ae, 1).fillRect(fx + fw - 12 * u, fTop + 14 * u, 5 * u, 26 * u).fillRect(fx + fw - 12 * u, fTop + (wb - fTop) * 0.45, 5 * u, 34 * u);
      // Table in the middle, in front: things in kitchen stories stand on it.
      const tx0 = X(0.37), tx1 = X(0.65), ty = ground - h * TABLE_Y;
      g.fillStyle(0x795548, 1).fillRect(tx0 + 8 * u, ty, 9 * u, ground - ty).fillRect(tx1 - 17 * u, ty, 9 * u, ground - ty);
      g.fillStyle(0xbcaaa4, 1).fillRoundedRect(tx0, ty - 4 * u, tx1 - tx0, 12 * u, 4 * u);
      g.fillStyle(0xef9a9a, 1).fillRect(tx0 + 4 * u, ty - 4 * u, tx1 - tx0 - 8 * u, 5 * u);
      break;
    }
  }
  return out;
}
