/** Builds a level's picture: room, props and suspects, with the points the reveal spotlights. */
import type { Level } from "./levels";
import { dog, person, type Drawn, type Pt } from "./people";
import { propSvg, roomSvg } from "./rooms";

export const W = 800;
export const H = 500;
export const FOOT = 470;

export interface Built {
  /** The whole scene as SVG markup (without the outer <svg>). */
  body: string;
  /** Each suspect's tap box, badge point and anchors, by id. */
  suspects: Record<string, { box: Drawn["box"]; badge: Pt; anchors: Record<string, Pt> }>;
  /** Named points on props. */
  props: Record<string, Pt>;
}

export function buildScene(level: Level): Built {
  const props: Record<string, Pt> = {};
  let propSvgs = "";
  for (const p of level.props) {
    const d = propSvg(p);
    propSvgs += d.svg;
    Object.assign(props, d.anchors);
  }
  const suspects: Built["suspects"] = {};
  const people: string[] = [];
  for (const s of level.suspects) {
    const d = s.pet ? dog(s.pet, s.x, FOOT) : person(s.look!, s.x, FOOT);
    people.push(d.svg);
    suspects[s.id] = { box: d.box, badge: [d.anchors.top[0], Math.max(22, d.anchors.top[1] - 22)], anchors: d.anchors };
  }
  return { body: roomSvg(level.room) + propSvgs + people.join(""), suspects, props };
}

/** Resolves a reveal spot like "sam.mouth" or "prop.jar" to a point. */
export function spot(b: Built, at: string): Pt | undefined {
  const [who, name] = at.split(".");
  return who === "prop" ? b.props[name] : b.suspects[who]?.anchors[name];
}

export const sceneSvg = (level: Level, b = buildScene(level)) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet" aria-hidden="true" focusable="false">${b.body}</svg>`;

export const TAG_H = 28;
type Box = { x: number; y: number; w: number; h: number };
const hit = (a: Box, b: Box) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

/** Puts each spotlight's label above, below or beside it, wherever it overlaps no other label or spotlight. */
export function placeTags(spots: { p: [number, number]; label: string }[], R: number) {
  const placed: (Box & { label: string })[] = [];
  const circles: Box[] = spots.map(({ p }) => ({ x: p[0] - R, y: p[1] - R, w: R * 2, h: R * 2 }));
  for (const { p, label } of spots) {
    const w = label.length * 9.6 + 28;
    const clampX = (x: number) => Math.max(4, Math.min(W - w - 4, x));
    const clampY = (y: number) => Math.max(4, Math.min(H - TAG_H - 4, y));
    const tries: Box[] = [
      { x: clampX(p[0] - w / 2), y: clampY(p[1] - R - TAG_H - 6), w, h: TAG_H },
      { x: clampX(p[0] - w / 2), y: clampY(p[1] + R + 6), w, h: TAG_H },
      { x: clampX(p[0] + R + 8), y: clampY(p[1] - TAG_H / 2), w, h: TAG_H },
      { x: clampX(p[0] - R - 8 - w), y: clampY(p[1] - TAG_H / 2), w, h: TAG_H },
      { x: clampX(p[0] + R + 8), y: clampY(p[1] - R - TAG_H), w, h: TAG_H },
      { x: clampX(p[0] - R - 8 - w), y: clampY(p[1] + R), w, h: TAG_H },
    ];
    const ok = tries.find((t) => !placed.some((q) => hit(t, q)) && !circles.some((c) => hit(t, c))) ?? tries.find((t) => !placed.some((q) => hit(t, q))) ?? tries[0];
    placed.push({ ...ok, label });
  }
  return placed;
}

