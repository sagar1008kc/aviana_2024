/**
 * Avianaa life-skill cartoons, step 3a: the animation engine.
 *
 * Draws one frame of a cartoon for any moment in time: window.__seek(cartoonId, seconds).
 * Everything is a pure function of time, so render.cjs can step it frame by frame and every
 * frame lines up exactly with the recorded voices. All art is our own, drawn here in SVG.
 */
import React from "react";
import { createRoot } from "react-dom/client";
import { flushSync } from "react-dom";
import { CARTOONS } from "./script.mjs";

// ───────────────────────── maths helpers ─────────────────────────
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a, b, u) => a + (b - a) * u;
const ease = (u) => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2);
const easeOut = (u) => 1 - Math.pow(1 - u, 3);
const hash = (s) => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return (h >>> 0) / 4294967295; };
const INK = "#1D1640";
const FLOOR = 640;

// ───────────────────────── timeline ─────────────────────────
export const TITLE = 2.6; // seconds of title before the first line
const GAP = 0.32;
const TAIL = 0.55;
const FADE = 0.45;
export const END_CARD = 3.2;

function mergeState(prev, beat) {
  const s = { bg: prev.bg, night: prev.night, cam: prev.cam, card: prev.card, fx: prev.fx, cast: {}, props: {} };
  if (beat.bg !== undefined) { s.bg = beat.bg; s.night = !!beat.night; }
  if (beat.cam) s.cam = beat.cam;
  if (beat.card !== undefined) s.card = beat.card;
  if (beat.fx !== undefined) s.fx = beat.fx;
  // A new place starts fresh: only the people the beat names are there, and no objects carry over.
  const moved = beat.bg !== undefined && beat.bg !== prev.bg;
  for (const [id, c] of Object.entries(prev.cast)) s.cast[id] = moved && !(beat.cast ?? {})[id] ? { ...c, hide: true } : { ...c };
  for (const [id, c] of Object.entries(beat.cast ?? {})) s.cast[id] = { ...(s.cast[id] ?? { face: 1, mood: "happy", pose: "stand" }), hide: false, ...c };
  if (!moved) for (const [id, p] of Object.entries(prev.props)) s.props[id] = p;
  for (const [id, p] of Object.entries(beat.props ?? {})) { if (p === false) delete s.props[id]; else s.props[id] = { ...p }; }
  return s;
}

/** Works out when every beat and line happens, from the recorded line lengths. */
export function plan(cartoon, timing) {
  let state = { bg: "park", night: false, cam: [1, 640, 360], card: null, fx: null, cast: {}, props: {} };
  const beats = [];
  let now = 0;
  cartoon.beats.forEach((beat, bi) => {
    const prevBg = state.bg;
    state = mergeState(state, beat);
    const bgChange = bi > 0 && state.bg !== prevBg || (bi > 0 && beat.bg !== undefined && beat.bg === prevBg && false);
    const start = now;
    let t = start + (bi === 0 ? TITLE : bgChange ? FADE + 0.25 : 0.35);
    const lines = (beat.lines ?? []).map((l, li) => {
      const rec = timing[bi][li];
      const line = { ...l, at: t, dur: rec.dur, env: rec.env, file: rec.file };
      t += rec.dur + GAP;
      return line;
    });
    const end = Math.max(t - GAP + TAIL, start + 2.4) + (beat.hold ?? 0);
    beats.push({ start, end, state, lines, bgChange, index: bi });
    now = end;
  });
  return { beats, end: now + END_CARD, speechEnd: now };
}

// ───────────────────────── poses ─────────────────────────
// Arm angles in degrees: [shoulder, elbow], 0 = hanging down, positive = swing forward (toward the face).
const S = Math.sin;
const POSES = {
  stand: () => ({ f: [8, 12], b: [-6, 10] }),
  walk: () => ({ f: [8, 12], b: [-6, 10] }),
  wave: (t) => ({ f: [112, 40 + 22 * S(t * 9)], b: [-6, 10] }),
  point: () => ({ f: [84, 4], b: [-6, 12] }),
  handsUp: (t) => ({ f: [114 + 4 * S(t * 5), 42], b: [-118 - 5 * S(t * 5 + 1), -14], bounce: 6 }),
  show: () => ({ f: [62, 40], b: [55, 44] }),
  stop: () => ({ f: [92, 2], b: [-6, 12], lean: -4 }),
  reach: () => ({ f: [62, 22], b: [58, 26], lean: 6 }),
  scrub: (t) => ({ f: [58 + 6 * S(t * 15), 78], b: [54 + 6 * S(t * 15 + 3), 82], lean: 5 }),
  dry: (t) => ({ f: [52 + 5 * S(t * 11), 84], b: [48 + 5 * S(t * 11 + 2), 86], item: "towel" }),
  eat: (t) => ({ f: [38, 118 + 6 * S(t * 4)], b: [-6, 12], item: "apple" }),
  dig: (t) => ({ f: [52 + 18 * S(t * 5), 18], b: [46 + 18 * S(t * 5 + 0.5), 24], lean: 14, item: "spade" }),
  stomp: (t) => ({ f: [-24, 28], b: [-22, 30], stomp: true, shake: 2.5 * S(t * 40) }),
  crossed: () => ({ f: [32, 112], b: [36, 112], crossed: true }),
  breathe: () => ({ f: [24, 98], b: [20, 100], breathe: true }),
  think: (t) => ({ f: [36, 140], b: [22, 96], headTilt: 6 + 2 * S(t * 1.5) }),
  cheer: (t) => ({ f: [112 + 5 * S(t * 7), 44], b: [-118 - 6 * S(t * 7), -14], bounce: 14, bounceSpeed: 7, t }),
  talk: (t) => ({ f: [42 + 12 * S(t * 2.6), 52 + 10 * S(t * 3.1)], b: [-6, 12] }),
  thumbs: () => ({ f: [58, 96], b: [-6, 12], thumb: true }),
  lookLeft: (t) => ({ f: [8, 12], b: [-6, 10], headLook: S(t * 1.7) > 0 ? -1 : 1 }),
  lookRight: () => ({ f: [8, 12], b: [-6, 10], headTilt: -3 }),
  listen: () => ({ f: [8, 12], b: [-128, -44], headTilt: 9 }),
  oops: () => ({ f: [112, 30], b: [-112, -30], lean: -9 }),
  sorry: () => ({ f: [26, 70], b: [24, 72], headTilt: -7 }),
  draw: (t) => ({ f: [52, 58 + 9 * S(t * 9)], b: [30, 66], lean: 9, item: "crayon" }),
  drop: (t) => ({ f: [64, 34 + 12 * S(t * 4)], b: [-6, 12] }),
  kite: (t) => ({ f: [112 + 4 * S(t * 2), 40], b: [-6, 12] }),
  yawn: () => ({ f: [114, 42], b: [-118, -14], yawn: true, headTilt: -6 }),
  hold: () => ({ f: [46, 62], b: [-6, 12] }),
  brush: (t) => ({ f: [58, 122 + 7 * S(t * 18)], b: [-6, 12] }),
  spit: () => ({ f: [36, 40], b: [30, 44], lean: 18 }),
  grin: () => ({ f: [58, 96], b: [-6, 12], thumb: true }),
  turtle: () => ({ f: [30, 120], b: [-30, -120], lean: 10, headTilt: 16 }),
  high5: () => ({ f: [138, 10], b: [-6, 12] }),
  hugOpen: () => ({ f: [86, 20], b: [-86, -20] }),
  shrug: () => ({ f: [40, 100], b: [-40, -100] }),
  kick: (t) => ({ f: [30, 20], b: [-40, -10], kick: true, lean: -8 }),
  sad: () => ({ f: [2, 8], b: [-2, 6], headTilt: 10, lean: 4 }),
  sit: () => ({ f: [44, 50], b: [-6, 40], crouch: 40 }),
  cover: () => ({ f: [100, 120], b: [-100, -120], headTilt: 6, lean: 6 }),
  sing: (t) => ({ f: [70 + 20 * S(t * 3), 40], b: [-6, 12], headTilt: 6 * S(t * 2.5) }),
  run: () => ({ f: [8, 12], b: [-6, 10] }),
};

const MOODS = {
  happy: { smile: 0.6, brow: 0 },
  excited: { smile: 0.95, brow: -4, eye: 1.08 },
  surprised: { smile: 0.1, brow: -7, eye: 1.15, oh: true },
  angry: { smile: -0.45, brow: 12, red: 0.5 },
  worried: { smile: -0.2, brow: -6, worry: true },
  sad: { smile: -0.55, brow: -6, worry: true, eye: 0.92 },
  calm: { smile: 0.45, brow: 0, lid: 0.35 },
  grumpy: { smile: -0.25, brow: 9 },
  sleepy: { smile: 0.1, brow: 2, lid: 0.55 },
};

// ───────────────────────── characters ─────────────────────────
const LOOKS = {
  sagana: { skin: "#B97A50", skinShade: "#9C6340", hair: "#2E1A10", shirt: "#B59CF5", shirtShade: "#9479E6", pants: "#6A4FD1", shoes: "#FF6B9A", scale: 1.18, style: "pony" },
  sam: { skin: "#F2C9A0", skinShade: "#DDAA7E", hair: "#7A4A22", shirt: "#FFC43D", shirtShade: "#E8A91A", pants: "#3A7BD5", shoes: "#E2412F", scale: 1.14, style: "cap" },
  mom: { skin: "#B97A50", skinShade: "#9C6340", hair: "#24140C", shirt: "#1FB894", shirtShade: "#13987A", pants: "#2B3A67", shoes: "#5A3A2A", scale: 1.42, style: "bun", grown: "f", earring: true },
  dad: { skin: "#8C5530", skinShade: "#73441F", hair: "#1D1410", shirt: "#4A7DF0", shirtShade: "#3462CF", pants: "#3B435D", shoes: "#2B1B14", scale: 1.48, style: "short", beard: true, grown: "m" },
  grandpa: { skin: "#9C6338", skinShade: "#80502A", hair: "#E2DCD2", shirt: "#4CB944", shirtShade: "#3A9A33", pants: "#6B5B4B", shoes: "#4A3424", scale: 1.38, style: "bald", glasses: true, mustache: true, grown: "m" },
  teacher: { skin: "#C48A5C", skinShade: "#A87044", hair: "#3B2618", shirt: "#8358F0", shirtShade: "#6534D9", pants: "#2B3A67", shoes: "#5A3A2A", scale: 1.42, style: "bun", glasses: true, grown: "f", earring: true },
  auntie: { skin: "#B07040", skinShade: "#93592F", hair: "#2B1B14", shirt: "#E2459A", shirtShade: "#B8237A", pants: "#4F22B8", shoes: "#5A3A2A", scale: 1.4, style: "long", grown: "f", earring: true },
  helper: { skin: "#D9A57A", skinShade: "#BE8A5F", hair: "#3B2618", shirt: "#E8432E", shirtShade: "#C23220", pants: "#3B435D", shoes: "#2B1B14", scale: 1.44, style: "short", grown: "m", nameBadge: true },
  stranger: { skin: "#E6B98F", skinShade: "#CC9C72", hair: "#6B4A2E", shirt: "#8A8F9E", shirtShade: "#6E7382", pants: "#4E5878", shoes: "#2B1B14", scale: 1.46, style: "short", grown: "m" },
  leo: { skin: "#6B3F22", skinShade: "#56321A", hair: "#1D1410", shirt: "#1FC9A0", shirtShade: "#13987A", pants: "#3A4A8A", shoes: "#FFC43D", scale: 1.12, style: "short" },
  maya: { skin: "#7A4A2A", skinShade: "#633A20", hair: "#1D1410", shirt: "#FF8A3D", shirtShade: "#E06A1F", pants: "#4F22B8", shoes: "#1FC9A0", scale: 1.16, style: "puffs" },
  max: { skin: "#F5D2B0", skinShade: "#E0B48E", hair: "#E8B83A", shirt: "#6E6894", shirtShade: "#56507A", pants: "#3B435D", shoes: "#2FA84F", scale: 1.2, style: "spiky" },
};
const PJ = { shirt: "#7FB8F0", shirtShade: "#5E9BDD", pants: "#7FB8F0" };

function Limb({ x, y, a1, a2, l1, l2, w, color, shade, hand, children }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${-a1})`}>
      <rect x={-w / 2} y={-w / 2} width={w} height={l1 + w / 2} rx={w / 2} fill={color} stroke={INK} strokeWidth="3" />
      <g transform={`translate(0 ${l1}) rotate(${-a2})`}>
        <rect x={-w / 2 + 1} y={-w / 2} width={w - 2} height={l2 + w / 2} rx={w / 2} fill={shade} stroke={INK} strokeWidth="3" />
        <g transform={`translate(0 ${l2})`}>
          <circle r={w * 0.62} fill={hand} stroke={INK} strokeWidth="3" />
          {children}
        </g>
      </g>
    </g>
  );
}

function Item({ kind, t }) {
  if (kind === "towel") return <g transform={`rotate(${10 * S(t * 11)})`}><rect x="-26" y="-10" width="52" height="34" rx="6" fill="#FF8FB1" stroke={INK} strokeWidth="3" /><path d="M-26 14h52" stroke="#fff" strokeWidth="4" /></g>;
  if (kind === "apple") return <g><circle cx="10" cy="-6" r="13" fill="#E8432E" stroke={INK} strokeWidth="3" /><path d="M10-19c2-6 6-8 10-8" stroke="#3B8A2E" strokeWidth="4" fill="none" strokeLinecap="round" /></g>;
  if (kind === "spade") return <g transform="rotate(30)"><rect x="-3" y="-6" width="6" height="46" rx="3" fill="#C7864A" stroke={INK} strokeWidth="2.5" /><path d="M-13 38h26l-4 22h-18z" fill="#9AA6B8" stroke={INK} strokeWidth="2.5" strokeLinejoin="round" /></g>;
  if (kind === "crayon") return <g transform="rotate(-40)"><rect x="-4" y="-4" width="8" height="34" rx="2" fill="#E2459A" stroke={INK} strokeWidth="2.5" /><path d="M-4 30h8l-4 9z" fill="#E2459A" stroke={INK} strokeWidth="2" strokeLinejoin="round" /></g>;
  if (THINGS[kind]) return <g transform="scale(.45) translate(0 20)">{THINGS[kind]({ t, p: {} })}</g>;
  if (kind === "brush") return <g transform="rotate(-80)"><rect x="-4" y="-46" width="8" height="58" rx="4" fill="#3AA8F5" stroke={INK} strokeWidth="2.5" /><rect x="-7" y="-60" width="14" height="16" rx="3" fill="#fff" stroke={INK} strokeWidth="2.5" /><rect x="-6" y="-66" width="12" height="7" rx="3" fill="#9EE7FF" stroke={INK} strokeWidth="2" /></g>;
  return null;
}

/** A child or a grown-up, drawn facing right; flipped with face = -1. */
function Person({ id, x, y = FLOOR, face, pose, mood, mouth, t, walk, moving, muddy, pajamas, item, talking, holding, appear = 1 }) {
  const L0 = LOOKS[id];
  const L = pajamas ? { ...L0, ...PJ } : L0;
  const P = (POSES[pose] ?? POSES.stand)(t);
  const M = MOODS[mood] ?? MOODS.happy;
  const s = L.scale * appear;
  const seed = hash(id) * 10;
  // walk cycle
  const ph = walk;
  const legA = moving ? 26 * S(ph) * (pose === "run" ? 1.4 : 1) : P.stomp ? 18 * Math.max(0, S(t * 9)) : 0;
  const kick = P.kick ? -50 * Math.max(0, S(clamp((t % 1.6) / 0.6) * Math.PI)) : 0;
  const armSwing = moving ? 24 * S(ph) : 0;
  let bounce = moving ? Math.abs(S(ph)) * 5 : 0;
  if (P.bounce && !moving) bounce += Math.abs(S(t * (P.bounceSpeed ?? 5))) * P.bounce;
  if (P.stomp) bounce += Math.max(0, S(t * 9)) * 6;
  const breath = P.breathe ? (S((t * 2 * Math.PI) / 8 - Math.PI / 2) + 1) / 2 : 0.5 + 0.5 * S(t * 2 + seed);
  const chest = P.breathe ? 1 + breath * 0.07 : 1 + breath * 0.012;
  const lean = (P.lean ?? 0) + (talking ? 1.5 * S(t * 6) : 0);
  let fArm = moving && pose === "walk" || moving && pose === "stand" ? [armSwing + 6, 14] : P.f;
  let bArm = moving && pose === "walk" || moving && pose === "stand" ? [-armSwing - 4, 12] : P.b;
  if (holding === "giver") fArm = [42, 4];
  if (holding === "taker") bArm = [-44, -6];
  // face
  const blinkT = (t + seed) % (3.3 + seed * 0.2);
  const blink = blinkT < 0.13 && !window.__poster ? 0.1 : 1;
  const lid = M.lid ?? 0;
  const eyeY = (M.eye ?? 1) * blink * (1 - lid);
  const yawning = P.yawn && !talking;
  const open = yawning ? 0.95 * clamp(S(clamp(t % 4 / 1.8) * Math.PI)) : mouth;
  const headLook = P.headLook ?? 1;
  const headTilt = (P.headTilt ?? 0) + (talking ? 3 * mouth : 0);
  const red = M.red ?? 0;
  const skinTone = red ? mix(L.skin, "#E0533F", red * (0.6 + 0.2 * S(t * 4))) : L.skin;

  const hipY = -96, shY = -188, headY = -258;
  return (
    <g transform={`translate(${x + (P.shake ?? 0)} ${y}) scale(${face * s} ${s})`}>
      <ellipse cx="0" cy="2" rx="52" ry="10" fill={INK} opacity=".13" />
      <g transform={`translate(0 ${-bounce + (P.crouch ?? 0)}) rotate(${lean} 0 ${hipY})`}>
        {/* back leg */}
        <g transform={`translate(-8 ${hipY}) rotate(${legA})`}>
          <rect x="-13" y="-6" width="26" height="92" rx="12" fill={shade(L.pants)} stroke={INK} strokeWidth="3" />
          <ellipse cx="9" cy="88" rx="22" ry="11" fill={shade(L.shoes)} stroke={INK} strokeWidth="3" />
        </g>
        {/* back arm */}
        <Limb x={-14} y={shY + 6} a1={bArm[0]} a2={bArm[1]} l1={46} l2={42} w={20} color={L.shirtShade} shade={L.shirtShade} hand={L.skinShade} />
        {/* front leg */}
        <g transform={`translate(8 ${hipY}) rotate(${-legA + kick})`}>
          <rect x="-13" y="-6" width="26" height="92" rx="12" fill={L.pants} stroke={INK} strokeWidth="3" />
          <ellipse cx="9" cy="88" rx="22" ry="11" fill={L.shoes} stroke={INK} strokeWidth="3" />
          <path d="M-6 84h20" stroke="#fff" strokeWidth="3" opacity=".6" />
        </g>
        {/* body */}
        <g transform={`translate(0 ${hipY}) scale(${chest} 1) translate(0 ${-hipY})`}>
          {L.grown ? (
            <path d={`M-40 ${hipY + 8}C-44 ${hipY - 40}-40 ${shY - 6}-22 ${shY - 12}H22C40 ${shY - 6} 44 ${hipY - 40} 40 ${hipY + 8}Z`} fill={L.shirt} stroke={INK} strokeWidth="3.5" />
          ) : (
            <path d={`M-38 ${hipY + 6}C-41 ${hipY - 36}-38 ${shY - 4}-22 ${shY - 10}H22C38 ${shY - 4} 41 ${hipY - 36} 38 ${hipY + 6}Z`} fill={L.shirt} stroke={INK} strokeWidth="3.5" />
          )}
          <path d={`M-30 ${hipY}C-32 ${hipY - 30}-30 ${shY}-18 ${shY - 6}`} stroke={L.shirtShade} strokeWidth="10" fill="none" opacity=".7" strokeLinecap="round" />
          {id === "sam" && !pajamas && <path d="m6 -158 6 12 13 2-9.5 9 2.2 13L6 -128l-11.7 6 2.2-13-9.5-9 13-2z" fill="#fff" stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />}
          {id === "sagana" && <path d="M6 -150c-6-8-18-2-12 7l12 10 12-10c6-9-6-15-12-7Z" fill="#FF8FB1" stroke={INK} strokeWidth="2.5" />}
          {pajamas && [[-14, -160], [14, -140], [-6, -120], [20, -168]].map(([a, b], i) => <circle key={i} cx={a} cy={b} r="4" fill="#fff" opacity=".85" />)}
          {L.grown === "f" && <path d="M-24 -196c8 10 40 10 48 0" stroke="#fff" strokeWidth="4" fill="none" opacity=".6" />}
          {L.grown === "m" && <path d="M-8 -200l8 14 8-14" stroke={L.shirtShade} strokeWidth="5" fill="none" strokeLinejoin="round" />}
          {L.nameBadge && <g><rect x="2" y="-176" width="30" height="18" rx="3" fill="#fff" stroke={INK} strokeWidth="2.5" /><path d="M7-167h20" stroke={INK} strokeWidth="2" /></g>}
        </g>
        {/* head */}
        <g transform={`translate(0 ${headY}) rotate(${headTilt}) scale(${headLook * 1.12} 1.12)`}>
          <rect x="-11" y="34" width="22" height="22" fill={L.skinShade} />
          {L.style === "pony" && <g transform={`rotate(${10 * S(t * 3 + walk * 0.5)} -44 -16)`}><path d="M-44-22c-26 2-34 30-28 58 4 16 20 22 26 12-12-16-10-44 8-58Z" fill={L.hair} stroke={INK} strokeWidth="3" /><circle cx="-44" cy="-18" r="9" fill="#B59CF5" stroke={INK} strokeWidth="3" /></g>}
          {L.style === "bun" && <circle cx="-30" cy="-50" r="22" fill={L.hair} stroke={INK} strokeWidth="3" />}
          {L.style === "long" && <path d="M-50-30C-70 0-66 50-54 74c14 8 34 6 40-4-18-24-14-60 2-96Z" fill={L.hair} stroke={INK} strokeWidth="3" />}
          {L.style === "puffs" && <><circle cx="-38" cy="-52" r="26" fill={L.hair} stroke={INK} strokeWidth="3" /><circle cx="22" cy="-60" r="24" fill={L.hair} stroke={INK} strokeWidth="3" /></>}
          <circle r="54" fill={skinTone} stroke={INK} strokeWidth="3.5" />
          <path d="M-40 26c18 20 58 20 80 0" stroke={L.skinShade} strokeWidth="8" fill="none" opacity=".45" strokeLinecap="round" />
                    {/* hair */}
          {L.style === "pony" && <path d="M-56 4C-62-40-20-66 14-60c26 4 44 24 42 44-14-12-34-16-52-12-10-12-26-14-36-6-6 8-12 22-24 38Z" fill={L.hair} stroke={INK} strokeWidth="3" />}
          {L.style === "bun" && <path d="M-56 10C-62-40-18-66 18-60c24 6 40 26 38 46-16-14-40-18-62-10-14-6-26 0-34 12-6 8-10 16-16 22Z" fill={L.hair} stroke={INK} strokeWidth="3" />}
          {L.style === "cap" && !pajamas && <g><path d="M-54 0c-6-34 14-58 50-60 30-2 52 18 54 40l-2 6H-52Z" fill="#2FA84F" stroke={INK} strokeWidth="3" /><path d="M38-16c22 0 40 4 44 12-14 6-34 6-46 2Z" fill="#23893F" stroke={INK} strokeWidth="3" strokeLinejoin="round" /><circle cx="-4" cy="-58" r="6" fill="#23893F" stroke={INK} strokeWidth="2.5" /><path d="M-52-6c-6 10-4 22 2 28" stroke={L.hair} strokeWidth="9" strokeLinecap="round" fill="none" /></g>}
          {(L.style === "short" || L.style === "long" || L.style === "puffs") && <path d="M-56 4C-60-36-24-62 12-58c28 4 44 22 44 40-12-8-26-10-40-6-8-8-20-10-30-4-10 6-16 18-22 32Z" fill={L.hair} stroke={INK} strokeWidth="3" />}
          {L.style === "spiky" && <path d="M-56 6C-62-20-50-44-40-48l-2-20 16 12 6-24 14 20 12-22 8 22 18-14-4 24c14 8 24 22 24 36-12-8-28-10-42-6-8-8-22-10-32-4-10 6-16 16-22 30Z" fill={L.hair} stroke={INK} strokeWidth="3" strokeLinejoin="round" />}
          {L.style === "bald" && <path d="M-54 18c-6-14-4-30 4-40M-48-30c4-6 10-8 14-9" stroke={L.hair} strokeWidth="11" strokeLinecap="round" fill="none" />}
          {L.style === "cap" && pajamas && <path d="M-56 4C-60-36-24-62 12-58c28 4 44 22 44 40-12-8-26-10-40-6-8-8-20-10-30-4-10 6-16 18-22 32Z" fill={L.hair} stroke={INK} strokeWidth="3" />}
          <g><ellipse cx="-40" cy="10" rx="9" ry="12" fill={L.skin} stroke={INK} strokeWidth="3" /><path d="M-38 4c-5 2-5 10 0 12" stroke={L.skinShade} strokeWidth="3" fill="none" strokeLinecap="round" /></g>
          {L.earring && <circle cx="-40" cy="26" r="4" fill="#FFC43D" stroke={INK} strokeWidth="1.5" />}
          {/* eyes */}
          <Eye cx={22} cy={-2} rx={9} ry={11 * eyeY} look={3} lidBrow={M.brow} worry={M.worry} brow />
          <Eye cx={-2} cy={-2} rx={7.5} ry={10 * eyeY} look={2} lidBrow={M.brow} worry={M.worry} brow back />
          {L.glasses && <g fill="none" stroke={INK} strokeWidth="3"><circle cx="22" cy="-2" r="15" /><circle cx="-3" cy="-2" r="12" /><path d="M9-4h1M-15-4l-22-4" /></g>}
          {L.beard && <path d="M-36 18c4 30 30 40 56 36 14-2 26-12 30-28-10 10-22 12-30 8-12-6-26-6-34 0-8-2-16-8-22-16Z" fill={L.hair} stroke={INK} strokeWidth="2.5" />}
          {L.mustache && <path d="M8 22c6-8 16-8 18-2 4-6 14-6 18 2-6 4-12 4-18 0-6 4-12 4-18 0Z" fill={L.hair} stroke={INK} strokeWidth="2" />}
          {/* nose, cheeks */}
          <path d="M40 8c5 3 5 9-1 11" stroke={INK} strokeWidth="3" fill="none" strokeLinecap="round" />
          <ellipse cx="30" cy="22" rx="8" ry="5" fill="#FF6B57" opacity={0.28 + red * 0.3} />
          {/* mouth */}
          <Mouth cx={24} cy={30} open={open} smile={M.smile} oh={M.oh && !talking} grin={pose === "grin"} />
          {mood === "sleepy" && !talking && <text x="40" y="-60" fontFamily="Fredoka Variable, sans-serif" fontSize="26" fontWeight="700" fill="#3AA8F5" opacity={0.5 + 0.5 * S(t * 2)}>z</text>}
        </g>
        {/* front arm (on top) */}
        <Limb x={14} y={shY + 6} a1={fArm[0]} a2={fArm[1]} l1={48} l2={44} w={22} color={L.shirt} shade={L.shirt} hand={L.skin}>
          {muddy && <><circle cx="-3" cy="3" r="7" fill="#7A4A22" opacity=".85" /><circle cx="6" cy="-6" r="4" fill="#7A4A22" opacity=".85" /></>}
          {P.thumb && <rect x="-4" y="-26" width="9" height="16" rx="4.5" fill={L.skin} stroke={INK} strokeWidth="3" />}
          {(item || P.item) && <Item kind={item || P.item} t={t} />}
        </Limb>
        {P.crossed && <path d="M-30 -150c18 12 44 12 62 0" stroke={L.shirtShade} strokeWidth="18" strokeLinecap="round" fill="none" />}
      </g>
    </g>
  );
}

function mix(a, b, u) {
  const p = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const A = p(a), B = p(b);
  return `rgb(${A.map((v, i) => Math.round(lerp(v, B[i], clamp(u)))).join(",")})`;
}
const shade = (c) => mix(c, "#1D1640", 0.22);

function Eye({ cx, cy, rx, ry, look, lidBrow, worry, back }) {
  const browY = cy - 20 - (lidBrow < 0 ? -lidBrow * 0.8 : 0);
  const tilt = worry ? (back ? -14 : 14) : lidBrow > 0 ? (back ? lidBrow * 1.4 : -lidBrow * 1.4) : 0;
  return (
    <g>
      {ry > 2 ? (
        <>
          <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill="#fff" stroke={INK} strokeWidth="2.5" />
          <ellipse cx={cx + look} cy={cy + 1} rx={rx * 0.62} ry={Math.min(ry * 0.66, rx * 0.66)} fill="#3B2416" />
          <circle cx={cx + look + 2} cy={cy - 2} r={rx * 0.24} fill="#fff" />
        </>
      ) : (
        <path d={`M${cx - rx} ${cy}q${rx} 4 ${rx * 2} 0`} stroke={INK} strokeWidth="3" fill="none" strokeLinecap="round" />
      )}
      <path d={`M${cx - rx} ${browY}h${rx * 2}`} transform={`rotate(${tilt} ${cx} ${browY})`} stroke={INK} strokeWidth="3.5" strokeLinecap="round" />
    </g>
  );
}

function Mouth({ cx, cy, open, smile, oh, grin }) {
  const w = 14;
  if (grin) return <g><path d={`M${cx - 16} ${cy - 4}q16 22 32 0z`} fill="#fff" stroke={INK} strokeWidth="3" strokeLinejoin="round" /><path d={`M${cx - 14} ${cy + 1}h28`} stroke={INK} strokeWidth="1.5" opacity=".4" /></g>;
  if (oh && open < 0.08) return <ellipse cx={cx} cy={cy + 2} rx="6" ry="8" fill="#7A1F2B" stroke={INK} strokeWidth="2.5" />;
  if (open < 0.08) return <path d={`M${cx - w} ${cy}q${w} ${smile * 16} ${w * 2} 0`} stroke={INK} strokeWidth="3.2" fill="none" strokeLinecap="round" />;
  const h = 4 + open * 18;
  const top = smile * 6;
  return (
    <g>
      <path d={`M${cx - w} ${cy}q${w} ${top} ${w * 2} 0q-${w * 0.2} ${h} -${w} ${h}q-${w * 0.8} 0 -${w} -${h}z`} fill="#7A1F2B" stroke={INK} strokeWidth="2.8" strokeLinejoin="round" />
      {open > 0.35 && <ellipse cx={cx} cy={cy + h - 4} rx={w * 0.55} ry={h * 0.28} fill="#FF7A8A" />}
      <path d={`M${cx - w + 3} ${cy + 1.5}q${w - 3} ${top * 0.8} ${w * 2 - 6} 0`} stroke="#fff" strokeWidth="3" fill="none" opacity=".9" />
    </g>
  );
}

/** Quizzy, the Avianaa robot: our own mascot, floating and talking. */
function Quizzy({ x, y = 560, face, pose, mood, mouth, t, talking, appear = 1 }) {
  const P = pose;
  const bob = S(t * 2.2) * 7;
  const wave = P === "wave" ? 28 * S(t * 9) : 0;
  const breath = P === "breathe" ? (S((t * 2 * Math.PI) / 8 - Math.PI / 2) + 1) / 2 : 0;
  const cheer = P === "cheer";
  const blink = ((t + 1.7) % 3.1) < 0.12 && !window.__poster ? 0.15 : 1;
  const calm = mood === "calm";
  const s = 1.35 * appear;
  const arm = (side) => {
    let a = 35;
    if (cheer) a = 150 + 8 * S(t * 7 + side);
    else if (P === "wave" && side > 0) a = 140 + wave;
    else if (P === "point" && side > 0) a = 92;
    else if (P === "breathe") a = 20 - breath * 20;
    else if (talking && side > 0) a = 50 + 14 * S(t * 3);
    return a * side;
  };
  return (
    <g transform={`translate(${x} ${y + bob - (talking ? 2 * mouth : 0)}) scale(${face * s} ${s})`}>
      <ellipse cx="0" cy={80 - (s ? bob / s : 0)} rx="36" ry="7" fill={INK} opacity=".12" />
      <g transform={`scale(${1 + breath * 0.06})`}>
        <path d="M0-48V-66" stroke={INK} strokeWidth="4" strokeLinecap="round" />
        <g transform={`rotate(${cheer || talking ? 12 * S(t * 6) : 0} 0 -72)`}><path d="m0-79 3.6 7.4 8.1 1.2-5.9 5.7 1.4 8.1L0-60.4l-7.2 3.8 1.4-8.1-5.9-5.7 8.1-1.2L0-79Z" fill="#FFC43D" stroke={INK} strokeWidth="3" strokeLinejoin="round" /></g>
        {[-1, 1].map((side) => (
          <g key={side} transform={`translate(${side * 44} 8) rotate(${-arm(side)})`}>
            <path d="M0 0V30" stroke={INK} strokeWidth="12" strokeLinecap="round" />
            <path d="M0 0V30" stroke="#8358F0" strokeWidth="7" strokeLinecap="round" />
            <circle cy="34" r="8" fill="#B59CF5" stroke={INK} strokeWidth="3" />
          </g>
        ))}
        <ellipse cx="-18" cy="56" rx="13" ry="8" fill="#4F22B8" stroke={INK} strokeWidth="3.5" />
        <ellipse cx="18" cy="56" rx="13" ry="8" fill="#4F22B8" stroke={INK} strokeWidth="3.5" />
        <path d="M0-50c30 0 50 22 50 52S30 54 0 54-50 32-50 2-30-50 0-50Z" fill="#8358F0" stroke={INK} strokeWidth="4" />
        <path d="M0 2c18 0 30 12 30 26S18 48 0 48-30 42-30 28 -18 2 0 2Z" fill="#D4C4FF" />
        <path d="M-34-20c6-14 18-22 30-24" stroke="#fff" strokeWidth="5" opacity=".35" fill="none" strokeLinecap="round" />
        {[-17, 17].map((ex) => (
          <g key={ex}>
            <ellipse cx={ex + 4} cy="-10" rx="12" ry={13 * blink} fill="#fff" stroke={INK} strokeWidth="3" />
            {calm ? <path d={`M${ex - 3} -8c4 4 10 4 14 0`} stroke={INK} strokeWidth="3.5" fill="none" strokeLinecap="round" /> : blink > 0.5 && <><circle cx={ex + 6} cy="-8" r="6" fill={INK} /><circle cx={ex + 8} cy="-10" r="2" fill="#fff" /></>}
          </g>
        ))}
        <ellipse cx="-28" cy="10" rx="7" ry="4.5" fill="#FF6B57" opacity=".55" />
        <ellipse cx="34" cy="10" rx="7" ry="4.5" fill="#FF6B57" opacity=".55" />
        {mouth > 0.08 ? (
          <path d={`M-6 11q10 2 20 0q-2 ${4 + mouth * 14} -10 ${4 + mouth * 14}q-8 0 -10 -${4 + mouth * 14}z`} fill={INK} stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
        ) : cheer ? (
          <path d="M-8 10c2 12 22 12 24 0Z" fill={INK} stroke={INK} strokeWidth="3" strokeLinejoin="round" />
        ) : (
          <path d="M-6 11c5 6 15 6 20 0" stroke={INK} strokeWidth="3.5" fill="none" strokeLinecap="round" />
        )}
      </g>
    </g>
  );
}

// ───────────────────────── backgrounds ─────────────────────────
function Sky({ night, t }) {
  return (
    <g>
      <rect x="-300" y="-200" width="1880" height="1100" fill={night ? "url(#skyNight)" : "url(#skyDay)"} />
      {night ? (
        <g>{Array.from({ length: 40 }, (_, i) => <circle key={i} cx={(hash(i) * 1800) - 260} cy={hash(i + 99) * 380 - 80} r={1 + hash(i + 7) * 2} fill="#fff" opacity={0.4 + 0.6 * Math.abs(S(t * 1.5 + i))} />)}<circle cx="1050" cy="110" r="46" fill="#FFF4C2" /><circle cx="1068" cy="98" r="40" fill="#25325F" /></g>
      ) : (
        <g>
          <circle cx="1110" cy="100" r="90" fill="#FFE38A" opacity=".35" />
          <circle cx="1110" cy="100" r="54" fill="#FFD23F" stroke="#F4B400" strokeWidth="4" />
          {[0, 1, 2].map((i) => { const cx = ((hash(i) * 1600 + t * (10 + i * 4)) % 1900) - 300; return <g key={i} transform={`translate(${cx} ${60 + i * 55})`} opacity=".95"><ellipse rx="70" ry="24" fill="#fff" /><ellipse cx="-34" cy="6" rx="40" ry="18" fill="#fff" /><ellipse cx="38" cy="4" rx="46" ry="20" fill="#fff" /></g>; })}
        </g>
      )}
    </g>
  );
}

function Tree({ x, y, s = 1, c = "#3FA34D" }) {
  return <g transform={`translate(${x} ${y}) scale(${s})`}><rect x="-12" y="-80" width="24" height="90" rx="8" fill="#8A5A34" stroke={INK} strokeWidth="3" /><circle cx="0" cy="-120" r="62" fill={c} stroke={INK} strokeWidth="3" /><circle cx="-40" cy="-92" r="38" fill={c} stroke={INK} strokeWidth="3" /><circle cx="42" cy="-96" r="40" fill={c} stroke={INK} strokeWidth="3" /><circle cx="-14" cy="-140" r="20" fill="#fff" opacity=".15" /></g>;
}

function Room({ wall, pattern, floor, children, night }) {
  return (
    <g>
      <rect x="-300" y="-200" width="1880" height="840" fill={wall} />
      {pattern}
      <rect x="-300" y="598" width="1880" height="40" fill={mix(wall, INK, 0.12)} />
      <rect x="-300" y="630" width="1880" height="300" fill={floor} />
      {Array.from({ length: 16 }, (_, i) => <path key={i} d={`M${-300 + i * 130} 630 L${-420 + i * 150} 930`} stroke={mix(floor, INK, 0.12)} strokeWidth="3" />)}
      {children}
      {night && <rect x="-300" y="-200" width="1880" height="1100" fill="#0B1240" opacity=".28" />}
    </g>
  );
}

function Window({ x, y, w = 220, h = 170, night }) {
  return <g><rect x={x} y={y} width={w} height={h} rx="10" fill={night ? "#1C2A5E" : "#BFE6FF"} stroke={INK} strokeWidth="5" />{night ? <><circle cx={x + w * 0.7} cy={y + h * 0.35} r="22" fill="#FFF4C2" /><circle cx={x + w * 0.25} cy={y + h * 0.3} r="2.5" fill="#fff" /><circle cx={x + w * 0.4} cy={y + h * 0.7} r="2" fill="#fff" /></> : <><ellipse cx={x + w * 0.35} cy={y + h * 0.4} rx="40" ry="14" fill="#fff" /><path d={`M${x} ${y + h * 0.8}q${w / 2} -40 ${w} 0v${h * 0.2}H${x}z`} fill="#8FD175" /></>}<path d={`M${x + w / 2} ${y}v${h}M${x} ${y + h / 2}h${w}`} stroke={INK} strokeWidth="4" /><rect x={x - 12} y={y + h} width={w + 24} height="14" rx="5" fill="#F4E3C8" stroke={INK} strokeWidth="3" /></g>;
}

function Background({ bg, night, t }) {
  if (bg === "park") return (
    <g>
      <Sky t={t} />
      <path d="M-300 470C0 380 300 420 640 400s700-60 940 20V700H-300Z" fill="#9AD67D" />
      <path d="M-300 520C100 450 500 500 800 470s600-20 780 30V700H-300Z" fill="#7CC860" />
      <Tree x={60} y={560} s={1.05} /><Tree x={1220} y={555} s={1.15} c="#36974A" /><Tree x={330} y={500} s={0.6} c="#4DB35C" /><Tree x={980} y={495} s={0.55} c="#4DB35C" />
      <rect x="-300" y="580" width="1880" height="400" fill="#6DBE52" />
      {Array.from({ length: 28 }, (_, i) => <g key={i} transform={`translate(${hash(i + 3) * 1800 - 260} ${600 + hash(i + 51) * 110})`}><path d="M0 0v-10" stroke="#3B8A2E" strokeWidth="3" /><circle cy="-13" r="5" fill={["#FF6B9A", "#FFD23F", "#fff", "#B59CF5"][i % 4]} /></g>)}
    </g>
  );
  if (bg === "street") return (
    <g>
      <Sky t={t} />
      {[-200, 40, 260, 980, 1190, 1400].map((hx, i) => { const c = ["#FFB4A2", "#FFE38A", "#B5E6AD", "#B3DCFF", "#F8B8D7", "#D4C4FF"][i]; return <g key={hx} transform={`translate(${hx} 200)`}><rect width="190" height="160" fill={c} stroke={INK} strokeWidth="4" /><path d="M-14 0 95-70 204 0Z" fill="#C0574A" stroke={INK} strokeWidth="4" strokeLinejoin="round" />{[24, 110].map((wx) => <rect key={wx} x={wx} y="30" width="54" height="44" rx="4" fill="#BFE6FF" stroke={INK} strokeWidth="3" />)}<rect x="72" y="92" width="46" height="68" rx="4" fill="#8A5A34" stroke={INK} strokeWidth="3" /></g>; })}
      <rect x="-300" y="355" width="1880" height="600" fill="#CFC6B8" />
      <path d="M700 340H760L1040 760H520Z" fill="#59606E" />
      <path d="M730 350v30M730 410v40M730 490v50" stroke="#FFD23F" strokeWidth="6" strokeLinecap="round" />
      {Array.from({ length: 7 }, (_, i) => { const x0 = 590 + i * 58; return <path key={i} d={`M${x0} 612h34l6 74h-46z`} fill="#fff" opacity=".95" />; })}
      <path d="M700 340L520 760" stroke="#9C9384" strokeWidth="10" /><path d="M760 340L1040 760" stroke="#9C9384" strokeWidth="10" />
      <Tree x={-60} y={480} s={0.9} /><Tree x={1380} y={480} s={0.9} c="#36974A" />
      <g transform="translate(1110 330)"><rect x="-6" y="0" width="12" height="230" fill="#4E5878" stroke={INK} strokeWidth="2" /><rect x="-26" y="-60" width="52" height="70" rx="10" fill="#2B2F3A" stroke={INK} strokeWidth="3" /><circle cy="-38" r="12" fill="#5BD16A" /><circle cy="-12" r="12" fill="#5A2626" /></g>
    </g>
  );
  if (bg === "bathroom") return (
    <Room wall="#DDF1F8" floor="#EBD7BC" night={night} pattern={<g>{Array.from({ length: 30 }, (_, i) => <path key={i} d={`M${-300 + i * 64} 330V600`} stroke="#BFE1EE" strokeWidth="3" />)}{[380, 444, 508, 572].map((y) => <path key={y} d={`M-300 ${y}H1580`} stroke="#BFE1EE" strokeWidth="3" />)}<rect x="-300" y="318" width="1880" height="14" fill="#9FD2E6" /></g>}>
      <Window x={120} y={110} w={200} h={150} night={night} />
      <g transform="translate(250 380)"><rect x="-70" y="0" width="140" height="10" rx="5" fill="#B9C3D6" stroke={INK} strokeWidth="3" /><rect x="-50" y="8" width="60" height="110" rx="10" fill="#7FD1C0" stroke={INK} strokeWidth="3" /><path d="M-50 90h60" stroke="#fff" strokeWidth="5" /></g>
      <g transform="translate(1180 520)"><rect x="-24" y="0" width="48" height="60" rx="8" fill="#E2459A" stroke={INK} strokeWidth="3" /><path d="M0 0c-30-40-10-70 0-80 10 10 30 40 0 80Z" fill="#4CB944" stroke={INK} strokeWidth="3" /></g>
    </Room>
  );
  if (bg === "playroom") return (
    <Room wall="#FFEBC2" floor="#D9A066" pattern={<g>{Array.from({ length: 60 }, (_, i) => <path key={i} transform={`translate(${(i % 15) * 120 - 260 + (Math.floor(i / 15) % 2) * 60} ${Math.floor(i / 15) * 130 - 40})`} d="m0-8 2.4 5 5.4.8-3.9 3.8.9 5.4L0 4.5-4.8 7l.9-5.4-3.9-3.8 5.4-.8Z" fill="#FFD48A" />)}</g>}>
      <Window x={860} y={120} w={240} h={180} />
      <g transform="translate(130 250)"><rect x="-90" y="0" width="180" height="14" rx="4" fill="#C7864A" stroke={INK} strokeWidth="3" /><rect x="-80" y="-56" width="30" height="56" rx="4" fill="#3AA8F5" stroke={INK} strokeWidth="3" /><rect x="-46" y="-46" width="26" height="46" rx="4" fill="#FF6B57" stroke={INK} strokeWidth="3" /><circle cx="30" cy="-26" r="26" fill="#FFC43D" stroke={INK} strokeWidth="3" /></g>
      <ellipse cx="640" cy="690" rx="520" ry="60" fill="#B59CF5" opacity=".55" />
    </Room>
  );
  if (bg === "kitchen") return (
    <Room wall="#DDF6EC" floor="#E9D3B5" pattern={<g><rect x="-300" y="60" width="1880" height="150" fill="#FFFFFF" opacity=".55" />{Array.from({ length: 12 }, (_, i) => <rect key={i} x={-280 + i * 160} y="70" width="140" height="130" rx="10" fill="#9FDCC6" stroke={INK} strokeWidth="3" />)}</g>}>
      <g><rect x="540" y="488" width="500" height="22" rx="6" fill="#C7864A" stroke={INK} strokeWidth="3.5" /><rect x="565" y="508" width="20" height="132" fill="#A86E3A" stroke={INK} strokeWidth="3" /><rect x="995" y="508" width="20" height="132" fill="#A86E3A" stroke={INK} strokeWidth="3" /></g>
      <g transform="translate(1250 300)"><rect x="-80" y="0" width="160" height="340" rx="16" fill="#F5F7FB" stroke={INK} strokeWidth="4" /><path d="M-80 120h160" stroke={INK} strokeWidth="3" /><rect x="50" y="40" width="10" height="50" rx="5" fill="#B9C3D6" /></g>
    </Room>
  );
  if (bg === "shop") return (
    <Room wall="#FCDDEC" floor="#E9D3B5" pattern={<g>{[150, 300].map((y) => <rect key={y} x="-300" y={y} width="900" height="14" fill="#C7864A" stroke={INK} strokeWidth="3" />)}{Array.from({ length: 9 }, (_, i) => <g key={i} transform={`translate(${-240 + i * 95} ${i % 2 ? 300 : 150})`}><rect x="-26" y="-60" width="52" height="60" rx="8" fill={["#3AA8F5", "#FFC43D", "#4CB944", "#FF6B57", "#8358F0"][i % 5]} stroke={INK} strokeWidth="3" /><circle cy="-30" r="10" fill="#fff" opacity=".6" /></g>)}</g>}>
      <g transform="translate(1080 470)"><rect x="-150" y="0" width="300" height="170" rx="10" fill="#FFC43D" stroke={INK} strokeWidth="4" /><rect x="-150" y="-14" width="300" height="20" rx="6" fill="#E8A91A" stroke={INK} strokeWidth="3" /><text x="0" y="100" textAnchor="middle" fontFamily="Fredoka Variable, sans-serif" fontWeight="700" fontSize="40" fill={INK}>TOYS</text></g>
    </Room>
  );
  if (bg === "classroom") return (
    <Room wall="#FFF1C2" floor="#C99A6B" pattern={<g><rect x="-300" y="-200" width="1880" height="160" fill="#FFE38A" opacity=".5" /></g>}>
      <rect x="360" y="90" width="560" height="250" rx="12" fill="#2F6B4F" stroke="#8A5A34" strokeWidth="14" />
      <text x="640" y="170" textAnchor="middle" fontFamily="Fredoka Variable, sans-serif" fontWeight="600" fontSize="44" fill="#fff" opacity=".85">{"Be kind 💛"}</text>
      <path d="M430 240q40-20 80 0t80 0" stroke="#fff" strokeWidth="4" fill="none" opacity=".6" />
      <Window x={-200} y={120} w={220} h={170} />
      <Window x={1150} y={120} w={220} h={170} />
      {["A", "B", "C", "D", "E", "F", "G"].map((l, i) => <g key={l} transform={`translate(${370 + i * 80} 50)`}><rect width="56" height="34" rx="5" fill={["#FF6B57", "#3AA8F5", "#4CB944", "#FFC43D", "#8358F0", "#E2459A", "#1FC9A0"][i]} stroke={INK} strokeWidth="2.5" /><text x="28" y="26" textAnchor="middle" fontFamily="Fredoka Variable, sans-serif" fontWeight="700" fontSize="24" fill="#fff">{l}</text></g>)}
    </Room>
  );
  if (bg === "schoolyard") return (
    <g>
      <Sky t={t} />
      <g transform="translate(-250 160)"><rect width="760" height="260" fill="#F4B183" stroke={INK} strokeWidth="4" /><path d="M-20 0 380-90 780 0Z" fill="#C0574A" stroke={INK} strokeWidth="4" strokeLinejoin="round" />{[60, 220, 460, 620].map((wx) => <rect key={wx} x={wx} y="50" width="90" height="70" rx="6" fill="#BFE6FF" stroke={INK} strokeWidth="3" />)}<rect x="330" y="140" width="100" height="120" rx="6" fill="#8A5A34" stroke={INK} strokeWidth="3" /><text x="380" y="-20" textAnchor="middle" fontFamily="Fredoka Variable, sans-serif" fontWeight="700" fontSize="34" fill="#fff">SCHOOL</text></g>
      <Tree x={1180} y={470} s={1.1} c="#36974A" /><Tree x={930} y={430} s={0.7} />
      <rect x="-300" y="420" width="1880" height="500" fill="#7CC860" />
      <path d="M-300 420H1580" stroke="#5BA846" strokeWidth="6" />
      {Array.from({ length: 30 }, (_, i) => <path key={i} d={`M${-280 + i * 66} 405v-60`} stroke="#B9C3D6" strokeWidth="5" />)}
      <path d="M-300 360H1580M-300 390H1580" stroke="#B9C3D6" strokeWidth="5" />
    </g>
  );
  if (bg === "store") return (
    <Room wall="#EAF6FF" floor="#E6E8F0" pattern={<g>{[90, 230, 370].map((y) => <rect key={y} x="-300" y={y} width="1880" height="14" fill="#B9C3D6" stroke={INK} strokeWidth="3" />)}{Array.from({ length: 63 }, (_, i) => { const row = i % 3, col = Math.floor(i / 3); const c = ["#FF6B57", "#FFC43D", "#4CB944", "#3AA8F5", "#E2459A", "#FF8A3D", "#8358F0"][(i * 5) % 7]; return <rect key={i} x={-280 + col * 90} y={[90, 230, 370][row] - 56} width={col % 2 ? 40 : 56} height="56" rx="6" fill={c} stroke={INK} strokeWidth="2.5" />; })}</g>}>
      <rect x="-300" y="-60" width="1880" height="56" fill="#E8432E" />
      <text x="640" y="-20" textAnchor="middle" fontFamily="Fredoka Variable, sans-serif" fontWeight="700" fontSize="36" fill="#fff">FRESH MARKET</text>
    </Room>
  );
  if (bg === "living") return (
    <Room wall={night ? "#5A4C8C" : "#FCE7D2"} floor="#B7865A" night={night} pattern={<g>{Array.from({ length: 24 }, (_, i) => <path key={i} d={`M${-300 + i * 80} -200V598`} stroke={night ? "#4E417C" : "#F6D8BC"} strokeWidth="18" />)}</g>}>
      <Window x={120} y={110} w={240} h={190} night={night} />
      <g transform="translate(880 120)"><rect width="150" height="110" rx="6" fill="#fff" stroke="#8A5A34" strokeWidth="10" /><circle cx="50" cy="50" r="18" fill="#FFD23F" /><path d="M10 100l40-40 30 30 20-20 40 30" fill="#8FD175" /></g>
      <g transform="translate(1110 470)"><rect x="-200" y="20" width="400" height="120" rx="30" fill="#E2459A" stroke={INK} strokeWidth="4" /><rect x="-200" y="-40" width="400" height="80" rx="30" fill="#F06AAE" stroke={INK} strokeWidth="4" /><rect x="-230" y="10" width="60" height="130" rx="24" fill="#E2459A" stroke={INK} strokeWidth="4" /><rect x="170" y="10" width="60" height="130" rx="24" fill="#E2459A" stroke={INK} strokeWidth="4" /></g>
      <g transform="translate(-60 380)"><rect x="-8" y="0" width="16" height="250" fill="#8A5A34" /><path d="M-40 0h80L24-60h-48Z" fill="#FFE38A" stroke={INK} strokeWidth="3" /></g>
      <ellipse cx="640" cy="700" rx="460" ry="50" fill="#FFC43D" opacity=".35" />
    </Room>
  );
  if (bg === "stage") return (
    <g>
      <rect x="-300" y="-200" width="1880" height="1100" fill="#2B1F55" />
      <ellipse cx="640" cy="640" rx="420" ry="70" fill="#FFE38A" opacity=".35" />
      <path d="M440-200 640 640 840-200Z" fill="#FFF4C2" opacity=".18" />
      <rect x="-300" y="600" width="1880" height="300" fill="#8A5A34" />
      <path d="M-300 600H1580" stroke="#5A3A2A" strokeWidth="8" />
      {[-1, 1].map((side) => <g key={side}>{Array.from({ length: 7 }, (_, i) => <path key={i} d={`M${side < 0 ? -300 + i * 62 : 1580 - i * 62} -200q${side * 24} 420 0 820`} stroke={i % 2 ? "#A8243C" : "#C2304A"} strokeWidth="64" fill="none" />)}</g>)}
      <path d="M-300-200H1580v90q-100 40-200 0t-200 0-200 0-200 0-200 0-200 0-200 0-200 0-200 0-200 0Z" fill="#E2412F" stroke={INK} strokeWidth="4" />
    </g>
  );
  if (bg === "bedroom") return (
    <Room wall={night ? "#3B4C8C" : "#CFE0FF"} floor="#8E6BB8" night={night} pattern={<g>{Array.from({ length: 40 }, (_, i) => <circle key={i} cx={(i % 10) * 180 - 250} cy={Math.floor(i / 10) * 150} r="5" fill="#fff" opacity=".18" />)}</g>}>
      <Window x={180} y={110} w={230} h={180} night={night} />
      <g transform="translate(1150 470)"><rect x="-40" y="0" width="80" height="170" rx="8" fill="#C7864A" stroke={INK} strokeWidth="3" /><path d="M-30 0h60l-14-60H-16Z" fill="#FFE38A" stroke={INK} strokeWidth="3" strokeLinejoin="round" />{night && <circle cx="0" cy="-30" r="80" fill="#FFE38A" opacity=".18" />}</g>
    </Room>
  );
  return <Sky t={t} />;
}

// ───────────────────────── props ─────────────────────────
function Prop({ id, p, t, lt, prev, mouths }) {
  const x = p.x ?? 640;
  if (p.kind) return <Thing p={p} t={t} lt={lt} />;
  if (id === "sandbox") return <g transform={`translate(${x} 650)`}><rect x="-150" y="-30" width="300" height="46" rx="8" fill="#C7864A" stroke={INK} strokeWidth="4" /><ellipse cx="0" cy="-30" rx="140" ry="16" fill="#F2D38B" /><path d={`M60-34c10-${6 + 4 * S(t * 6)} 20 0 30-${4 + 3 * S(t * 6 + 1)}`} stroke="#E57B8F" strokeWidth="6" strokeLinecap="round" fill="none" /><rect x="-110" y="-62" width="40" height="34" rx="6" fill="#3AA8F5" stroke={INK} strokeWidth="3" /></g>;
  if (id === "snack") return <g transform={`translate(${x} 660)`}><ellipse rx="170" ry="34" fill="#FF8F8F" /><ellipse rx="170" ry="34" fill="url(#check)" opacity=".5" /><rect x="-40" y="-56" width="80" height="50" rx="10" fill="#E3A35E" stroke={INK} strokeWidth="3" /><path d="M-34-56q34-40 68 0" stroke={INK} strokeWidth="4" fill="none" />{[[-90, -10], [80, -6], [100, 8]].map(([a, b], i) => <circle key={i} cx={a} cy={b} r="13" fill="#E8432E" stroke={INK} strokeWidth="3" />)}</g>;
  if (id === "sink") {
    return (
      <g transform={`translate(${x} 0)`}>
        <g transform="translate(0 200)"><rect x="-110" y="0" width="220" height="190" rx="18" fill="#CFEFFF" stroke={INK} strokeWidth="5" /><path d="M-80 30c20-14 60-14 80 0" stroke="#fff" strokeWidth="8" opacity=".7" fill="none" strokeLinecap="round" /></g>
        <rect x="-130" y="452" width="260" height="30" rx="10" fill="#F5F7FB" stroke={INK} strokeWidth="4" />
        <rect x="-118" y="480" width="236" height="160" rx="10" fill="#7FB8F0" stroke={INK} strokeWidth="4" />
        <circle cx="-60" cy="560" r="7" fill={INK} /><circle cx="60" cy="560" r="7" fill={INK} />
        <path d="M-118 560H118" stroke={INK} strokeWidth="3" opacity=".4" />
        <ellipse cx="-20" cy="456" rx="70" ry="12" fill="#B9C3D6" stroke={INK} strokeWidth="3" />
        <path d="M-20 452V400h-46v14" stroke="#9AA6B8" strokeWidth="14" strokeLinecap="round" fill="none" /><path d="M-20 452V400h-46v14" stroke={INK} strokeWidth="3" fill="none" opacity=".5" />
        {p.water && Array.from({ length: 4 }, (_, i) => <path key={i} d={`M${-70 + i * 3} 418q${3 * S(t * 20 + i)} 18 0 36`} stroke="#5BC4FF" strokeWidth="5" strokeLinecap="round" opacity=".85" fill="none" />)}
        <g transform="translate(70 404)"><rect x="-18" y="0" width="36" height="50" rx="10" fill="#FF8FB1" stroke={INK} strokeWidth="3" /><rect x="-6" y="-18" width="12" height="20" fill="#fff" stroke={INK} strokeWidth="3" /><path d="M6-14h18" stroke={INK} strokeWidth="5" strokeLinecap="round" />{p.soap && lt < 1.4 && <circle cx="30" cy={-10 + lt * 30} r="6" fill="#FFB8D2" stroke={INK} strokeWidth="2" />}</g>
      </g>
    );
  }
  if (id === "tower") {
    const colors = ["#FF6B57", "#3AA8F5", "#FFC43D", "#4CB944", "#8358F0", "#E2459A", "#1FC9A0"];
    if (p.state === "tall") return <g transform={`translate(${x} ${FLOOR})`}>{colors.map((c, i) => <rect key={i} x={-28 + (i % 2 ? 4 : -4) + S(t * 3 + i) * (i > 4 ? 1.5 : 0)} y={-(i + 1) * 52} width="56" height="52" rx="6" fill={c} stroke={INK} strokeWidth="3.5" />)}</g>;
    if (p.state === "fallen") return <g transform={`translate(${x} ${FLOOR})`}>{colors.map((c, i) => { const u = easeOut(clamp(lt / (0.5 + i * 0.07))); const fx = -28 + (i - 3) * 62 * u + i * 4; const fy = lerp(-(i + 1) * 52, -52 - (i % 3) * 4, u); const r = (i % 2 ? 1 : -1) * 90 * u + i * 12 * u; return <rect key={i} x={fx} y={fy} width="56" height="52" rx="6" fill={c} stroke={INK} strokeWidth="3.5" transform={`rotate(${r} ${fx + 28} ${fy + 26})`} />; })}</g>;
    // built: wide base, blocks drop in one by one
    const rows = [[-90, -30, 30, 90], [-60, 0, 60], [-30, 30], [0]];
    let k = 0;
    return <g transform={`translate(${x} ${FLOOR})`}>{rows.flatMap((row, ri) => row.map((bx) => { const i = k++; const u = easeOut(clamp((lt - 0.4 - i * 0.18) / 0.35)); if (u <= 0) return null; return <rect key={i} x={bx - 28} y={-(ri + 1) * 52 - (1 - u) * 160} width="56" height="52" rx="6" fill={colors[i % colors.length]} stroke={INK} strokeWidth="3.5" opacity={u} />; }))}</g>;
  }
  if (id === "coins") {
    const before = prev?.n ?? p.n;
    const n = Math.round(lerp(before, p.n, clamp((lt - 0.6) / 2.4)));
    return <g transform={`translate(${x} 486)`}>{Array.from({ length: n }, (_, i) => <g key={i} transform={`translate(${(i % 3) * 22 - 22} ${-Math.floor(i / 3) * 12})`}><ellipse rx="16" ry="7" fill="#F4B400" stroke={INK} strokeWidth="2.5" /><ellipse cy="-3" rx="16" ry="7" fill="#FFD23F" stroke={INK} strokeWidth="2.5" /></g>)}</g>;
  }
  if (id === "jars") {
    const names = ["save", "spend", "share"], labels = ["SAVE", "SPEND", "SHARE"], col = ["#4CB944", "#3AA8F5", "#E2459A"];
    return <g transform={`translate(${x} 486)`}>{names.map((k, i) => { const before = prev?.[k] ?? 0; const n = Math.round(lerp(before, p[k], clamp((lt - 0.6 - i * 0.4) / 1.4))); return <g key={k} transform={`translate(${(i - 1) * 96} 0)`}><rect x="-38" y="-120" width="76" height="120" rx="16" fill="#E9F7FF" stroke={INK} strokeWidth="3.5" opacity=".95" />{Array.from({ length: Math.min(n, 10) }, (_, j) => <ellipse key={j} cx={(j % 2) * 8 - 4} cy={-12 - j * 9} rx="22" ry="7" fill="#FFD23F" stroke={INK} strokeWidth="2" />)}<rect x="-42" y="-134" width="84" height="18" rx="6" fill={col[i]} stroke={INK} strokeWidth="3" /><rect x="-34" y="-74" width="68" height="26" rx="6" fill="#fff" stroke={INK} strokeWidth="2.5" /><text x="0" y="-55" textAnchor="middle" fontFamily="Fredoka Variable, sans-serif" fontWeight="700" fontSize="18" fill={INK}>{labels[i]}</text><path d="M-26-108v70" stroke="#fff" strokeWidth="6" opacity=".6" strokeLinecap="round" /></g>; })}</g>;
  }
  if (id === "kite") {
    if (p.state === "shop") return <g transform={`translate(${x} 260)`}><Kite t={t} /><g transform="translate(70 70)"><rect x="-34" y="-16" width="68" height="32" rx="8" fill="#fff" stroke={INK} strokeWidth="3" /><text x="0" y="8" textAnchor="middle" fontFamily="Fredoka Variable, sans-serif" fontWeight="700" fontSize="20" fill={INK}>8 coins</text></g></g>;
    return null; // flying kite is drawn by the stage with its string from Sagana's hand
  }
  if (id === "table") {
    return (
      <g transform={`translate(${x} 0)`}>
        <rect x="-170" y="496" width="340" height="22" rx="6" fill="#C7864A" stroke={INK} strokeWidth="3.5" />
        <rect x="-150" y="516" width="20" height="124" fill="#A86E3A" stroke={INK} strokeWidth="3" /><rect x="130" y="516" width="20" height="124" fill="#A86E3A" stroke={INK} strokeWidth="3" />
        {p.drawing === "two" ? [-70, 70].map((dx, i) => <Paper key={i} x={dx} t={t} fresh={clamp(lt / 3 - i * 0.2)} />) : <Paper x={-20} t={t} spilled={p.drawing === "spilled" ? clamp(lt / 0.8) : 0} />}
        {p.cup ? <g transform="translate(110 470)"><rect x="-16" y="-10" width="32" height="38" rx="6" fill="#FFB347" stroke={INK} strokeWidth="3" /><rect x="-12" y="-6" width="24" height="8" fill="#FF8C1A" /></g> : p.drawing === "spilled" && <g transform="translate(90 488) rotate(-80)"><rect x="-16" y="-10" width="32" height="38" rx="6" fill="#FFB347" stroke={INK} strokeWidth="3" /></g>}
      </g>
    );
  }
  if (id === "car") {
    const u = clamp((lt - (p.at ?? 1)) / (p.dur ?? 2.3));
    if (u <= 0 || u >= 1) return null;
    const e = u * (0.55 + 0.45 * u);
    const cy = lerp(345, 860, e), sc = lerp(0.12, 1.6, e), cx = lerp(732, 840, e);
    return <g transform={`translate(${cx} ${cy}) scale(${sc})`}><rect x="-90" y="-80" width="180" height="70" rx="22" fill={p.color ?? "#E2459A"} stroke={INK} strokeWidth="5" /><rect x="-64" y="-120" width="128" height="52" rx="18" fill={p.color ?? "#E2459A"} stroke={INK} strokeWidth="5" /><rect x="-52" y="-110" width="104" height="36" rx="10" fill="#BFE6FF" stroke={INK} strokeWidth="4" /><circle cx="-56" cy="-44" r="14" fill="#FFF4A8" stroke={INK} strokeWidth="4" /><circle cx="56" cy="-44" r="14" fill="#FFF4A8" stroke={INK} strokeWidth="4" /><rect x="-80" y="-14" width="40" height="26" rx="8" fill={INK} /><rect x="40" y="-14" width="40" height="26" rx="8" fill={INK} /></g>;
  }
  if (id === "tooth") {
    return <g transform={`translate(${x} 330)`}><g transform={`rotate(${4 * S(t * 2)})`}><path d="M-80-70c30-30 50 0 80 0s50-30 80 0c30 40 10 90-10 140-10 26-30 30-36 0l-14-50c-6-18-34-18-40 0l-14 50c-6 30-26 26-36 0-20-50-40-100-10-140Z" fill="#FFFDF7" stroke={INK} strokeWidth="5" /><circle cx="-30" cy="-20" r="7" fill={INK} /><circle cx="30" cy="-20" r="7" fill={INK} /><path d={p.germs ? "M-24 14c12-10 36-10 48 0" : "M-24 6c12 14 36 14 48 0"} stroke={INK} strokeWidth="5" fill="none" strokeLinecap="round" /></g>{p.germs && Array.from({ length: 5 }, (_, i) => { const a = t * 1.4 + i * 1.26; return <Germ key={i} x={Math.cos(a) * 120} y={Math.sin(a) * 90} t={t + i} />; })}</g>;
  }
  if (id === "timer") {
    const left = Math.max(0, Math.round(120 * (1 - clamp((lt - 0.8) / Math.max(2, 5)))));
    const u = 1 - left / 120;
    const r = 70;
    return <g transform={`translate(${x} 220)`}><circle r={r + 14} fill="#fff" stroke={INK} strokeWidth="5" /><circle r={r} fill="none" stroke="#E6E8F0" strokeWidth="16" /><circle r={r} fill="none" stroke="#4CB944" strokeWidth="16" strokeDasharray={`${2 * Math.PI * r * u} 999`} transform="rotate(-90)" strokeLinecap="round" /><text y="14" textAnchor="middle" fontFamily="Fredoka Variable, sans-serif" fontWeight="700" fontSize="40" fill={INK}>{`${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}`}</text></g>;
  }
  if (id === "bed") {
    const m = mouths.sam ?? 0;
    return (
      <g transform={`translate(${x} 0)`}>
        <rect x="-260" y="420" width="40" height="220" rx="10" fill="#C7864A" stroke={INK} strokeWidth="4" />
        <rect x="220" y="470" width="34" height="170" rx="10" fill="#C7864A" stroke={INK} strokeWidth="4" />
        <rect x="-250" y="540" width="490" height="70" rx="14" fill="#A86E3A" stroke={INK} strokeWidth="4" />
        <ellipse cx="-150" cy="520" rx="80" ry="36" fill="#fff" stroke={INK} strokeWidth="4" />
        <g transform="translate(-140 488) scale(0.9)"><circle r="50" fill="#F2C9A0" stroke={INK} strokeWidth="3.5" /><path d="M-50 4C-54-36-20-60 14-56c26 4 42 22 42 40-12-8-26-10-40-6-8-8-20-10-30-4-10 6-16 18-22 32Z" fill="#7A4A22" stroke={INK} strokeWidth="3" /><path d="M8-2q8 5 16 0M32-2q7 5 14 0" stroke={INK} strokeWidth="3.5" fill="none" strokeLinecap="round" /><ellipse cx="36" cy="18" rx="8" ry="5" fill="#FF6B57" opacity=".3" /><Mouth cx={26} cy={26} open={m} smile={0.5} /></g>
        <path d="M-210 520c80-20 360-20 440 0v90h-440Z" fill="#7FB8F0" stroke={INK} strokeWidth="4" />
        {Array.from({ length: 6 }, (_, i) => <circle key={i} cx={-160 + i * 70} cy={560 + (i % 2) * 20} r="6" fill="#fff" opacity=".8" />)}
      </g>
    );
  }
  return null;
}


// ───────────────────────── things: small objects any scene can place ─────────────────────────
// Each is drawn standing on y = 0 (its base), centred on x = 0.
const T = (d, fill, sw = 3.5) => <path d={d} fill={fill} stroke={INK} strokeWidth={sw} strokeLinejoin="round" />;
const TXT = (x, y, size, text, fill = INK) => <text x={x} y={y} textAnchor="middle" fontFamily="Fredoka Variable, sans-serif" fontWeight="700" fontSize={size} fill={fill}>{text}</text>;
export const THINGS = {
  ball: ({ t }) => <g transform="translate(0 -26)"><circle r="26" fill="#fff" stroke={INK} strokeWidth="3.5" /><path d="M0-10 10-3 6 9H-6l-4-12Z" fill={INK} /><path d="M0-10V-26M10-3l15-6M6 9l9 14M-6 9l-9 14M-10-3l-15-6" stroke={INK} strokeWidth="2.5" /></g>,
  cube: ({ p }) => { const c = ["#FF6B57", "#3AA8F5", "#FFC43D", "#4CB944", "#fff", "#FF8A3D"]; return <g transform="translate(0 -60)">{Array.from({ length: 9 }, (_, i) => <rect key={i} x={-30 + (i % 3) * 20} y={-30 + Math.floor(i / 3) * 20} width="20" height="20" fill={p.solved ? c[0] : c[(i * 7 + 3) % 6]} stroke={INK} strokeWidth="2.5" />)}<rect x="-32" y="-32" width="64" height="64" rx="6" fill="none" stroke={INK} strokeWidth="4" /></g>; },
  cookies: ({ p }) => <g><ellipse cy="-6" rx="70" ry="14" fill="#fff" stroke={INK} strokeWidth="3.5" />{Array.from({ length: p.n ?? 3 }, (_, i) => <g key={i} transform={`translate(${(i - ((p.n ?? 3) - 1) / 2) * 38} -16)`}><ellipse rx="18" ry="9" fill="#D9A066" stroke={INK} strokeWidth="2.5" />{[-6, 4, 8].map((d, k) => <circle key={k} cx={d} cy={k - 2} r="2.5" fill="#5A3A2A" />)}</g>)}</g>,
  soup: ({ t }) => <g><path d="M-56-40h112c0 30-24 40-56 40s-56-10-56-40Z" fill="#fff" stroke={INK} strokeWidth="3.5" /><ellipse cy="-40" rx="56" ry="12" fill="#7CC860" stroke={INK} strokeWidth="3" />{[0, 1, 2].map((i) => <path key={i} d={`M${-20 + i * 20} -56q6 -14 0 -26`} stroke="#9AA6B8" strokeWidth="3" fill="none" opacity={0.4 + 0.4 * Math.abs(S(t * 2 + i))} />)}</g>,
  candyJar: () => <g><rect x="-40" y="-100" width="80" height="100" rx="18" fill="#E9F7FF" fillOpacity=".85" stroke={INK} strokeWidth="3.5" />{Array.from({ length: 9 }, (_, i) => <circle key={i} cx={-22 + (i % 3) * 22} cy={-16 - Math.floor(i / 3) * 20} r="9" fill={["#FF6B9A", "#FFC43D", "#3AA8F5", "#4CB944"][i % 4]} stroke={INK} strokeWidth="2" />)}<rect x="-44" y="-114" width="88" height="18" rx="6" fill="#E2459A" stroke={INK} strokeWidth="3" /></g>,
  candy: () => <g transform="translate(0 -14)">{T("M-14-10h28v20h-28Z", "#FF6B9A")}{T("M-14-10-28-18v36l14-8", "#FFC2D6")}{T("M14-10 28-18v36l-14-8", "#FFC2D6")}</g>,
  paints: () => <g><rect x="-80" y="-56" width="160" height="56" rx="8" fill="#fff" stroke={INK} strokeWidth="3.5" />{["#FF6B57", "#FFC43D", "#4CB944", "#3AA8F5", "#8358F0", "#E2459A"].map((c, i) => <ellipse key={c} cx={-60 + i * 24} cy="-28" rx="10" ry="12" fill={c} stroke={INK} strokeWidth="2" />)}<rect x="-80" y="-74" width="160" height="20" rx="6" fill="#8358F0" stroke={INK} strokeWidth="3" />{TXT(0, -59, 14, "PAINT SET", "#fff")}</g>,
  pot: ({ p }) => p.broken ? <g>{T("M-40 0-34-30-10-22-6 0Z", "#D9774A")}{T("M2 0 8-34 30-26 38 0Z", "#D9774A")}{T("M-20-8l10-20 10 16Z", "#C2613A")}<ellipse cx="0" cy="-4" rx="30" ry="6" fill="#7A4A22" opacity=".7" /><path d="M-4-10c-10-20 4-30 14-40" stroke="#3B8A2E" strokeWidth="5" fill="none" /></g> : <g>{T("M-36-50h72l-10 50h-52Z", "#D9774A")}<rect x="-42" y="-62" width="84" height="16" rx="5" fill="#C2613A" stroke={INK} strokeWidth="3" /><path d="M0-62c0-30 10-50 30-60M0-62c-4-26-16-40-30-46" stroke="#3B8A2E" strokeWidth="6" fill="none" strokeLinecap="round" /><circle cx="30" cy="-122" r="14" fill="#FF6B9A" stroke={INK} strokeWidth="3" /><circle cx="-30" cy="-108" r="12" fill="#FFC43D" stroke={INK} strokeWidth="3" /></g>,
  toyCar: () => <g>{T("M-50-14h100v-18c-10-4-20-6-30-6l-12-18h-36l-14 18c-6 0-8 4-8 8Z", "#E2412F")}<rect x="-32" y="-52" width="36" height="14" rx="3" fill="#BFE6FF" stroke={INK} strokeWidth="2.5" /><circle cx="-28" cy="-10" r="11" fill={INK} /><circle cx="28" cy="-10" r="11" fill={INK} /><path d="M-10-26h14" stroke="#fff" strokeWidth="5" /></g>,
  robot: () => <g><rect x="-28" y="-60" width="56" height="50" rx="10" fill="#9AA6B8" stroke={INK} strokeWidth="3" /><rect x="-22" y="-100" width="44" height="36" rx="8" fill="#B9C3D6" stroke={INK} strokeWidth="3" /><circle cx="-9" cy="-82" r="5" fill="#3AA8F5" /><circle cx="9" cy="-82" r="5" fill="#3AA8F5" /><path d="M0-100v-12" stroke={INK} strokeWidth="3" /><circle cy="-116" r="5" fill="#FF6B57" stroke={INK} strokeWidth="2" /><rect x="-20" y="-10" width="14" height="10" fill={INK} /><rect x="6" y="-10" width="14" height="10" fill={INK} /></g>,
  milk: () => <g>{T("M-24 0v-80l10-16h28l10 16v80Z", "#fff")}<rect x="-24" y="-64" width="48" height="30" fill="#3AA8F5" stroke={INK} strokeWidth="2.5" />{TXT(0, -43, 15, "MILK", "#fff")}</g>,
  bread: () => <g>{T("M-44 0v-40c0-20 14-30 44-30s44 10 44 30V0Z", "#E3A35E")}<path d="M-20-50l10 10M0-56l10 10M20-50l10 10" stroke="#B5763A" strokeWidth="4" /></g>,
  shoes: () => <g>{[-28, 28].map((dx) => <g key={dx} transform={`translate(${dx} 0)`}>{T("M-26 0v-22c0-8 8-14 18-14 4 10 16 14 34 18v18Z", "#3AA8F5")}<path d="M-20-8h44" stroke="#fff" strokeWidth="4" /></g>)}</g>,
  game: () => <g><rect x="-40" y="-90" width="80" height="90" rx="8" fill="#8358F0" stroke={INK} strokeWidth="3.5" /><rect x="-28" y="-76" width="56" height="40" rx="6" fill="#FFE38A" stroke={INK} strokeWidth="2.5" />{TXT(0, -14, 15, "GAME", "#fff")}</g>,
  drawing: ({ p }) => <g><rect x="-60" y="-120" width="120" height="100" rx="6" fill="#fff" stroke={INK} strokeWidth="4" />{p.pic === "storm" ? <g><ellipse cx="-10" cy="-90" rx="36" ry="16" fill="#6E7382" /><path d="M-10-74 -22-52h12l-10 22" stroke="#FFC43D" strokeWidth="5" fill="none" /></g> : p.pic === "rainbow" ? <g fill="none" strokeWidth="7">{["#FF6B57", "#FFC43D", "#4CB944", "#3AA8F5"].map((c, i) => <path key={c} d={`M${-44 + i * 8} -34a${44 - i * 8} ${40 - i * 8} 0 0 1 ${88 - i * 16} 0`} stroke={c} />)}<circle cx="34" cy="-96" r="12" fill="#FFD23F" stroke="none" /></g> : p.pic === "smile" ? <g><circle cy="-70" r="32" fill="#FFD23F" stroke={INK} strokeWidth="3" /><circle cx="-11" cy="-78" r="4" fill={INK} /><circle cx="11" cy="-78" r="4" fill={INK} /><path d="M-14-62q14 14 28 0" stroke={INK} strokeWidth="4" fill="none" /></g> : <g><circle cy="-70" r="26" fill="#FF8FB1" /><path d="M-40-30h80" stroke="#4CB944" strokeWidth="6" /></g>}<path d="M0-20V0M-30 0h60" stroke="#A86E3A" strokeWidth="6" /></g>,
  worryBox: ({ t }) => <g><rect x="-50" y="-60" width="100" height="60" rx="6" fill="#B59CF5" stroke={INK} strokeWidth="3.5" /><rect x="-56" y="-72" width="112" height="16" rx="5" fill="#8358F0" stroke={INK} strokeWidth="3" /><rect x="-20" y="-68" width="40" height="6" rx="3" fill={INK} />{TXT(0, -22, 16, "WORRY BOX")}</g>,
  sapling: ({ lt }) => { const g = easeOut(clamp((lt ?? 9) / 2)); return <g><ellipse cy="-4" rx="50" ry="10" fill="#7A4A22" opacity=".6" /><g transform={`scale(${0.4 + 0.6 * g})`}><rect x="-5" y="-90" width="10" height="90" fill="#8A5A34" stroke={INK} strokeWidth="2.5" /><circle cy="-110" r="34" fill="#4CB944" stroke={INK} strokeWidth="3" /><circle cx="-26" cy="-92" r="20" fill="#4CB944" stroke={INK} strokeWidth="3" /><circle cx="26" cy="-94" r="22" fill="#4CB944" stroke={INK} strokeWidth="3" /></g></g>; },
  fallenTree: () => <g><rect x="-18" y="-60" width="36" height="60" fill="#8A5A34" stroke={INK} strokeWidth="3.5" /><path d="M-18-60l10 8 8-10 10 8 8-8" fill="none" stroke={INK} strokeWidth="3" /><g transform="rotate(-8)"><rect x="-330" y="-44" width="320" height="38" rx="12" fill="#8A5A34" stroke={INK} strokeWidth="3.5" /><circle cx="-380" cy="-60" r="70" fill="#3FA34D" stroke={INK} strokeWidth="3.5" /><circle cx="-300" cy="-80" r="46" fill="#4CB944" stroke={INK} strokeWidth="3.5" /></g></g>,
  lunch: () => <g><rect x="-60" y="-34" width="120" height="34" rx="8" fill="#FFC43D" stroke={INK} strokeWidth="3.5" />{[-34, 0, 34].map((dx) => <path key={dx} d={`M${dx - 16} -30c0-16 32-16 32 0Z`} fill="#FFF4E0" stroke={INK} strokeWidth="2.5" />)}</g>,
  letterK: ({ lt }) => <g><rect x="-50" y="-110" width="100" height="110" rx="4" fill="#fff" stroke={INK} strokeWidth="3.5" /><path d={(lt ?? 0) > 2.5 ? "M-20-90v70M-20-55 20-90M-12-60 22-20" : "M-22-92q4 36-2 72M-20-55q24-20 38-36M-14-58q20 14 34 40"} stroke="#3AA8F5" strokeWidth="7" fill="none" strokeLinecap="round" /></g>,
  goal: () => <g><path d="M-110 0v-120h220V0" fill="none" stroke="#fff" strokeWidth="10" /><path d="M-110 0v-120h220V0" fill="none" stroke={INK} strokeWidth="3" />{Array.from({ length: 10 }, (_, i) => <path key={i} d={`M${-100 + i * 22} -116V0`} stroke="#fff" strokeWidth="2" opacity=".7" />)}{Array.from({ length: 5 }, (_, i) => <path key={i} d={`M-106 ${-100 + i * 22}H106`} stroke="#fff" strokeWidth="2" opacity=".7" />)}</g>,
  desk: () => <g><rect x="-80" y="-96" width="160" height="16" rx="4" fill="#E3A35E" stroke={INK} strokeWidth="3" /><rect x="-70" y="-82" width="10" height="82" fill="#9AA6B8" stroke={INK} strokeWidth="2.5" /><rect x="60" y="-82" width="10" height="82" fill="#9AA6B8" stroke={INK} strokeWidth="2.5" /></g>,
  gift: () => <g><rect x="-40" y="-70" width="80" height="70" rx="6" fill="#E2459A" stroke={INK} strokeWidth="3.5" /><rect x="-46" y="-86" width="92" height="20" rx="5" fill="#FF6B9A" stroke={INK} strokeWidth="3" /><path d="M0-86V0" stroke="#FFC43D" strokeWidth="10" /><path d="M0-86c-20-24-36-8-20 0M0-86c20-24 36-8 20 0" stroke="#FFC43D" strokeWidth="6" fill="none" /></g>,
  cart: () => <g><path d="M-70-110h20l20 80h90l14-60H-40" fill="none" stroke={INK} strokeWidth="5" strokeLinejoin="round" /><path d="M-36-90h106l-12 50h-84Z" fill="#9EE7FF" fillOpacity=".5" stroke={INK} strokeWidth="3" /><circle cx="-20" cy="-12" r="11" fill={INK} /><circle cx="56" cy="-12" r="11" fill={INK} /></g>,
  sign: ({ p }) => <g><rect x="-6" y="-60" width="12" height="60" fill="#8A5A34" stroke={INK} strokeWidth="2.5" /><rect x={-(p.w ?? 120) / 2} y="-120" width={p.w ?? 120} height="64" rx="10" fill={p.color ?? "#fff"} stroke={INK} strokeWidth="4" />{TXT(0, -78, p.size ?? 28, p.text ?? "")}</g>,
  card: ({ p }) => <g><rect x={-(p.w ?? 200) / 2} y="-80" width={p.w ?? 200} height="80" rx="12" fill={p.color ?? "#FFF1C2"} stroke={INK} strokeWidth="4" />{TXT(0, -32, p.size ?? 24, p.text ?? "")}</g>,
  heart: () => <path d="M0 0C-40-26-46-60-24-70c12-5 20 0 24 10 4-10 12-15 24-10 22 10 16 44-24 70Z" fill="#FF6B9A" stroke={INK} strokeWidth="3.5" />,
  star: () => <path d="m0-80 14 28 30 4-22 21 6 30L0-11l-28 14 6-30-22-21 30-4Z" fill="#FFD23F" stroke={INK} strokeWidth="3.5" strokeLinejoin="round" />,
  phone: () => <g><rect x="-22" y="-80" width="44" height="80" rx="8" fill={INK} /><rect x="-17" y="-72" width="34" height="56" rx="3" fill="#7CC8FF" /><circle cy="-8" r="4" fill="#fff" /></g>,
  backpack: () => <g>{T("M-36 0v-70c0-20 16-30 36-30s36 10 36 30V0Z", "#3AA8F5")}<rect x="-24" y="-46" width="48" height="30" rx="6" fill="#0B72BF" stroke={INK} strokeWidth="3" /></g>,
  bench: () => <g><rect x="-110" y="-56" width="220" height="16" rx="5" fill="#C7864A" stroke={INK} strokeWidth="3" /><rect x="-110" y="-96" width="220" height="14" rx="5" fill="#C7864A" stroke={INK} strokeWidth="3" /><rect x="-96" y="-44" width="12" height="44" fill="#6E7382" /><rect x="84" y="-44" width="12" height="44" fill="#6E7382" /></g>,
  trophy: () => <g>{T("M-30-100h60c0 40-10 56-30 60-20-4-30-20-30-60Z", "#FFC43D")}<path d="M-30-90c-20 0-24 24-4 30M30-90c20 0 24 24 4 30" stroke={INK} strokeWidth="4" fill="none" /><rect x="-8" y="-42" width="16" height="22" fill="#E8A91A" stroke={INK} strokeWidth="3" /><rect x="-30" y="-22" width="60" height="22" rx="4" fill="#8A5A34" stroke={INK} strokeWidth="3" /></g>,
  doctorBag: () => <g><rect x="-50" y="-60" width="100" height="60" rx="10" fill="#E8432E" stroke={INK} strokeWidth="3.5" /><path d="M-20-60v-12h40v12" stroke={INK} strokeWidth="4" fill="none" /><path d="M-10-30h20M0-40v20" stroke="#fff" strokeWidth="7" /></g>,
  swimsuit: () => <g>{T("M-30-90c4 10 10 14 14 14h32c4 0 10-4 14-14l6 30c-14 10-18 30-14 60h-58c4-30 0-50-14-60Z", "#3AA8F5")}</g>,
  tag: ({ p }) => <g><path d="M-40-30h62l18 15-18 15h-62Z" fill="#FFE38A" stroke={INK} strokeWidth="3" />{TXT(-6, -8, 20, p.text ?? "$")}</g>,
  puppy: () => <g><ellipse cx="0" cy="-26" rx="36" ry="22" fill="#D9A066" stroke={INK} strokeWidth="3" /><circle cx="34" cy="-50" r="20" fill="#D9A066" stroke={INK} strokeWidth="3" /><path d="M24-64c-6 10-2 24 4 26" fill="#A86E3A" stroke={INK} strokeWidth="2.5" /><circle cx="42" cy="-54" r="3" fill={INK} /><circle cx="52" cy="-46" r="4" fill={INK} /></g>,
  carSide: () => <g>{T("M-120-20v-40c0-10 10-18 20-20l30-36h100l34 36c20 2 36 8 36 22v38Z", "#9AA6B8")}<rect x="-64" y="-108" width="56" height="30" rx="4" fill="#BFE6FF" stroke={INK} strokeWidth="2.5" /><rect x="0" y="-108" width="56" height="30" rx="4" fill="#BFE6FF" stroke={INK} strokeWidth="2.5" /><circle cx="-70" cy="-16" r="20" fill={INK} /><circle cx="70" cy="-16" r="20" fill={INK} /></g>,
  bill: () => <g transform="translate(0 -30)"><rect x="-56" y="-28" width="112" height="56" rx="6" fill="#8FD175" stroke={INK} strokeWidth="3.5" /><circle r="17" fill="#CFF0BE" stroke={INK} strokeWidth="2.5" />{TXT(0, 9, 24, "$")}</g>,
  sandwich: () => <g>{T("M-50 0l50-60 50 60Z", "#F4D59A")}<path d="M-40-10l40-46 40 46" stroke="#4CB944" strokeWidth="6" fill="none" /><path d="M-34-4h68" stroke="#E8432E" strokeWidth="6" /></g>,
  water: () => <g>{T("M-16 0v-70c0-8 6-12 6-18h20c0 6 6 10 6 18V0Z", "#BFE6FF")}<rect x="-10" y="-100" width="20" height="12" rx="3" fill="#3AA8F5" stroke={INK} strokeWidth="2.5" /><rect x="-16" y="-50" width="32" height="20" fill="#3AA8F5" /></g>,
  juice: ({ p }) => <g>{T("M-20 0v-70h40V0Z", p.color ?? "#FF8A3D")}<path d="M10-70v-20h10" stroke={INK} strokeWidth="3" fill="none" /><circle cy="-36" r="10" fill="#FFE38A" stroke={INK} strokeWidth="2" /></g>,
  chips: () => <g>{T("M-30 0l-6-80h72l-6 80Z", "#FFC43D")}<path d="M-36-80l6-8h60l6 8" fill="#E8A91A" stroke={INK} strokeWidth="3" />{TXT(0, -36, 16, "CHIPS")}</g>,
  balloonToy: ({ t }) => <g><path d={`M0 0q${10 * S(t * 2)} -60 0 -120`} stroke={INK} strokeWidth="2.5" fill="none" /><ellipse cx="0" cy="-170" rx="44" ry="52" fill="#FF6B9A" stroke={INK} strokeWidth="3.5" /><ellipse cx="-14" cy="-186" rx="8" ry="14" fill="#fff" opacity=".7" /></g>,
  flowerBed: ({ p, lt }) => <g><rect x="-200" y="-30" width="400" height="30" rx="10" fill="#7A4A22" stroke={INK} strokeWidth="3" />{Array.from({ length: p.n ?? 10 }, (_, i) => { const g = p.grow ? easeOut(clamp(((lt ?? 9) - i * 0.25) / 0.8)) : 1; const fx = -180 + i * (360 / Math.max(1, (p.n ?? 10) - 1)); return g <= 0 ? null : <g key={i} transform={`translate(${fx} -28) scale(${g})`}><path d="M0 0v-46" stroke="#3B8A2E" strokeWidth="5" /><circle cy="-52" r="14" fill={["#FF6B9A", "#FFC43D", "#B59CF5", "#FF6B57"][i % 4]} stroke={INK} strokeWidth="2.5" /><circle cy="-52" r="5" fill="#FFE38A" /></g>; })}</g>,
  puppet: ({ p, t }) => <g transform={`rotate(${6 * S(t * 4)})`}>{T("M-26 0v-90c0-24 52-24 52 0V0Z", p.color ?? "#3AA8F5")}<circle cx="-9" cy="-78" r="7" fill="#fff" stroke={INK} strokeWidth="2" /><circle cx="11" cy="-78" r="7" fill="#fff" stroke={INK} strokeWidth="2" /><circle cx="-8" cy="-77" r="3" fill={INK} /><circle cx="12" cy="-77" r="3" fill={INK} /><path d="M-12-58q12 10 24 0" stroke={INK} strokeWidth="3" fill="none" /></g>,
  puppetStage: () => <g><rect x="-170" y="-130" width="340" height="130" rx="8" fill="#C2304A" stroke={INK} strokeWidth="4" /><rect x="-190" y="-260" width="380" height="40" rx="8" fill="#FFC43D" stroke={INK} strokeWidth="4" />{TXT(0, -232, 26, "PUPPET SHOW")}<rect x="-170" y="-220" width="20" height="90" fill="#8A5A34" /><rect x="150" y="-220" width="20" height="90" fill="#8A5A34" /></g>,
  ladder: ({ p }) => <g>{["Try a new way", "Practise", "Ask for help"].slice(0, p.n ?? 3).map((txt, i) => <g key={i} transform={`translate(${i * 70} ${-i * 60})`}><rect x="-50" y="-40" width="140" height="40" rx="8" fill={["#FFE38A", "#99EDD2", "#B3DCFF"][i]} stroke={INK} strokeWidth="3" />{TXT(20, -14, 16, txt)}</g>)}</g>,
};

function Thing({ p, t, lt }) {
  const draw = THINGS[p.kind];
  if (!draw) return null;
  const u = p.to ? ease(clamp((lt - (p.at ?? 0)) / (p.dur ?? 1.5))) : 0;
  const x = p.to ? lerp(p.x ?? 640, p.to[0], u) : p.x ?? 640;
  const y = p.to ? lerp(p.y ?? FLOOR, p.to[1], u) : p.y ?? FLOOR;
  const pop = p.pop ? easeOut(clamp(((lt ?? 9) - (p.popAt ?? 0)) / 0.45)) : 1;
  if (pop <= 0) return null;
  return <g transform={`translate(${x} ${y}) scale(${(p.s ?? 1) * pop}) rotate(${p.rot ?? 0})`}>{draw({ t, lt, p })}</g>;
}

function Paper({ x, t, spilled = 0, fresh = 1 }) {
  return (
    <g transform={`translate(${x} 488)`}>
      <path d="M-70 4l10-16h120l10 16Z" fill="#fff" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
      <g opacity={fresh} transform="translate(0 -5) scale(1 .35)"><path d="M-10-30c10-20 20-20 30 0v40h-30Z" fill="#E2459A" stroke={INK} strokeWidth="5" /><path d="M-10 10l-12 16h12M20 10l12 16H20" fill="#3AA8F5" stroke={INK} strokeWidth="5" /><circle cx="5" cy="-10" r="7" fill="#BFE6FF" stroke={INK} strokeWidth="4" /></g>
      {spilled > 0 && <ellipse cx="10" cy="-4" rx={60 * spilled} ry={9 * spilled} fill="#FF9A2E" opacity=".85" />}
    </g>
  );
}

function Kite({ t }) {
  return <g transform={`rotate(${8 * S(t * 1.6)})`}><path d="M0-60 44 0 0 70-44 0Z" fill="#FF6B57" stroke={INK} strokeWidth="4" strokeLinejoin="round" /><path d="M0-60 44 0H-44Z" fill="#FFC43D" stroke={INK} strokeWidth="4" strokeLinejoin="round" /><path d="M0-60V70M-44 0h88" stroke={INK} strokeWidth="2.5" /><path d="M-44 0 0 70 44 0" fill="#3AA8F5" opacity=".5" /><path d={`M0 70q${14 * S(t * 4)} 30 0 60q${-14 * S(t * 4)} 30 0 60`} stroke={INK} strokeWidth="3" fill="none" />{[0, 1, 2].map((i) => <path key={i} d={`M-8 ${92 + i * 30}l8 6 8-6`} fill="#B59CF5" stroke={INK} strokeWidth="2.5" />)}</g>;
}

function Germ({ x, y, t }) {
  const w = S(t * 6) * 3;
  return <g transform={`translate(${x} ${y + w})`}><circle r="16" fill="#7CD15A" stroke={INK} strokeWidth="3" />{Array.from({ length: 6 }, (_, i) => <path key={i} d="M0-16v-7" transform={`rotate(${i * 60})`} stroke={INK} strokeWidth="3" strokeLinecap="round" />)}<circle cx="-5" cy="-3" r="4" fill="#fff" /><circle cx="5" cy="-3" r="4" fill="#fff" /><circle cx="-4" cy="-3" r="2" fill={INK} /><circle cx="6" cy="-3" r="2" fill={INK} /><path d="M-5 6q5 4 10 0" stroke={INK} strokeWidth="2.5" fill="none" /></g>;
}

// ───────────────────────── effects ─────────────────────────
function Fx({ fx, t, lt, anchor }) {
  if (!fx) return null;
  const a = anchor ?? { x: 640, y: 400, face: 1, s: 1 };
  const hands = { x: a.x + a.face * 70 * a.s, y: a.y - 150 * a.s };
  const head = { x: a.x + a.face * 10 * a.s, y: a.y - 330 * a.s };
  const fade = clamp(lt / 0.4);
  if (fx.kind === "germs") return <g opacity={fade}>{Array.from({ length: 6 }, (_, i) => { const ang = t * 1.6 + i * 1.05; return <Germ key={i} x={hands.x + Math.cos(ang) * 70} y={hands.y + Math.sin(ang) * 50} t={t + i} />; })}</g>;
  if (fx.kind === "bubbles") return <g opacity={fade}>{Array.from({ length: 16 }, (_, i) => { const life = (t * 0.6 + hash(i)) % 1; const bx = hands.x + (hash(i + 5) - 0.5) * 150 + S(t * 3 + i) * 10; const by = hands.y + 20 - life * 220; const r = 6 + hash(i + 9) * 16; return <g key={i} opacity={1 - life}><circle cx={bx} cy={by} r={r} fill="#E9F7FF" fillOpacity=".5" stroke="#7FC8F0" strokeWidth="2.5" /><circle cx={bx - r * 0.35} cy={by - r * 0.35} r={r * 0.25} fill="#fff" /></g>; })}</g>;
  if (fx.kind === "foam") return <g opacity={fade}>{Array.from({ length: 10 }, (_, i) => { const life = (t * 0.8 + hash(i)) % 1; return <circle key={i} cx={head.x + a.face * 44 * a.s + (hash(i + 2) - 0.5) * 40} cy={head.y + 112 * a.s - life * 30} r={4 + hash(i) * 6} fill="#fff" stroke="#BFE6FF" strokeWidth="2" opacity={1 - life} />; })}</g>;
  if (fx.kind === "sparkles") return <g>{Array.from({ length: 7 }, (_, i) => { const tw = Math.abs(S(t * 3 + i * 1.7)); const sx = a.x + (hash(i) - 0.5) * 260 * a.s; const sy = a.y - (80 + hash(i + 4) * 280) * a.s; return <path key={i} transform={`translate(${sx} ${sy}) scale(${0.4 + tw * 0.9})`} d="M0-18C3-4 4-3 18 0 4 3 3 4 0 18-3 4-4 3-18 0-4-3-3-4 0-18Z" fill="#FFD23F" stroke={INK} strokeWidth="2.5" opacity={fade} />; })}</g>;
  if (fx.kind === "steam") return <g>{Array.from({ length: 6 }, (_, i) => { const life = (t * 0.7 + i / 6) % 1; return <circle key={i} cx={head.x + (i % 2 ? 30 : -30) + S(t * 4 + i) * 8} cy={head.y - life * 90} r={10 + life * 22} fill="#9AA6B8" opacity={(1 - life) * 0.6 * fade} />; })}<path d={`M${head.x - 60} ${head.y + 40}l-20-10M${head.x + 60} ${head.y + 40}l20-10`} stroke="#E2412F" strokeWidth="5" strokeLinecap="round" opacity={fade} /></g>;
  if (fx.kind === "balloon") {
    const cyc = (S((lt * 2 * Math.PI) / 7 - Math.PI / 2) + 1) / 2;
    const breath = fx.mode === "in" ? ease(clamp((lt - 1) / 5)) : fx.mode === "out" ? 1 - ease(clamp((lt - 1.2) / 5)) : cyc;
    const word = fx.mode === "in" ? "in…" : fx.mode === "out" ? "out…" : Math.cos((lt * 2 * Math.PI) / 7 - Math.PI / 2) > 0 ? "in…" : "out…";
    const r = 30 + breath * 62;
    return <g opacity={fade}><g transform={`translate(${a.x + a.face * 170 * a.s} ${a.y - 250 * a.s})`}><ellipse rx={r} ry={r * 1.18} fill="#FF8FB1" fillOpacity=".85" stroke={INK} strokeWidth="3.5" /><path d={`M0 ${r * 1.18}l-6 10h12Z`} fill="#FF8FB1" stroke={INK} strokeWidth="3" /><path d={`M0 ${r * 1.18 + 10}q10 30 0 60`} stroke={INK} strokeWidth="2.5" fill="none" /><ellipse cx={-r * 0.35} cy={-r * 0.45} rx={r * 0.18} ry={r * 0.3} fill="#fff" opacity=".7" /><text y={-r * 1.18 - 16} textAnchor="middle" fontFamily="Fredoka Variable, sans-serif" fontWeight="700" fontSize="34" fill={INK}>{word}</text></g></g>;
  }
  if (fx.kind === "think") return <g opacity={fade} transform={`translate(${head.x + a.face * 150} ${head.y - 50})`}><circle cx={-a.face * 90} cy="90" r="10" fill="#fff" stroke={INK} strokeWidth="3" /><circle cx={-a.face * 60} cy="66" r="16" fill="#fff" stroke={INK} strokeWidth="3" /><ellipse rx="110" ry="80" fill="#fff" stroke={INK} strokeWidth="4" />{fx.text ? <text y="12" textAnchor="middle" fontFamily="Fredoka Variable, sans-serif" fontWeight="700" fontSize={fx.text.length > 8 ? 26 : 34} fill={INK}>{fx.text}</text> : fx.item && fx.item !== "kite" ? <g transform="translate(0 40) scale(.8)">{THINGS[fx.item]({ t, p: {} })}</g> : <g transform="scale(0.75) translate(0 -20)"><Kite t={t} /></g>}</g>;
  if (fx.kind === "word") { const u = easeOut(clamp(lt / 0.35)); return <g transform={`translate(${head.x + a.face * 130} ${head.y - 30}) scale(${0.5 + 0.5 * u}) rotate(${-6 * a.face})`} opacity={u}><path d="M0-58 18-34 48-46 40-16 70 0 40 16 48 46 18 34 0 58-18 34-48 46-40 16-70 0-40-16-48-46-18-34Z" transform={`scale(${1.1 + fx.text.length * 0.12} 1)`} fill="#FFE38A" stroke={INK} strokeWidth="4" strokeLinejoin="round" /><text y="13" textAnchor="middle" fontFamily="Fredoka Variable, sans-serif" fontWeight="700" fontSize="38" fill="#E2412F">{fx.text}</text></g>; }
  if (fx.kind === "notes") return <g opacity={fade}>{Array.from({ length: 5 }, (_, i) => { const life = (t * 0.45 + i / 5) % 1; return <text key={i} x={head.x + a.face * (50 + life * 90) + S(t * 3 + i) * 14} y={head.y + 20 - life * 140} fontSize={30 + 8 * (i % 2)} fill={["#8358F0", "#E2459A", "#3AA8F5"][i % 3]} opacity={1 - life} fontWeight="700">{i % 2 ? "♪" : "♫"}</text>; })}</g>;
  if (fx.kind === "storm") { const flash = (t % 5) < 0.12 || ((t + 0.3) % 5) < 0.06; return <g><rect x="-400" y="-300" width="2100" height="1200" fill="#0B1240" opacity=".35" />{Array.from({ length: 70 }, (_, i) => { const yy = ((t * 900 + hash(i) * 900) % 900) - 150; const xx = hash(i + 3) * 1700 - 200; return <path key={i} d={`M${xx} ${yy}l-8 26`} stroke="#9EC9FF" strokeWidth="3" opacity=".6" />; })}{flash && <rect x="-400" y="-300" width="2100" height="1200" fill="#fff" opacity=".55" />}</g>; }
  if (fx.kind === "shell") return <g opacity={fade} transform={`translate(${a.x} ${a.y - 40 * a.s}) scale(${a.s * 0.9})`}><path d="M-120 40C-120-80-66-150 0-150S120-80 120 40Z" fill="#4CB944" stroke={INK} strokeWidth="5" /><path d="M-60-60 0-30 60-60M-90 20 0-30 90 20M0-30V60M-50 60l-10-60M50 60l10-60" stroke="#2E7F28" strokeWidth="5" fill="none" /></g>;
  if (fx.kind === "paths") return <g opacity={fade} transform={`translate(${head.x + a.face * 160} ${head.y - 10})`}><ellipse rx="120" ry="90" fill="#FFD6E8" stroke={INK} strokeWidth="4" /><path d="M-70 0c20-40 40 30 70-10s50 20 70 0M-60-40c30 10 50-20 90 0M-50 40c30-10 60 20 100 0" stroke="#E2459A" strokeWidth={4 + 4 * clamp(lt / 6)} fill="none" strokeLinecap="round" strokeDasharray="300" strokeDashoffset={300 * (1 - clamp(lt / 4))} /><text y="-100" textAnchor="middle" fontFamily="Fredoka Variable, sans-serif" fontWeight="700" fontSize="26" fill={INK}>brain paths</text></g>;
  if (fx.kind === "hearts") return <g>{Array.from({ length: 6 }, (_, i) => { const life = (t * 0.5 + i / 6) % 1; return <path key={i} transform={`translate(${a.x + (hash(i) - 0.5) * 200} ${a.y - 200 - life * 260}) scale(${0.8 + hash(i + 3)})`} d="M0 8C-14-2-16-14-8-18c5-2 8 0 8 4 0-4 3-6 8-4 8 4 6 16-8 26Z" fill="#FF6B9A" stroke={INK} strokeWidth="2.5" opacity={(1 - life) * fade} />; })}</g>;
  if (fx.kind === "confetti") return <g>{Array.from({ length: 50 }, (_, i) => { const life = (lt * 0.35 + hash(i)) % 1; return <rect key={i} x={hash(i + 1) * 1500 - 110 + S(t * 2 + i) * 30} y={life * 820 - 80} width="14" height="8" rx="2" fill={["#FF6B57", "#FFC43D", "#3AA8F5", "#4CB944", "#8358F0", "#E2459A"][i % 6]} transform={`rotate(${(t * 200 + i * 40) % 360} ${hash(i + 1) * 1500 - 110} ${life * 820 - 80})`} />; })}</g>;
  return null;
}

// ───────────────────────── the stage ─────────────────────────
function Card({ text, age }) {
  if (!text) return null;
  const u = easeOut(clamp(age / 0.45));
  const w = Math.min(1140, 80 + text.length * 22);
  return (
    <g transform={`translate(640 ${lerp(-60, 70, u)})`}>
      <rect x={-w / 2} y="-38" width={w} height="76" rx="26" fill="#fff" stroke={INK} strokeWidth="5" />
      <rect x={-w / 2} y="30" width={w} height="10" rx="5" fill={INK} opacity=".9" />
      <text y="14" textAnchor="middle" fontFamily="Fredoka Variable, sans-serif" fontWeight="700" fontSize="38" fill={INK}>{text}</text>
    </g>
  );
}

function TitleCard({ title, t }) {
  const out = clamp((t - (TITLE - 0.6)) / 0.5);
  if (out >= 1) return null;
  const inn = easeOut(clamp(t / 0.6));
  return (
    <g opacity={1 - out}>
      <rect x="0" y="0" width="1280" height="720" fill={INK} opacity={0.35 * (1 - out)} />
      <g transform={`translate(640 330) scale(${0.7 + 0.3 * inn})`}>
        <rect x="-460" y="-120" width="920" height="240" rx="48" fill="#8358F0" stroke={INK} strokeWidth="7" />
        <rect x="-460" y="96" width="920" height="24" rx="12" fill={INK} opacity=".35" />
        <text y="-46" textAnchor="middle" fontFamily="Fredoka Variable, sans-serif" fontWeight="600" fontSize="34" fill="#FFE38A">avianaa life skills</text>
        <text y="36" textAnchor="middle" fontFamily="Fredoka Variable, sans-serif" fontWeight="700" fontSize={title.length > 20 ? 66 : 76} fill="#fff">{title}</text>
      </g>
    </g>
  );
}

function EndCard({ t, from }) {
  const u = easeOut(clamp((t - from) / 0.6));
  if (u <= 0) return null;
  return (
    <g opacity={u}>
      <rect x="0" y="0" width="1280" height="720" fill="#8358F0" />
      {Array.from({ length: 30 }, (_, i) => <circle key={i} cx={hash(i) * 1280} cy={hash(i + 40) * 720} r={4 + hash(i + 2) * 10} fill="#fff" opacity=".15" />)}
      <g transform={`translate(640 300) scale(${0.85 + 0.15 * u})`}>
        <text y="-20" textAnchor="middle" fontFamily="Fredoka Variable, sans-serif" fontWeight="700" fontSize="92" fill="#fff">Try it today!</text>
        <text y="70" textAnchor="middle" fontFamily="Fredoka Variable, sans-serif" fontWeight="600" fontSize="44" fill="#FFE38A">avianaa.com</text>
      </g>
      <g transform="translate(640 560)"><Quizzy x={0} y={0} face={1} pose="cheer" mood="happy" mouth={0} t={t} /></g>
    </g>
  );
}

/** Where everyone is and what they are doing at time t. */
function frame(cartoon, P, t) {
  const { beats } = P;
  let i = beats.findIndex((b) => t < b.end);
  if (i < 0) i = beats.length - 1;
  const b = beats[i];
  const prev = i > 0 && !b.bgChange ? beats[i - 1].state : b.state;
  const lt = t - b.start;
  const S0 = b.state;
  // camera
  const cu = ease(clamp(lt / 1.3));
  const cam = S0.cam.map((v, k) => lerp(prev.cam[k], v, cu));
  // who is talking now
  const mouths = {};
  const poseNow = {}, moodNow = {};
  for (const l of b.lines) {
    if (t >= l.at - 0.1) { if (l.pose) poseNow[l.who] = l.pose; if (l.mood) moodNow[l.who] = l.mood; }
    if (t >= l.at && t < l.at + l.dur) mouths[l.who] = l.env[Math.min(l.env.length - 1, Math.floor((t - l.at) * 30))] ?? 0;
  }
  const actors = [];
  for (const [id, c] of Object.entries(S0.cast)) {
    if (c.hide) continue;
    const pc = prev.cast[id];
    const fromX = pc && !pc.hide ? pc.x : c.from ?? c.x;
    const dist = c.x - fromX;
    const dur = clamp(Math.abs(dist) / 230, 0.7, 3.2);
    const u = clamp(lt / dur);
    const x = lerp(fromX, c.x, id === "quizzy" ? ease(u) : u);
    const moving = id !== "quizzy" && Math.abs(dist) > 4 && u < 1;
    const traveled = Math.abs(x - fromX);
    const appear = !pc || pc.hide ? (id === "quizzy" ? easeOut(clamp(lt / 0.5)) : 1) : 1;
    const face = moving ? Math.sign(dist) : c.face ?? 1;
    actors.push({ id, x, face, moving, holding: c.hand ? "giver" : Object.values(S0.cast).some((o) => o.hand === id) ? "taker" : null, walk: traveled / 22, pose: poseNow[id] ?? c.pose ?? "stand", mood: moodNow[id] ?? c.mood ?? "happy", mouth: mouths[id] ?? 0, talking: mouths[id] !== undefined, muddy: c.muddy, pajamas: c.pajamas, item: c.item, appear });
  }
  return { b, lt, cam, actors, mouths, prev };
}

function Stage({ cartoon, P, t }) {
  const { b, lt, cam, actors, mouths, prev } = frame(cartoon, P, t);
  const S0 = b.state;
  const [zoom, cx, cy] = cam;
  const tx = 640 - cx * zoom, ty = 360 - cy * zoom;
  const anchorOf = (id) => { const a = actors.find((x) => x.id === id); return a ? { x: a.x, y: FLOOR, face: a.face, s: id === "quizzy" ? 0.7 : LOOKS[id]?.scale ?? 1 } : undefined; };
  const fxList = [].concat(S0.fx ?? []);
  // fade between places
  let fade = 0;
  for (const bb of P.beats) if (bb.bgChange) fade = Math.max(fade, 1 - Math.abs(t - bb.start) / FADE);
  const cardAge = (() => { let k = b.index, start = b.start; while (k > 0 && P.beats[k - 1].state.card === S0.card) { k--; start = P.beats[k].start; } return t - start; })();
  const kite = S0.props.kite?.state === "fly" ? anchorOf("sagana") : null;
  const order = [...actors].sort((p, q) => (p.id === "quizzy") - (q.id === "quizzy"));
  const front = ["table", "bed"];
  // Each prop animates from the moment it last changed, not from the start of every scene.
  const propTime = {}, propPrev = {};
  for (const id of Object.keys(S0.props)) {
    const same = (k) => JSON.stringify(P.beats[k].state.props[id]) === JSON.stringify(S0.props[id]) && P.beats[k].state.bg === S0.bg;
    let k = b.index;
    while (k > 0 && same(k - 1)) k--;
    propTime[id] = t - P.beats[k].start;
    propPrev[id] = k > 0 && P.beats[k - 1].state.bg === S0.bg ? P.beats[k - 1].state.props[id] : undefined;
  }
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1280 720" width="1280" height="720">
      <defs>
        <linearGradient id="skyDay" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#7CC8FF" /><stop offset=".6" stopColor="#CDEBFF" /><stop offset="1" stopColor="#EAF7FF" /></linearGradient>
        <linearGradient id="skyNight" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#141C48" /><stop offset="1" stopColor="#3B4C8C" /></linearGradient>
        <pattern id="check" width="40" height="40" patternUnits="userSpaceOnUse"><rect width="20" height="20" fill="#fff" /><rect x="20" y="20" width="20" height="20" fill="#fff" /></pattern>
        <radialGradient id="vignette" cx=".5" cy=".5" r=".75"><stop offset=".65" stopColor="#000" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity=".22" /></radialGradient>
      </defs>
      <g transform={`translate(${tx} ${ty}) scale(${zoom})`}>
        <Background bg={S0.bg} night={S0.night} t={t} />
        {Object.entries(S0.props).filter(([id, p]) => !front.includes(id) && !p.front).map(([id, p]) => <Prop key={id} id={id} p={p} t={t} lt={propTime[id]} prev={propPrev[id]} mouths={mouths} />)}
        {kite && <g><path d={`M${kite.x + kite.face * 60} ${FLOOR - 330}Q${kite.x + 200} ${260} ${kite.x + 260 + 20 * Math.sin(t)} ${150 + 14 * Math.sin(t * 1.3)}`} stroke={INK} strokeWidth="2.5" fill="none" /><g transform={`translate(${kite.x + 260 + 20 * Math.sin(t)} ${120 + 14 * Math.sin(t * 1.3)})`}><Kite t={t} /></g></g>}
        {order.map((a) => a.id === "quizzy"
          ? <Quizzy key={a.id} x={a.x} face={a.face} pose={a.pose} mood={a.mood} mouth={a.mouth} t={t} talking={a.talking} appear={a.appear} />
          : <Person key={a.id} {...a} t={t} />)}
        {Object.entries(S0.props).filter(([id, p]) => front.includes(id) || p.front).map(([id, p]) => <Prop key={id} id={id} p={p} t={t} lt={propTime[id]} prev={propPrev[id]} mouths={mouths} />)}
        {fxList.map((f, i) => <Fx key={i} fx={f} t={t} lt={lt} anchor={f.on ? anchorOf(f.on) : undefined} />)}
      </g>
      <rect width="1280" height="720" fill="url(#vignette)" />
      <Card text={S0.card} age={cardAge} />
      <TitleCard title={cartoon.title} t={t} />
      {fade > 0 && <rect width="1280" height="720" fill="#fff" opacity={fade} />}
      <EndCard t={t} from={P.speechEnd + 0.4} />
    </svg>
  );
}

// ───────────────────────── page hooks for the recorder ─────────────────────────
let root;
const plans = {};
window.__plan = (id, timing) => { const c = CARTOONS.find((x) => x.id === id); plans[id] = plan(c, timing); return { end: plans[id].end, beats: plans[id].beats.map((b, i) => ({ start: b.start, end: b.end, poster: !!c.beats[i].poster, lines: b.lines.map((l) => ({ who: l.who, text: l.text, at: l.at, dur: l.dur, file: l.file })) })) }; };
// For quick checks without recorded voices: a made-up cartoon and timing.
window.__test = (cartoon) => { CARTOONS.push(cartoon); const timing = cartoon.beats.map((b) => (b.lines ?? []).map(() => ({ dur: 2, env: [], file: "" }))); return window.__plan(cartoon.id, timing); };
window.__seek = (id, t) => {
  const c = CARTOONS.find((x) => x.id === id);
  root ??= createRoot(document.getElementById("stage"));
  flushSync(() => root.render(<Stage cartoon={c} P={plans[id]} t={t} />));
};
