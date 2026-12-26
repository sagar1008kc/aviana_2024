/**
 * Clue Club pictures, drawn as SVG from the case data (no image downloads, sharp on any screen).
 * Every decisive detail is drawn from the same attributes the captions and answer checks use.
 */
import {
  BOOK_SHELF, CASES, PIPE_MAP, PLAY_SCRIPT, ROBOT, flowFrom, runProgram, tileName,
  type Attrs, type CaseDef, type Dir, type Pt, type RobotState,
} from "./cases";

export interface Hotspot {
  id: string;
  kind: "clue" | "cand";
  /** Box in scene units (viewBox 400×300). */
  x: number;
  y: number;
  w: number;
  h: number;
}

/** What the scene looks like right now (lifted mat, lamp, trace, practice robot…). */
export interface SceneState {
  lifted: boolean;
  unfolded: boolean;
  lamp: boolean;
  trace: Pt[];
  practice: RobotState | null;
  chosen: string | null;
  crossed: string[];
}

let uid = 0;
const id = (p: string) => `${p}${++uid}`;
export const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** Place a whole drawing inside another one. */
const inner = (s: string, x: number, y: number, w: number, h: number) => s.replace("<svg ", `<svg x="${x}" y="${y}" width="${w}" height="${h}" `);

export function svg(vb: string, body: string, label?: string, cls = "") {
  const a = label ? `role="img" aria-label="${esc(label)}"` : `aria-hidden="true"`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}" ${a} focusable="false" class="${cls}" preserveAspectRatio="xMidYMid meet">${body}</svg>`;
}

const INK = "#263238";
const tx = (x: number, y: number, s: string, size = 12, fill = INK, extra = "") =>
  `<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" font-family="Fredoka Variable, system-ui, sans-serif" font-weight="600" text-anchor="middle" ${extra}>${esc(s)}</text>`;

function wrap(s: string, max: number): string[] {
  const out: string[] = [];
  let line = "";
  for (const w of s.split(" ")) {
    if ((line + " " + w).trim().length > max && line) {
      out.push(line);
      line = w;
    } else line = (line + " " + w).trim();
  }
  if (line) out.push(line);
  return out;
}

// ───────────────────────── backdrops ─────────────────────────

function sky(top = "#a8dcf5", bottom = "#e3f4fb", h = 300) {
  const g = id("sky");
  return `<defs><linearGradient id="${g}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${top}"/><stop offset="1" stop-color="${bottom}"/></linearGradient></defs><rect width="400" height="${h}" fill="url(#${g})"/>`;
}
const cloud = (x: number, y: number, s = 1) =>
  `<g transform="translate(${x} ${y}) scale(${s})" fill="#fff" opacity=".9"><ellipse cx="0" cy="0" rx="26" ry="12"/><ellipse cx="18" cy="-6" rx="16" ry="12"/><ellipse cx="-16" cy="-4" rx="14" ry="10"/></g>`;
const tree = (x: number, y: number, s = 1) =>
  `<g transform="translate(${x} ${y}) scale(${s})"><rect x="-4" y="0" width="8" height="26" rx="3" fill="#8d6e63"/><circle cx="0" cy="-8" r="20" fill="#43a047"/><circle cx="-12" cy="2" r="13" fill="#66bb6a"/><circle cx="12" cy="0" r="14" fill="#388e3c"/></g>`;

// ───────────────────────── 1. kites ─────────────────────────

const KITE_LOOK: Record<string, { fill: string; mark: string; pattern: "stripes" | "dots" | "chevrons" }> = {
  red: { fill: "#e53935", mark: "#ffcdd2", pattern: "stripes" },
  blue: { fill: "#1e88e5", mark: "#bbdefb", pattern: "dots" },
  yellow: { fill: "#fbc02d", mark: "#fff59d", pattern: "chevrons" },
};

/** A kite tail: string, bows and end, from (x, y) downwards. Same geometry everywhere it is drawn. */
function kiteTail(x: number, y: number, len: number, bowSize: number, a: Attrs, color: string, stroke = 2) {
  let d = `M${x} ${y}`;
  const n = 6;
  for (let i = 1; i <= n; i++) d += ` Q${x + (i % 2 ? 1 : -1) * bowSize * 0.6} ${y + (len * (i - 0.5)) / n} ${x} ${y + (len * i) / n}`;
  let out = `<path d="${d}" stroke="${INK}" stroke-width="${stroke}" fill="none"/>`;
  const bowAt = a.bows === 2 ? [0.3, 0.6] : [0.45];
  for (const t of bowAt) {
    const by = y + len * t, b = bowSize;
    out += `<path d="M${x} ${by} L${x - b} ${by - b * 0.65} L${x - b} ${by + b * 0.65} Z M${x} ${by} L${x + b} ${by - b * 0.65} L${x + b} ${by + b * 0.65} Z" fill="${color}" stroke="${INK}" stroke-width="${stroke * 0.8}" stroke-linejoin="round"/><circle cx="${x}" cy="${by}" r="${b * 0.25}" fill="${INK}"/>`;
  }
  const ey = y + len, el = bowSize * 2.4, w = Math.max(3, bowSize * 0.55);
  out +=
    a.tail === "split"
      ? `<path d="M${x} ${ey} L${x - bowSize * 1.1} ${ey + el} M${x} ${ey} L${x + bowSize * 1.1} ${ey + el}" stroke="${color}" stroke-width="${w}" stroke-linecap="round"/><path d="M${x} ${ey} L${x - bowSize * 1.1} ${ey + el} M${x} ${ey} L${x + bowSize * 1.1} ${ey + el}" stroke="${INK}" stroke-width="${stroke * 0.6}" fill="none" opacity=".5"/>`
      : `<path d="M${x} ${ey} L${x} ${ey + el}" stroke="${color}" stroke-width="${w}" stroke-linecap="round"/><path d="M${x} ${ey} L${x} ${ey + el}" stroke="${INK}" stroke-width="${stroke * 0.6}" opacity=".5"/>`;
  return out;
}

function kiteBody(x: number, y: number, s: number, look: (typeof KITE_LOOK)[string]) {
  const clip = id("kc");
  const pts = `${x},${y - 38 * s} ${x + 28 * s},${y - 8 * s} ${x},${y + 34 * s} ${x - 28 * s},${y - 8 * s}`;
  let pat = "";
  if (look.pattern === "stripes") for (let i = -4; i <= 4; i++) pat += `<rect x="${x + i * 12 * s - 3 * s}" y="${y - 40 * s}" width="${6 * s}" height="${76 * s}" fill="${look.mark}"/>`;
  if (look.pattern === "dots") for (let i = -2; i <= 2; i++) for (let j = -3; j <= 2; j++) pat += `<circle cx="${x + i * 12 * s}" cy="${y + j * 12 * s}" r="${3.2 * s}" fill="${look.mark}"/>`;
  if (look.pattern === "chevrons") for (let j = -3; j <= 2; j++) pat += `<path d="M${x - 30 * s} ${y + j * 12 * s} L${x} ${y + j * 12 * s + 8 * s} L${x + 30 * s} ${y + j * 12 * s}" stroke="${look.mark}" stroke-width="${3.5 * s}" fill="none"/>`;
  return `<defs><clipPath id="${clip}"><polygon points="${pts}"/></clipPath></defs><polygon points="${pts}" fill="${look.fill}"/><g clip-path="url(#${clip})">${pat}</g><polygon points="${pts}" fill="none" stroke="${INK}" stroke-width="${2.2 * s}" stroke-linejoin="round"/><path d="M${x} ${y - 38 * s} L${x} ${y + 34 * s} M${x - 28 * s} ${y - 8 * s} L${x + 28 * s} ${y - 8 * s}" stroke="${INK}" stroke-width="${1.4 * s}" opacity=".6"/>`;
}

const KITE_X: Record<string, number> = { red: 80, blue: 200, yellow: 318 };

function kiteScene(c: CaseDef): { body: string; spots: Hotspot[] } {
  let b = sky() + cloud(60, 40) + cloud(330, 30, 0.8) + cloud(250, 70, 0.6);
  b += `<rect y="222" width="400" height="78" fill="#8bc34a"/><path d="M0 222 Q100 210 200 222 T400 220 V230 H0Z" fill="#9ccc65"/>` + tree(30, 200, 0.9) + tree(372, 204, 0.8);
  b += `<rect x="250" y="236" width="60" height="6" rx="2" fill="#8d6e63"/><rect x="254" y="242" width="4" height="14" fill="#6d4c41"/><rect x="302" y="242" width="4" height="14" fill="#6d4c41"/>`;
  const spots: Hotspot[] = [];
  c.candidates.forEach((cand, i) => {
    const x = KITE_X[cand.id], y = 56 + (i % 2) * 10;
    const look = KITE_LOOK[cand.id];
    b += `<path d="M${x} ${y + 30} Q${x + 30} ${y + 140} ${x + 8 + i * 6} 288" stroke="#5d4037" stroke-width="1.2" fill="none"/>`;
    b += `<g class="cc-sway" style="transform-origin:${x + 8 + i * 6}px 288px;animation-delay:-${i * 0.7}s">${kiteBody(x, y, 0.9, look)}${kiteTail(x, y + 30, 92, 7, cand.attrs, look.fill, 1.4)}</g>`;
    spots.push({ id: cand.id, kind: "cand", x: x - 44, y: y - 40, w: 88, h: 168 });
  });
  // The torn photo on the grass, near the bottom.
  b += `<g transform="translate(166 238) rotate(-8)">${photoCard(c.target, 0.42)}</g>`;
  spots.push({ id: "photo", kind: "clue", x: 150, y: 228, w: 84, h: 70 });
  return { body: b, spots };
}

/** The torn black-and-white photo of the bottom of a kite tail. */
function photoCard(a: Attrs, s: number) {
  const tail = kiteTail(100, 0, 120, 14, a, "#9e9e9e", 2.4);
  const clip = id("pc");
  return `<g transform="scale(${s})"><defs><clipPath id="${clip}"><rect x="40" y="40" width="120" height="110"/></clipPath></defs>
    <path d="M30 34 L50 26 L66 36 L84 24 L104 34 L122 22 L140 32 L158 24 L170 34 V176 H30 Z" fill="#fafafa" stroke="#90a4ae" stroke-width="2"/>
    <rect x="40" y="40" width="120" height="110" fill="#eceff1"/><g clip-path="url(#${clip})" transform="translate(0 -20)">${tail}</g></g>`;
}

function kiteZoom(cand: string, a: Attrs) {
  const look = KITE_LOOK[cand];
  return svg("0 0 200 230", `<rect width="200" height="230" fill="#e3f4fb"/>${kiteBody(100, 22, 1.1, look)}${kiteTail(100, 60, 120, 14, a, look.fill, 2.4)}`);
}

// ───────────────────────── 2. shoes ─────────────────────────

const SHOE_COLOR: Record<string, string> = { green: "#43a047", orange: "#fb8c00", purple: "#8e24aa" };

/** A shoe sole: bars across the middle and a shape at the heel. Also used for the paint print. */
function sole(a: Attrs, fill: string, mark: string, x = 0, y = 0, s = 1, stroke = INK) {
  let out = `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 -70 C26 -70 34 -40 32 -10 C30 20 26 40 24 58 C22 72 -22 72 -24 58 C-26 40 -30 20 -32 -10 C-34 -40 -26 -70 0 -70Z" fill="${fill}" stroke="${stroke}" stroke-width="2.5"/>`;
  const n = Number(a.bars);
  for (let i = 0; i < n; i++) out += `<rect x="-22" y="${-48 + i * 16}" width="44" height="9" rx="4" fill="${mark}"/>`;
  if (a.heel === "star") out += `<path d="M0 30 L5 41 L17 42 L8 50 L11 62 L0 56 L-11 62 L-8 50 L-17 42 L-5 41Z" fill="${mark}"/>`;
  else out += `<circle cx="0" cy="47" r="12" fill="${mark}"/>`;
  return out + `</g>`;
}

function sneaker(x: number, y: number, s: number, color: string) {
  return `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-40 0 C-40 -14 -30 -26 -14 -28 L4 -30 C12 -18 26 -14 40 -10 C48 -8 50 0 46 4 H-40Z" fill="${color}" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/><rect x="-42" y="2" width="90" height="9" rx="4" fill="#fff" stroke="${INK}" stroke-width="2.2"/><path d="M-6 -26 L6 -12 M0 -28 L12 -14 M8 -26 L18 -14" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/></g>`;
}

function shoeScene(c: CaseDef, st: SceneState): { body: string; spots: Hotspot[] } {
  let b = `<rect width="400" height="300" fill="#fff3e0"/><rect y="170" width="400" height="130" fill="#d7ccc8"/>`;
  b += `<rect x="20" y="30" width="80" height="100" fill="#fff" stroke="#8d6e63" stroke-width="4"/><path d="M30 110 Q50 70 66 96 T92 80" stroke="#42a5f5" stroke-width="6" fill="none"/><circle cx="76" cy="54" r="12" fill="#ffca28"/>`;
  b += `<g><rect x="300" y="132" width="28" height="36" rx="3" fill="#1e88e5"/><rect x="334" y="140" width="28" height="28" rx="3" fill="#e53935"/><ellipse cx="314" cy="132" rx="14" ry="4" fill="#90caf9"/></g>`;
  // Paint mat; the corner lifts to show the print.
  b += `<path d="M150 190 H290 L300 270 H140 Z" fill="#90a4ae" stroke="#546e7a" stroke-width="3"/>`;
  b += `<g transform="translate(250 252) rotate(-90)">${sole(c.target, "#bbdefb", "#1565c0", 0, 0, 0.34, "#1565c0")}</g>`;
  if (!st.lifted) b += `<path d="M228 228 H297 L300 270 H222 Z" fill="#78909c" stroke="#546e7a" stroke-width="3"/><path d="M286 252 l10 14" stroke="#eceff1" stroke-width="3"/>`;
  else b += `<path d="M228 228 L297 228 L262 196 Z" fill="#b0bec5" stroke="#546e7a" stroke-width="3"/>`;
  const spots: Hotspot[] = [{ id: "print", kind: "clue", x: 214, y: 196, w: 92, h: 80 }];
  c.candidates.forEach((cand, i) => {
    const sx = 64, sy = 200 + i * 34;
    b += sneaker(sx, sy, 0.62, SHOE_COLOR[cand.id]);
    spots.push({ id: cand.id, kind: "cand", x: sx - 34, y: sy - 24, w: 74, h: 34 });
  });
  return { body: b, spots };
}

// ───────────────────────── 3. school play ─────────────────────────

const KID: Record<string, { skin: string; shirt: string; hat: string; name: string }> = {
  leo: { skin: "#f1c27d", shirt: "#7e57c2", hat: "crown", name: "Leo" },
  maya: { skin: "#8d5524", shirt: "#8d6e63", hat: "bear", name: "Maya" },
  jo: { skin: "#e0ac69", shirt: "#ff7043", hat: "fox", name: "Jo" },
  sam: { skin: "#c68642", shirt: "#78909c", hat: "owl", name: "Sam" },
};

function kid(x: number, y: number, s: number, k: string, holding: boolean) {
  const v = KID[k];
  let hat = "";
  if (v.hat === "crown") hat = `<path d="M-14 -40 L-14 -52 L-7 -45 L0 -54 L7 -45 L14 -52 L14 -40Z" fill="#ffca28" stroke="${INK}" stroke-width="1.6"/>`;
  if (v.hat === "bear") hat = `<circle cx="-13" cy="-40" r="6" fill="#6d4c41" stroke="${INK}" stroke-width="1.4"/><circle cx="13" cy="-40" r="6" fill="#6d4c41" stroke="${INK}" stroke-width="1.4"/>`;
  if (v.hat === "fox") hat = `<path d="M-15 -36 L-11 -52 L-4 -40Z M15 -36 L11 -52 L4 -40Z" fill="#ff7043" stroke="${INK}" stroke-width="1.4"/>`;
  if (v.hat === "owl") hat = `<path d="M-14 -38 L-12 -50 L-6 -41Z M14 -38 L12 -50 L6 -41Z" fill="#8d6e63" stroke="${INK}" stroke-width="1.4"/>`;
  // The same calm face for every child.
  const face = `<circle cx="-5" cy="-27" r="1.8" fill="${INK}"/><circle cx="5" cy="-27" r="1.8" fill="${INK}"/><path d="M-4 -20 Q0 -18 4 -20" stroke="${INK}" stroke-width="1.5" fill="none"/>`;
  const script = holding
    ? `<rect x="-14" y="-4" width="28" height="18" rx="2" fill="#fff" stroke="${INK}" stroke-width="1.4"/><path d="M-10 1 H10 M-10 5 H8 M-10 9 H10" stroke="#90a4ae" stroke-width="1.2"/>`
    : `<g transform="translate(20 46) rotate(-12)"><rect x="-12" y="-6" width="24" height="10" rx="2" fill="#fff" stroke="${INK}" stroke-width="1.2"/><path d="M-8 -2 H8" stroke="#90a4ae" stroke-width="1.2"/></g>`;
  return `<g transform="translate(${x} ${y}) scale(${s})"><rect x="-12" y="-12" width="24" height="40" rx="9" fill="${v.shirt}" stroke="${INK}" stroke-width="1.6"/><rect x="-10" y="26" width="8" height="22" rx="3" fill="#455a64"/><rect x="2" y="26" width="8" height="22" rx="3" fill="#455a64"/><circle cx="0" cy="-27" r="14" fill="${v.skin}" stroke="${INK}" stroke-width="1.6"/>${hat}${face}${script}</g>`;
}

const PLAY_X: Record<string, number> = { leo: 70, maya: 160, jo: 248, sam: 334 };

function playScene(c: CaseDef): { body: string; spots: Hotspot[] } {
  let b = `<rect width="400" height="300" fill="#4a148c"/><rect y="200" width="400" height="100" fill="#8d6e63"/><rect y="196" width="400" height="8" fill="#5d4037"/>`;
  b += `<path d="M0 0 H70 Q50 100 66 200 H0Z" fill="#c62828"/><path d="M400 0 H330 Q350 100 334 200 H400Z" fill="#c62828"/><rect width="400" height="22" fill="#b71c1c"/><path d="M0 22 H400" stroke="#ffca28" stroke-width="4" stroke-dasharray="10 6"/>`;
  b += `<ellipse cx="200" cy="40" rx="150" ry="16" fill="#fff59d" opacity=".18"/>`;
  const spots: Hotspot[] = [];
  for (const cand of c.candidates) {
    const x = PLAY_X[cand.id];
    b += kid(x, 168, 1.15, cand.id, cand.attrs.holding as boolean);
    // Speech bubble: tap it to hear what the child says.
    b += `<g><path d="M${x - 30} 70 h60 a8 8 0 0 1 8 8 v22 a8 8 0 0 1 -8 8 h-24 l-6 10 l-4 -10 h-26 a8 8 0 0 1 -8 -8 v-22 a8 8 0 0 1 8 -8z" fill="#fff" stroke="${INK}" stroke-width="2"/>${tx(x, 94, "• • •", 16)}</g>`;
    b += tx(x, 236, KID[cand.id].name, 13, "#fff");
    spots.push({ id: cand.id, kind: "cand", x: x - 40, y: 66, w: 80, h: 160 });
  }
  // The rehearsal script on a music stand at the front of the stage.
  b += `<g transform="translate(200 262)"><rect x="-2" y="-6" width="4" height="34" fill="#37474f"/><rect x="-30" y="-24" width="60" height="22" rx="3" fill="#fff" stroke="${INK}" stroke-width="2"/><path d="M-24 -17 H24 M-24 -11 H18 M-24 -6 H22" stroke="#90a4ae" stroke-width="1.6"/></g>`;
  spots.push({ id: "script", kind: "clue", x: 160, y: 232, w: 80, h: 64 });
  return { body: b, spots };
}

function scriptZoom() {
  let b = `<rect width="240" height="262" fill="#fffde7"/><rect x="8" y="8" width="224" height="246" rx="6" fill="#fff" stroke="#bdbdbd" stroke-width="2"/>${tx(120, 30, "THE MOONLIGHT RACE · Scene 2", 12, "#6a1b9a")}`;
  PLAY_SCRIPT.forEach((s, i) => {
    const y = 56 + i * 52;
    b += `<text x="20" y="${y}" font-size="12" font-weight="700" fill="#6a1b9a" font-family="Fredoka Variable, system-ui, sans-serif">${s.role}:</text>`;
    b += wrap(`"${s.line}"`, 32).map((l, j) => `<text x="20" y="${y + 15 + j * 14}" font-size="12" fill="${INK}" font-family="Fredoka Variable, system-ui, sans-serif">${esc(l)}</text>`).join("");
  });
  return svg("0 0 240 262", b, "The rehearsal script");
}

function kidZoom(cand: string, a: Attrs) {
  const quote = wrap(`"${a.line}"`, 26);
  const h = 22 + quote.length * 15;
  let b = `<rect width="220" height="230" fill="#ede7f6"/><path d="M14 10 h192 a10 10 0 0 1 10 10 v${h} a10 10 0 0 1 -10 10 h-80 l-12 14 l-6 -14 h-94 a10 10 0 0 1 -10 -10 v-${h} a10 10 0 0 1 10 -10z" fill="#fff" stroke="${INK}" stroke-width="2"/>`;
  b += quote.map((l, i) => tx(110, 34 + i * 15, l, 12.5)).join("");
  b += kid(110, 172, 1.6, cand, a.holding as boolean);
  return svg("0 0 220 230", b);
}

// ───────────────────────── 4. lunch bags ─────────────────────────

const patchArt = (kind: string, x: number, y: number, s: number) =>
  kind === "leaf"
    ? `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 -16 C14 -12 16 6 0 16 C-16 6 -14 -12 0 -16Z" fill="#66bb6a" stroke="#1b5e20" stroke-width="2"/><path d="M0 -12 V14" stroke="#1b5e20" stroke-width="1.6"/></g>`
    : `<g transform="translate(${x} ${y}) scale(${s})"><path d="M6 -16 A16 16 0 1 0 6 16 A12 12 0 1 1 6 -16Z" fill="#ffd54f" stroke="#f57f17" stroke-width="2"/></g>`;
const pullArt = (kind: string, x: number, y: number, s: number) =>
  `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 -10 V0" stroke="${INK}" stroke-width="2"/>${kind === "square" ? `<rect x="-8" y="0" width="16" height="16" fill="#eceff1" stroke="${INK}" stroke-width="2.4"/>` : `<circle cx="0" cy="8" r="8.5" fill="#eceff1" stroke="${INK}" stroke-width="2.4"/>`}</g>`;

function bagSide(x: number, y: number, s: number, n: number) {
  return `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-14 -30 Q0 -48 14 -30" stroke="${INK}" stroke-width="3" fill="none"/><rect x="-20" y="-30" width="40" height="56" rx="6" fill="#1976d2" stroke="${INK}" stroke-width="2.4"/><rect x="-20" y="-30" width="40" height="8" fill="#1565c0"/><g transform="translate(16 -20)"><rect x="-2" y="0" width="16" height="20" rx="3" fill="#fff" stroke="${INK}" stroke-width="1.6"/>${tx(6, 15, String(n), 12)}</g></g>`;
}

function bagsScene(c: CaseDef, st: SceneState): { body: string; spots: Hotspot[] } {
  let b = `<rect width="400" height="300" fill="#e8f5e9"/><rect y="180" width="400" height="120" fill="#a1887f"/><rect x="0" y="170" width="400" height="14" fill="#6d4c41"/>`;
  b += `<rect x="20" y="20" width="160" height="44" rx="8" fill="#fff" stroke="#81c784" stroke-width="3"/>${tx(100, 48, "LOST & FOUND", 16, "#2e7d32")}`;
  const spots: Hotspot[] = [];
  c.candidates.forEach((cand, i) => {
    const x = 70 + i * 86;
    b += bagSide(x, 140, 1.3, i + 1);
    spots.push({ id: cand.id, kind: "cand", x: x - 36, y: 80, w: 72, h: 100 });
  });
  // The claim ticket on the counter, folded until opened.
  b += st.unfolded
    ? `<g transform="translate(300 236)">${ticketArt(c.target, 0.55)}</g>`
    : `<g transform="translate(300 236) rotate(-6)"><rect x="-30" y="-18" width="60" height="36" rx="4" fill="#fff8e1" stroke="#f9a825" stroke-width="2.4"/><path d="M-30 0 H30" stroke="#f9a825" stroke-width="2" stroke-dasharray="4 3"/>${tx(0, -4, "TICKET", 10, "#e65100")}</g>`;
  spots.push({ id: "ticket", kind: "clue", x: 250, y: 200, w: 100, h: 76 });
  return { body: b, spots };
}

function ticketArt(a: Attrs, s: number) {
  return `<g transform="scale(${s})"><rect x="-90" y="-60" width="180" height="120" rx="8" fill="#fff8e1" stroke="#f9a825" stroke-width="3"/>${tx(0, -38, "CLAIM TICKET · MINA", 13, "#e65100")}
    ${patchArt(String(a.patch), -40, 0, 1.3)}${tx(-40, 44, "PATCH", 11)}${pullArt(String(a.pull), 40, -8, 1.3)}${tx(40, 44, "PULL", 11)}</g>`;
}

function bagZoom(n: number, a: Attrs, view: string) {
  if (view === "top") {
    return svg("0 0 200 200", `<rect width="200" height="200" fill="#e3f2fd"/>${tx(100, 24, `Bag ${n} · top`, 13)}<rect x="30" y="60" width="140" height="70" rx="10" fill="#1976d2" stroke="${INK}" stroke-width="3"/><path d="M40 95 H160" stroke="#0d47a1" stroke-width="4" stroke-dasharray="5 3"/>${pullArt(String(a.pull), 150, 104, 2.2)}`);
  }
  return svg("0 0 200 200", `<rect width="200" height="200" fill="#e3f2fd"/>${tx(100, 24, `Bag ${n} · front`, 13)}<path d="M70 50 Q100 20 130 50" stroke="${INK}" stroke-width="5" fill="none"/><rect x="45" y="48" width="110" height="130" rx="12" fill="#1976d2" stroke="${INK}" stroke-width="3"/>${patchArt(String(a.patch), 100, 115, 2.2)}`);
}

// ───────────────────────── 5. books ─────────────────────────

const SYM_COLOR: Record<string, string> = { leaf: "#2e7d32", wave: "#1565c0" };
const symbolArt = (sym: string, x: number, y: number, s: number, fill = "#fff") =>
  sym === "leaf"
    ? `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 -8 C7 -6 8 3 0 8 C-8 3 -7 -6 0 -8Z" fill="${fill}"/></g>`
    : `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-8 2 Q-4 -4 0 2 T8 2" stroke="${fill}" stroke-width="2.6" fill="none" stroke-linecap="round"/><path d="M-8 -4 Q-4 -10 0 -4 T8 -4" stroke="${fill}" stroke-width="2.6" fill="none" stroke-linecap="round" opacity=".7"/></g>`;

function spine(x: number, y: number, w: number, h: number, sym: string, n: number, big = false) {
  return `<g><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" fill="${SYM_COLOR[sym]}" stroke="${INK}" stroke-width="${big ? 3 : 1.8}"/>${symbolArt(sym, x + w / 2, y + h * 0.28, big ? 2.4 : 1.2)}${tx(x + w / 2, y + h * 0.62, String(n), big ? 34 : 13, "#fff")}${tx(x + w / 2, y + h * 0.86, sym.toUpperCase(), big ? 14 : 7, "#fff")}</g>`;
}

function booksScene(c: CaseDef, st: SceneState, filled?: string): { body: string; spots: Hotspot[] } {
  let b = `<rect width="400" height="300" fill="#fbe9e7"/><rect x="10" y="20" width="380" height="120" fill="#8d6e63"/><rect x="18" y="28" width="364" height="100" fill="#5d4037"/><rect x="10" y="128" width="380" height="12" fill="#6d4c41"/>`;
  const spots: Hotspot[] = [];
  BOOK_SHELF.books.forEach((bk, i) => {
    const x = 26 + i * 44;
    if (bk) b += spine(x, 36, 38, 90, bk.symbol, bk.n);
    else if (filled) {
      const cand = c.candidates.find((x2) => x2.id === filled)!;
      b += `<g class="cc-slide-in">${spine(x, 36, 38, 90, String(cand.attrs.symbol), Number(cand.attrs.number))}</g>`;
    } else {
      b += `<rect x="${x}" y="36" width="38" height="90" rx="3" fill="#3e2723" stroke="#ffca28" stroke-width="2.5" stroke-dasharray="5 4"/>${tx(x + 19, 86, "?", 22, "#ffca28")}`;
      spots.push({ id: "gap", kind: "clue", x: x - 20, y: 28, w: 78, h: 106 });
    }
  });
  // Shelf guide sign.
  b += `<g transform="translate(60 196)"><rect x="-50" y="-34" width="100" height="68" rx="6" fill="#fff" stroke="#ff7043" stroke-width="3"/>${tx(0, -16, "SHELF GUIDE", 10, "#e64a19")}${symbolArt("leaf", -30, 6, 1.3, SYM_COLOR.leaf)}${tx(-12, 10, "→", 12)}${symbolArt("wave", 6, 6, 1.3, SYM_COLOR.wave)}${tx(28, 10, "1 2 3", 9)}</g>`;
  spots.push({ id: "guide", kind: "clue", x: 6, y: 158, w: 108, h: 76 });
  // Book cart with the four candidates.
  b += `<rect x="140" y="250" width="240" height="12" rx="4" fill="#78909c"/><circle cx="160" cy="276" r="12" fill="#455a64"/><circle cx="360" cy="276" r="12" fill="#455a64"/><rect x="146" y="262" width="6" height="8" fill="#78909c"/><rect x="366" y="262" width="6" height="8" fill="#78909c"/>`;
  c.candidates.forEach((cand, i) => {
    if (cand.id === filled) return;
    const x = 156 + i * 56;
    b += spine(x, 168, 44, 82, String(cand.attrs.symbol), Number(cand.attrs.number));
    spots.push({ id: cand.id, kind: "cand", x: x - 4, y: 164, w: 52, h: 90 });
  });
  void st;
  return { body: b, spots };
}

function bookZoom(a: Attrs) {
  return svg("0 0 200 220", `<rect width="200" height="220" fill="#fbe9e7"/>${spine(60, 14, 80, 192, String(a.symbol), Number(a.number), true)}`);
}

function gapZoom() {
  const i = BOOK_SHELF.books.indexOf(null);
  const l = BOOK_SHELF.books[i - 1]!, r = BOOK_SHELF.books[i + 1]!;
  return svg("0 0 240 200", `<rect width="240" height="200" fill="#5d4037"/>${spine(14, 20, 64, 160, l.symbol, l.n, true)}<rect x="88" y="20" width="64" height="160" rx="4" fill="#3e2723" stroke="#ffca28" stroke-width="3" stroke-dasharray="6 5"/>${tx(120, 112, "?", 40, "#ffca28")}${spine(162, 20, 64, 160, r.symbol, r.n, true)}`);
}

function guideZoom() {
  let b = `<rect width="240" height="200" fill="#fff"/><rect x="8" y="8" width="224" height="184" rx="8" fill="#fff3e0" stroke="#ff7043" stroke-width="3"/>${tx(120, 32, "SHELF GUIDE", 15, "#e64a19")}`;
  b += tx(120, 56, "1. Group books by symbol:", 11.5);
  b += `${spine(56, 66, 26, 54, "leaf", 1)}${spine(86, 66, 26, 54, "leaf", 2)}${tx(124, 98, "then", 11)}${spine(140, 66, 26, 54, "wave", 1)}${spine(170, 66, 26, 54, "wave", 2)}`;
  b += tx(120, 146, "2. Inside a group, count up:", 11.5) + tx(120, 168, "1, 2, 3, 4 …", 14, "#1565c0");
  return svg("0 0 240 200", b);
}

// ───────────────────────── 6. puppets ─────────────────────────

/** A bird puppet. Facing right is drawn as is; facing left is drawn turned around (the puppet itself is turned). */
function puppetShape(a: Attrs, fill: string, stroke: string, sw = 2.2) {
  const tail = a.tail === "forked" ? `<path d="M-30 4 L-52 -8 L-44 4 L-52 16 Z" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round"/>` : `<circle cx="-40" cy="4" r="10" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/><path d="M-32 4 H-30" stroke="${fill}" stroke-width="8"/>`;
  const wings = a.wing === "raised"
    ? `<path d="M-6 -10 L-18 -46 L10 -14 Z" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round"/><path d="M-4 8 L-22 22 L10 12 Z" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round"/>`
    : `<path d="M-6 4 L-24 26 L12 10 Z" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round"/><path d="M0 8 L-14 30 L16 12 Z" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round"/>`;
  const body = `<ellipse cx="0" cy="4" rx="32" ry="16" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/><circle cx="34" cy="-8" r="12" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/><path d="M44 -10 L60 -6 L44 -2 Z" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round"/>`;
  const eye = fill === "#1a1a2e" ? "" : `<circle cx="38" cy="-11" r="2.5" fill="${INK}"/>`;
  const flip = a.facing === "left" ? ` transform="scale(-1 1)"` : "";
  return `<g${flip}>${tail}${body}${wings}${eye}</g>`;
}

const PUPPET_FILL = ["#ef5350", "#42a5f5", "#ab47bc", "#ffa726"];

function puppetScene(c: CaseDef, st: SceneState): { body: string; spots: Hotspot[] } {
  let b = `<rect width="400" height="300" fill="#311b92"/><rect x="60" y="20" width="280" height="150" rx="8" fill="#5d4037"/><rect x="74" y="32" width="252" height="124" fill="${st.lamp ? "#fff8e1" : "#d7ccc8"}"/>`;
  b += `<g transform="translate(200 96) scale(1.25)">${puppetShape(c.target, "#1a1a2e", "#1a1a2e")}</g>`;
  b += `<path d="M60 20 H120 Q100 90 118 170 H60Z" fill="#c62828"/><path d="M340 20 H280 Q300 90 282 170 H340Z" fill="#c62828"/>`;
  // Lamp.
  b += `<g transform="translate(360 210)"><rect x="-4" y="-20" width="8" height="60" fill="#455a64"/><path d="M-18 -40 L18 -40 L10 -20 H-10Z" fill="${st.lamp ? "#ffeb3b" : "#90a4ae"}" stroke="${INK}" stroke-width="2"/>${st.lamp ? `<path d="M-14 -40 L-90 -150 L-30 -150 Z" fill="#fff59d" opacity=".35"/>` : ""}${tx(0, 54, st.lamp ? "LAMP ON" : "LAMP OFF", 10, "#fff")}</g>`;
  const spots: Hotspot[] = [{ id: "shadow", kind: "clue", x: 110, y: 40, w: 180, h: 110 }, { id: "lamp", kind: "clue", x: 330, y: 160, w: 64, h: 110 }];
  b += `<rect x="20" y="236" width="300" height="10" rx="3" fill="#8d6e63"/>`;
  c.candidates.forEach((cand, i) => {
    const x = 52 + i * 76;
    b += `<rect x="${x - 2}" y="${220}" width="4" height="40" fill="#a1887f"/><g transform="translate(${x} 214) scale(0.55)">${puppetShape(cand.attrs, PUPPET_FILL[i], INK)}</g>${tx(x, 282, `Puppet ${i + 1}`, 11, "#fff")}`;
    spots.push({ id: cand.id, kind: "cand", x: x - 36, y: 180, w: 72, h: 110 });
  });
  return { body: b, spots };
}

function puppetZoom(i: number, a: Attrs, lamp: boolean, target: Attrs) {
  if (!lamp) return svg("0 0 220 180", `<rect width="220" height="180" fill="#ede7f6"/><rect x="108" y="20" width="4" height="150" fill="#a1887f"/><g transform="translate(110 80) scale(1.5)">${puppetShape(a, PUPPET_FILL[i], INK)}</g>`);
  return svg("0 0 240 220", `<rect width="240" height="220" fill="#ede7f6"/>${tx(60, 18, "Its shadow", 11)}${tx(180, 18, "Frozen shadow", 11)}<rect x="6" y="26" width="108" height="90" rx="6" fill="#fff8e1"/><rect x="126" y="26" width="108" height="90" rx="6" fill="#d7ccc8"/><g transform="translate(60 74) scale(0.85)">${puppetShape(a, "#1a1a2e", "#1a1a2e")}</g><g transform="translate(180 74) scale(0.85)">${puppetShape(target, "#1a1a2e", "#1a1a2e")}</g><g transform="translate(120 170) scale(0.75)">${puppetShape(a, PUPPET_FILL[i], INK)}</g>`);
}

// ───────────────────────── 7. pipes ─────────────────────────

const PX = (c: number) => 36 + c * 54;
const PY = (r: number) => 42 + r * 44;

function pot(id: string, x: number, y: number) {
  const plant: Record<string, string> = {
    tulip: `<path d="M0 -10 V-30" stroke="#388e3c" stroke-width="3"/><path d="M-8 -42 L-8 -30 Q0 -24 8 -30 L8 -42 L4 -36 L0 -44 L-4 -36Z" fill="#e91e63" stroke="${INK}" stroke-width="1.4"/>`,
    daisy: `<path d="M0 -10 V-28" stroke="#388e3c" stroke-width="3"/>${[0, 60, 120, 180, 240, 300].map((r) => `<ellipse cx="0" cy="-40" rx="4" ry="8" fill="#fff" stroke="${INK}" stroke-width="1" transform="rotate(${r} 0 -34)"/>`).join("")}<circle cx="0" cy="-34" r="4.5" fill="#fbc02d"/>`,
    fern: `${[-36, -18, 0, 18, 36].map((r) => `<path d="M0 -8 Q${r * 0.5} -30 ${r * 0.7} -42" stroke="#2e7d32" stroke-width="4" fill="none" stroke-linecap="round"/>`).join("")}`,
    cactus: `<rect x="-6" y="-40" width="12" height="32" rx="6" fill="#43a047" stroke="${INK}" stroke-width="1.4"/><path d="M-6 -24 H-12 V-32" stroke="#43a047" stroke-width="6" fill="none" stroke-linecap="round"/>`,
  };
  return `<g transform="translate(${x} ${y})">${plant[id]}<path d="M-14 -10 H14 L10 12 H-10Z" fill="#d84315" stroke="${INK}" stroke-width="1.6"/></g>`;
}

const tankShape = (shape: string, x: number, y: number, s = 1) => {
  const sym = shape === "star" ? `<path d="M0 -9 L2.6 -3 L9 -2.6 L4 1.6 L5.6 8 L0 4.4 L-5.6 8 L-4 1.6 L-9 -2.6 L-2.6 -3Z" fill="#fff"/>`
    : shape === "circle" ? `<circle r="7" fill="#fff"/>` : `<path d="M0 -8 L8 6 H-8Z" fill="#fff"/>`;
  return `<g transform="translate(${x} ${y}) scale(${s})"><rect x="-18" y="-22" width="36" height="34" rx="7" fill="#0277bd" stroke="${INK}" stroke-width="2"/><g transform="translate(0 -5)">${sym}</g></g>`;
};

/** The whole pipe map, drawn from PIPE_MAP (also the source of the answer and the reveal). */
export function pipeMapSvg(st: Pick<SceneState, "trace">, opts: { route?: Pt[]; label?: string } = {}) {
  let b = `<rect width="400" height="300" fill="#e8f5e9"/><path d="M0 0 H400 V30 H0Z" fill="#c8e6c9"/>${[60, 140, 220, 300, 380].map((x) => `<path d="M${x} 0 V300" stroke="#c8e6c9" stroke-width="3"/>`).join("")}`;
  const bridgeOn = (p: { id: string }) => PIPE_MAP.bridges.find((br) => br.over === p.id);
  const pipe = (pts: Pt[], color: string, w: number, hop?: Pt) => {
    let d = `M${PX(pts[0][0])} ${PY(pts[0][1])}`;
    for (let i = 1; i < pts.length; i++) {
      const [x2, y2] = [PX(pts[i][0]), PY(pts[i][1])];
      if (hop && pts[i - 1][1] === pts[i][1] && pts[i][1] === hop[1] && Math.min(pts[i - 1][0], pts[i][0]) < hop[0] && Math.max(pts[i - 1][0], pts[i][0]) > hop[0]) {
        const hx = PX(hop[0]), hy = PY(hop[1]);
        d += ` L${hx - 14} ${hy} A14 14 0 0 1 ${hx + 14} ${hy}`;
      }
      d += ` L${x2} ${y2}`;
    }
    return `<path d="${d}" stroke="${color}" stroke-width="${w}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
  };
  // Under pipes first, then pipes that hop over a bridge.
  const order = [...PIPE_MAP.pipes].sort((a, b2) => Number(!!bridgeOn(a)) - Number(!!bridgeOn(b2)));
  for (const p of order) {
    const hop = bridgeOn(p)?.at;
    b += pipe(p.pts, INK, 12, hop) + pipe(p.pts, "#b0bec5", 7, hop);
  }
  for (const br of PIPE_MAP.bridges) b += tx(PX(br.at[0]), PY(br.at[1]) - 20, "BRIDGE", 8.5, "#37474f");
  // Valves at the middle of their pipe.
  for (const p of PIPE_MAP.pipes) {
    if (!p.valve) continue;
    const a = p.pts[0], z = p.pts[1];
    const vx = (PX(a[0]) + PX(z[0])) / 2, vy = (PY(a[1]) + PY(z[1])) / 2;
    const along = a[1] === z[1];
    const open = p.valve.open;
    const handle = (open ? along : !along) ? `M${vx - 12} ${vy} H${vx + 12}` : `M${vx} ${vy - 12} V${vy + 12}`;
    b += `<circle cx="${vx}" cy="${vy}" r="10" fill="${open ? "#43a047" : "#e53935"}" stroke="${INK}" stroke-width="2"/><path d="${handle}" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>`;
    if (!open) b += `<path d="M${vx - 5} ${vy - 5} L${vx + 5} ${vy + 5} M${vx + 5} ${vy - 5} L${vx - 5} ${vy + 5}" stroke="#fff" stroke-width="2"/>`;
    b += tx(vx + (along ? 0 : 30), vy + (along ? -16 : 4), open ? "OPEN" : "CLOSED", 9, open ? "#1b5e20" : "#b71c1c");
  }
  for (const t of PIPE_MAP.tanks) b += tankShape(t.shape, PX(t.at[0]), PY(t.at[1]) - 6) + tx(PX(t.at[0]), PY(t.at[1]) + 20, t.shape.toUpperCase(), 8, "#01579b");
  for (const p of PIPE_MAP.pots) b += pot(p.id, PX(p.at[0]), PY(p.at[1]) + 8) + tx(PX(p.at[0]), PY(p.at[1]) + 34, p.name, 10);
  if (st.trace.length) {
    b += pipe(st.trace, "#29b6f6", 6, PIPE_MAP.bridges[0].at);
    const [cx, cy] = st.trace[st.trace.length - 1];
    b += `<g transform="translate(${PX(cx)} ${PY(cy)})"><path d="M0 -12 C6 -4 9 0 9 4 A9 9 0 0 1 -9 4 C-9 0 -6 -4 0 -12Z" fill="#0288d1" stroke="#fff" stroke-width="2"/></g>`;
  }
  if (opts.route) {
    const r = opts.route;
    const d = r.map((p, i) => `${i ? "L" : "M"}${PX(p[0])} ${PY(p[1])}`).join(" ");
    b += `<path d="${d}" stroke="#29b6f6" stroke-width="6" fill="none" stroke-linecap="round" stroke-linejoin="round" class="cc-draw" pathLength="1"/>`;
    b += `<g class="cc-drop" style="offset-path:path('${d}')"><path d="M0 -12 C6 -4 9 0 9 4 A9 9 0 0 1 -9 4 C-9 0 -6 -4 0 -12Z" fill="#0288d1" stroke="#fff" stroke-width="2"/></g>`;
  }
  return svg("0 0 400 300", b, opts.label);
}

/** A tiny working example of a bridge and the two valve positions. */
export function pipeExampleSvg() {
  const T = (x: number, y: number, t: string, fill = INK, w = 400) => `<text x="${x}" y="${y}" font-size="13" font-weight="${w}" fill="${fill}" font-family="Fredoka Variable, system-ui, sans-serif">${esc(t)}</text>`;
  const pipe = (d: string, water: string) => `<path d="${d}" stroke="${INK}" stroke-width="11" fill="none"/><path d="${d}" stroke="${water}" stroke-width="6" fill="none"/>`;
  let b = `<rect width="320" height="210" fill="#f1f8e9" rx="10"/>`;
  b += pipe("M50 14 V76", "#b0bec5") + pipe("M14 45 H34 A16 16 0 0 1 66 45 H90", "#29b6f6");
  b += T(104, 36, "BRIDGE", INK, 700) + T(104, 53, "One pipe hops over the other.") + T(104, 69, "Water stays in its own pipe.");
  b += pipe("M14 120 H90", "#29b6f6") + `<circle cx="52" cy="120" r="11" fill="#43a047" stroke="${INK}" stroke-width="2"/><path d="M39 120 H65" stroke="${INK}" stroke-width="4"/>`;
  b += T(104, 114, "OPEN valve (green)", "#1b5e20", 700) + T(104, 131, "Water flows through.");
  b += pipe("M14 180 H90", "#b0bec5") + `<path d="M14 180 H41" stroke="#29b6f6" stroke-width="6"/><circle cx="52" cy="180" r="11" fill="#e53935" stroke="${INK}" stroke-width="2"/><path d="M52 167 V193" stroke="${INK}" stroke-width="4"/><path d="M47.5 175.5 L56.5 184.5 M56.5 175.5 L47.5 184.5" stroke="#fff" stroke-width="2.4"/>`;
  b += T(104, 174, "CLOSED valve (red ✕)", "#b71c1c", 700) + T(104, 191, "Water stops here.");
  return svg("0 0 320 210", b, "Example: at a bridge one pipe hops over another and the water stays in its own pipe. An open valve, green with its handle along the pipe, lets water through. A closed valve, red with a cross and its handle across the pipe, stops it.");
}

// ───────────────────────── 8. museum ─────────────────────────

function crate(x: number, y: number, s: number, a: Attrs, showSeal = true) {
  const stripes = a.crate === "striped" ? [0, 1, 2, 3].map((i) => `<rect x="${-30 + i * 16}" y="-24" width="8" height="48" fill="#ffb300"/>`).join("") : "";
  const seal = !showSeal ? "" : a.seal === "triangle" ? `<path d="M18 -10 L30 10 H6Z" fill="#c62828" stroke="#fff" stroke-width="2"/>` : `<circle cx="18" cy="2" r="10" fill="#c62828" stroke="#fff" stroke-width="2"/>`;
  return `<g transform="translate(${x} ${y}) scale(${s})"><rect x="-34" y="-26" width="68" height="52" rx="3" fill="#a1887f" stroke="${INK}" stroke-width="2.4"/>${stripes}<rect x="-34" y="-26" width="68" height="52" rx="3" fill="none" stroke="${INK}" stroke-width="2.4"/>${seal}</g>`;
}

function museumScene(c: CaseDef): { body: string; spots: Hotspot[] } {
  let b = `<rect width="400" height="300" fill="#eceff1"/><rect y="200" width="400" height="100" fill="#b0bec5"/><rect x="0" y="0" width="400" height="40" fill="#455a64"/>${tx(200, 27, "CITY MUSEUM · LOADING DOCK", 14, "#fff")}`;
  b += `<g transform="translate(340 100)"><rect x="-40" y="-44" width="80" height="96" rx="6" fill="#8d6e63"/><rect x="-32" y="-30" width="64" height="76" fill="#fff"/><rect x="-12" y="-50" width="24" height="12" rx="3" fill="#cfd8dc" stroke="${INK}"/>${tx(0, -12, "RECORDS", 9)}<rect x="-24" y="-2" width="48" height="30" fill="#cfd8dc"/>${tx(0, 40, "tap to flip", 7.5, "#607d8b")}</g>`;
  const spots: Hotspot[] = [{ id: "photo", kind: "clue", x: 292, y: 48, w: 96, h: 108 }];
  c.candidates.forEach((cand, i) => {
    const x = 50 + i * 76;
    b += `<g>${crate(x, 196, 0.9, cand.attrs)}<rect x="${x - 34}" y="220" width="68" height="10" rx="3" fill="#607d8b"/><circle cx="${x - 22}" cy="238" r="8" fill="${INK}"/><circle cx="${x + 22}" cy="238" r="8" fill="${INK}"/><rect x="${x - 30}" y="250" width="60" height="30" rx="4" fill="#fff" stroke="${INK}" stroke-width="1.6"/>${tx(x, 263, cand.label.toUpperCase(), 9)}${tx(x, 276, String(cand.attrs.time), 11, "#0d47a1")}</g>`;
    spots.push({ id: cand.id, kind: "cand", x: x - 36, y: 166, w: 72, h: 118 });
  });
  return { body: b, spots };
}

function museumRecord(which: "photo" | "ticket", target: Attrs, stamped = false) {
  if (which === "photo") {
    const g = id("gr");
    return svg("0 0 240 200", `<defs><filter id="${g}"><feColorMatrix type="saturate" values="0"/></filter></defs><rect width="240" height="200" fill="#fafafa"/><rect x="14" y="14" width="212" height="150" fill="#cfd8dc"/>
      <g filter="url(#${g})"><rect x="14" y="120" width="212" height="44" fill="#90a4ae"/>${crate(120, 106, 1.6, target, false)}<ellipse cx="120" cy="64" rx="18" ry="11" fill="#9e9e9e" stroke="${INK}"/></g>${tx(120, 186, "LOADING PHOTO · moon rock packed", 11)}${stamped ? stampMark(120, 104, "STRIPES ✓") : ""}`);
  }
  const seal = target.seal === "triangle" ? `<path d="M70 70 L92 108 H48Z" fill="#c62828"/>` : `<circle cx="70" cy="92" r="20" fill="#c62828"/>`;
  return svg("0 0 240 200", `<rect width="240" height="200" fill="#fff8e1"/><rect x="10" y="10" width="220" height="180" rx="6" fill="#fff" stroke="#f9a825" stroke-width="3"/>${tx(120, 36, "RECEIVING TICKET", 15, "#e65100")}${tx(120, 54, "Item: Moon rock", 11)}${seal}${tx(70, 130, "SEAL", 10)}${tx(162, 86, "Arrived", 12)}${tx(162, 106, "before", 14, "#0d47a1")}${tx(162, 126, "12:00 noon", 14, "#0d47a1")}${stamped ? stampMark(70, 92, "SEAL ✓") + stampMark(162, 106, "TIME ✓") : ""}`);
}

const stampMark = (x: number, y: number, s: string) =>
  `<g class="cc-stamp" transform="translate(${x} ${y}) rotate(-12)"><rect x="-38" y="-13" width="76" height="26" rx="5" fill="none" stroke="#2e7d32" stroke-width="3"/>${tx(0, 5, s, 12, "#2e7d32")}</g>`;

function cartZoom(a: Attrs, label: string, stamped = false) {
  return svg("0 0 220 210", `<rect width="220" height="210" fill="#eceff1"/>${crate(110, 76, 2, a)}<rect x="36" y="140" width="148" height="56" rx="6" fill="#fff" stroke="${INK}" stroke-width="2"/>${tx(110, 162, label.toUpperCase(), 13)}<circle cx="64" cy="180" r="9" fill="none" stroke="${INK}" stroke-width="2"/><path d="M64 180 V174 M64 180 H69" stroke="${INK}" stroke-width="2"/>${tx(120, 186, `Arrived ${a.time}`, 14, "#0d47a1")}${stamped ? stampMark(110, 76, "MATCH ✓") : ""}`);
}

// ───────────────────────── 9. robot ─────────────────────────

const RX = (col: number) => 92 + col * 54;
const RY = (row: number) => 44 + row * 54;
const ROT: Record<Dir, number> = { up: 0, right: 90, down: 180, left: 270 };

function robotArt(s: RobotState, ghost = false, extra = "") {
  return `<g class="cc-robot${ghost ? " cc-ghost" : ""}" transform="translate(${RX(s.col)} ${RY(s.row)})" ${extra}><g transform="rotate(${ROT[s.dir]})"><rect x="-17" y="-15" width="34" height="32" rx="8" fill="${ghost ? "#b39ddb" : "#90a4ae"}" stroke="${INK}" stroke-width="2.4"/><circle cx="-7" cy="-4" r="4" fill="#fff"/><circle cx="7" cy="-4" r="4" fill="#fff"/><path d="M0 -30 L9 -18 H-9 Z" fill="#ff7043" stroke="${INK}" stroke-width="2"/></g></g>`;
}

export function robotBoardSvg(c: CaseDef, st: SceneState, opts: { robot?: RobotState; trail?: RobotState[]; label?: string; hideMarkers?: boolean } = {}) {
  let b = `<rect width="400" height="300" fill="#e1f5fe"/>`;
  for (let col = 0; col < 4; col++) b += tx(RX(col), 12, "ABCD"[col], 13, "#01579b");
  for (let row = 0; row < 4; row++) b += tx(58, RY(row) + 5, String(row + 1), 13, "#01579b");
  for (let col = 0; col < 4; col++)
    for (let row = 0; row < 4; row++)
      b += `<rect x="${RX(col) - 25}" y="${RY(row) - 25}" width="50" height="50" rx="6" fill="${(col + row) % 2 ? "#ffffff" : "#e3f2fd"}" stroke="#90caf9" stroke-width="2"/>`;
  if (!opts.hideMarkers)
    for (const cand of c.candidates) {
      const t = String(cand.attrs.tile);
      const col = "ABCD".indexOf(t[0]), row = Number(t[1]) - 1;
      const on = st.chosen === cand.id;
      b += `<g><path d="M${RX(col) + 8} ${RY(row) + 22} V${RY(row) - 4}" stroke="${INK}" stroke-width="2"/><path d="M${RX(col) + 8} ${RY(row) - 4} L${RX(col) + 24} ${RY(row) + 2} L${RX(col) + 8} ${RY(row) + 8}Z" fill="${on ? "#ff7043" : "#ffca28"}" stroke="${INK}" stroke-width="1.4"/>${tx(RX(col) - 10, RY(row) + 20, t, 10, "#e65100")}</g>`;
    }
  if (opts.trail) {
    const d = opts.trail.map((s, i) => `${i ? "L" : "M"}${RX(s.col)} ${RY(s.row)}`).join(" ");
    b += `<path d="${d}" stroke="#7e57c2" stroke-width="4" stroke-dasharray="6 5" fill="none"/>`;
  }
  // Program cards.
  ROBOT.program.forEach((m, i) => {
    const x = 34 + i * 92, y = 270;
    const icon = m.kind === "forward" ? `<path d="M${x - 16} ${y + 2} V${y - 10} M${x - 22} ${y - 4} L${x - 16} ${y - 12} L${x - 10} ${y - 4}" stroke="${INK}" stroke-width="3" fill="none"/>${tx(x - 2, y + 4, `×${m.n}`, 13)}` : `<path d="M${x - 14} ${y + 4} A9 9 0 1 ${m.to === "right" ? 1 : 0} ${x - 14 + (m.to === "right" ? 10 : -10)} ${y - 6}" stroke="${INK}" stroke-width="3" fill="none"/>${tx(x + 10, y + 4, m.to === "right" ? "right" : "left", 10)}`;
    b += `<rect x="${x - 34}" y="${y - 20}" width="80" height="34" rx="7" fill="#fff" stroke="#7e57c2" stroke-width="2.4"/>${tx(x - 28, y - 8, String(i + 1), 9, "#7e57c2")}${icon}`;
  });
  b += robotArt(opts.robot ?? ROBOT.start);
  if (st.practice) b += robotArt(st.practice, true);
  return svg("0 0 400 300", b, opts.label);
}

// ───────────────────────── 10. lanterns ─────────────────────────

const cutoutArt = (kind: string, x: number, y: number, s: number, fill = "#3e2723") =>
  kind === "crescent"
    ? `<path transform="translate(${x} ${y}) scale(${s})" d="M4 -11.3 A12 12 0 1 0 4 11.3 A13 13 0 0 1 4 -11.3Z" fill="${fill}"/>`
    : `<path transform="translate(${x} ${y}) scale(${s})" d="M0 -12 L3.5 -4 L12 -3.5 L5.5 2 L7.5 11 L0 6.5 L-7.5 11 L-5.5 2 L-12 -3.5 L-3.5 -4Z" fill="${fill}"/>`;

function gateTag(gate: string, x: number, y: number, s: number) {
  const east = gate === "east";
  return `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 -14 V-6" stroke="${INK}" stroke-width="1.5"/><rect x="-26" y="-6" width="52" height="26" rx="5" fill="${east ? "#ffe0b2" : "#e1bee7"}" stroke="${INK}" stroke-width="2"/>${tx(0, 6, east ? "EAST →" : "← WEST", 10, east ? "#bf360c" : "#4a148c")}${tx(0, 16.5, "GATE", 7, INK)}</g>`;
}

function crateLantern(x: number, y: number, s: number, a: Attrs, label: string) {
  return `<g transform="translate(${x} ${y}) scale(${s})"><rect x="-34" y="-30" width="68" height="60" rx="4" fill="#bcaaa4" stroke="${INK}" stroke-width="2.4"/><path d="M-34 -10 H34 M-34 10 H34" stroke="#8d6e63" stroke-width="2"/><rect x="-16" y="-16" width="32" height="32" rx="4" fill="#5d4037"/>${cutoutArt(String(a.cutout), 0, 0, 1, "#ffe082")}${label ? `<rect x="-24" y="-28" width="48" height="15" rx="3" fill="#fff8e1" stroke="${INK}" stroke-width="1.2"/>${tx(0, -17, label, 10)}` : ""}${gateTag(String(a.gate), 0, 42, 0.95)}</g>`;
}

function lanternArt(a: Attrs, x: number, y: number, s: number, lit = false) {
  const tassels = Number(a.tassels) === 2 ? [-8, 8] : [0];
  return `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 -40 V-30" stroke="${INK}" stroke-width="2"/><rect x="-22" y="-30" width="44" height="8" rx="3" fill="#6d4c41"/><path d="M-24 -22 Q-30 0 -24 22 H24 Q30 0 24 -22Z" fill="${lit ? "#ffca28" : "#ef5350"}" stroke="${INK}" stroke-width="2.4"/>${cutoutArt(String(a.cutout), 0, 0, 1.1, lit ? "#fff8e1" : "#3e2723")}<rect x="-22" y="22" width="44" height="7" rx="3" fill="#6d4c41"/>${tassels.map((t) => `<path d="M${t} 29 V46" stroke="#c62828" stroke-width="4" stroke-linecap="round"/><circle cx="${t}" cy="30" r="3" fill="#ffca28"/>`).join("")}</g>`;
}

function lanternScene(c: CaseDef): { body: string; spots: Hotspot[] } {
  let b = sky("#3949ab", "#9fa8da") + `<circle cx="340" cy="40" r="16" fill="#fff9c4"/><rect y="200" width="400" height="100" fill="#558b2f"/>`;
  b += `<g transform="translate(200 120)"><rect x="-70" y="-40" width="140" height="70" fill="#4e342e"/><rect x="-80" y="30" width="160" height="12" fill="#3e2723"/>${cutoutArt("crescent", 0, -12, 1.4, "#fff59d")}${tx(0, 20, "MOON STAGE", 12, "#fff")}</g>`;
  b += `<g transform="translate(50 118)"><rect x="-34" y="-30" width="68" height="52" fill="#fff" stroke="#8d6e63" stroke-width="3"/><path d="M-30 30 L-38 70 M30 30 L38 70" stroke="#8d6e63" stroke-width="4"/>${lanternArt({ ...c.target, tassels: 0 }, 0, -2, 0.55)}${tx(0, 18, "sketch", 8)}</g>`;
  b += `<g transform="translate(350 118)"><rect x="-36" y="-28" width="72" height="56" fill="#795548"/><rect x="-28" y="-20" width="56" height="40" fill="#eeeeee"/>${tx(0, 8, "PHOTO", 9)}</g>`;
  b += `<g transform="translate(200 186)"><rect x="-50" y="-18" width="100" height="30" rx="4" fill="#263238"/>${tx(0, 2, "DISPATCH", 10, "#ffeb3b")}</g>`;
  const spots: Hotspot[] = [
    { id: "sketch", kind: "clue", x: 8, y: 80, w: 84, h: 110 },
    { id: "packing", kind: "clue", x: 308, y: 82, w: 84, h: 76 },
    { id: "board", kind: "clue", x: 148, y: 164, w: 104, h: 40 },
  ];
  c.candidates.forEach((cand, i) => {
    const x = 56 + i * 96;
    b += crateLantern(x, 238, 0.95, cand.attrs, cand.label);
    spots.push({ id: cand.id, kind: "cand", x: x - 40, y: 204, w: 80, h: 94 });
  });
  return { body: b, spots };
}

function lanternClueZoom(which: string, target: Attrs) {
  if (which === "sketch")
    return svg("0 0 220 200", `<rect width="220" height="200" fill="#fffde7"/><rect x="10" y="10" width="200" height="180" fill="#fff" stroke="#bdbdbd"/>${tx(110, 32, "MOON STAGE · lantern sketch", 12, "#5d4037")}<g opacity=".85">${lanternArt({ ...target, tassels: 0 }, 110, 110, 1.9)}</g>`);
  if (which === "packing") {
    const g = id("gr");
    return svg("0 0 220 200", `<defs><filter id="${g}"><feColorMatrix type="saturate" values="0"/></filter></defs><rect width="220" height="200" fill="#795548"/><rect x="14" y="14" width="192" height="150" fill="#eeeeee"/><g filter="url(#${g})"><rect x="40" y="70" width="140" height="80" fill="#a1887f"/><g transform="translate(0 30)"><rect x="70" y="30" width="80" height="50" fill="#a1887f"/></g></g><g transform="translate(110 60)"><rect x="-40" y="-30" width="80" height="60" fill="#bdbdbd"/>${Number(target.tassels) === 2 ? [-14, 14].map((t) => `<path d="M${t} -24 V20" stroke="#424242" stroke-width="7" stroke-linecap="round"/><circle cx="${t}" cy="-24" r="5" fill="#757575"/>`).join("") : `<path d="M0 -24 V20" stroke="#424242" stroke-width="7"/>`}</g>${tx(110, 186, "PACKING PHOTO · Moon Stage lantern", 10.5, "#fff")}`);
  }
  return svg("0 0 240 180", `<rect width="240" height="180" fill="#263238" rx="8"/>${tx(120, 30, "DISPATCH BOARD", 15, "#ffeb3b")}<path d="M20 42 H220" stroke="#546e7a" stroke-width="2"/>${cutoutArt("crescent", 36, 74, 0.9, "#fff59d")}<text x="54" y="80" font-size="14" fill="#fff" font-family="Fredoka Variable, system-ui, sans-serif" font-weight="600">Moon Stage</text>${gateTag("east", 186, 76, 1.2)}${tx(36, 132, "☀", 16, "#ffca28")}<text x="54" y="136" font-size="14" fill="#fff" font-family="Fredoka Variable, system-ui, sans-serif" font-weight="600">Sun Stage</text>${gateTag("west", 186, 132, 1.2)}`);
}

function crateZoom(a: Attrs, label: string, view: string) {
  if (view === "inside")
    return svg("0 0 220 200", `<rect width="220" height="200" fill="#efebe9"/>${tx(110, 22, `${label} · lid open`, 12)}<rect x="30" y="40" width="160" height="140" rx="6" fill="#8d6e63" stroke="${INK}" stroke-width="3"/><rect x="40" y="50" width="140" height="120" fill="#4e342e"/>${lanternArt(a, 110, 100, 1.6)}`);
  return svg("0 0 220 250", `<rect width="220" height="250" fill="#efebe9"/>${tx(110, 20, label, 13)}${crateLantern(110, 96, 2.1, a, "")}`);
}

// ───────────────────────── public: scenes, zooms, reveals, stamps ─────────────────────────

export function sceneSvg(c: CaseDef, st: SceneState): { svg: string; spots: Hotspot[] } {
  let r: { body: string; spots: Hotspot[] };
  switch (c.kind) {
    case "kite": r = kiteScene(c); break;
    case "shoe": r = shoeScene(c, st); break;
    case "play": r = playScene(c); break;
    case "bags": r = bagsScene(c, st); break;
    case "books": r = booksScene(c, st); break;
    case "puppet": r = puppetScene(c, st); break;
    case "museum": r = museumScene(c); break;
    case "lantern": r = lanternScene(c); break;
    case "pipes": {
      const spots: Hotspot[] = PIPE_MAP.pots.map((p) => ({ id: p.id, kind: "cand", x: PX(p.at[0]) - 26, y: PY(p.at[1]) - 40, w: 52, h: 76 }));
      spots.push({ id: "trace", kind: "clue", x: PX(0) - 26, y: PY(0) - 34, w: 52, h: 62 });
      return { svg: pipeMapSvg(st), spots };
    }
    case "robot": {
      const spots: Hotspot[] = c.candidates.map((cand) => {
        const t = String(cand.attrs.tile);
        return { id: cand.id, kind: "cand", x: RX("ABCD".indexOf(t[0])) - 26, y: RY(Number(t[1]) - 1) - 26, w: 52, h: 52 };
      });
      spots.push({ id: "program", kind: "clue", x: 0, y: 246, w: 400, h: 44 });
      return { svg: robotBoardSvg(c, st), spots };
    }
  }
  return { svg: svg("0 0 400 300", r.body), spots: r.spots };
}

export function clueZoomSvg(c: CaseDef, clueId: string, st: SceneState): string {
  switch (c.kind) {
    case "kite": return svg("0 0 200 230", `<rect width="200" height="230" fill="#cfd8dc"/><g transform="translate(0 30)">${photoCard(c.target, 1)}</g>`);
    case "shoe": return svg("0 0 200 200", `<rect width="200" height="200" fill="#90a4ae"/><rect x="20" y="10" width="160" height="180" fill="#b0bec5"/>${sole(c.target, "#bbdefb", "#1565c0", 100, 100, 1.25, "#1565c0")}`);
    case "play": return scriptZoom();
    case "bags": return svg("0 0 200 140", `<rect width="200" height="140" fill="#fff3e0"/><g transform="translate(100 70)">${ticketArt(c.target, 1)}</g>`);
    case "books": return clueId === "guide" ? guideZoom() : gapZoom();
    case "puppet":
      return clueId === "lamp"
        ? svg("0 0 200 160", `<rect width="200" height="160" fill="#311b92"/><g transform="translate(100 110)"><rect x="-6" y="-30" width="12" height="70" fill="#455a64"/><path d="M-30 -60 L30 -60 L18 -30 H-18Z" fill="${st.lamp ? "#ffeb3b" : "#90a4ae"}" stroke="${INK}" stroke-width="3"/></g>${tx(100, 28, st.lamp ? "The lamp is on" : "The lamp is off", 14, "#fff")}`)
        : svg("0 0 240 160", `<rect width="240" height="160" fill="#d7ccc8"/><g transform="translate(120 84) scale(1.6)">${puppetShape(c.target, "#1a1a2e", "#1a1a2e")}</g>`);
    case "pipes": return clueId === "rules" ? pipeExampleSvg() : pipeMapSvg(st);
    case "museum": return museumRecord(clueId === "ticket" ? "ticket" : "photo", c.target);
    case "robot": return robotBoardSvg(c, st);
    case "lantern": return lanternClueZoom(clueId, c.target);
  }
}

export function candZoomSvg(c: CaseDef, candId: string, view: string, st: SceneState): string {
  const i = c.candidates.findIndex((x) => x.id === candId);
  const cand = c.candidates[i];
  const a = cand.attrs;
  switch (c.kind) {
    case "kite": return kiteZoom(candId, a);
    case "shoe":
      return view === "sole"
        ? svg("0 0 200 200", `<rect width="200" height="200" fill="#fff3e0"/><g class="cc-flip">${sole(a, SHOE_COLOR[candId], "#fff", 100, 100, 1.25)}</g>`)
        : svg("0 0 200 200", `<rect width="200" height="200" fill="#fff3e0"/>${sneaker(100, 110, 1.8, SHOE_COLOR[candId])}`);
    case "play": return kidZoom(candId, a);
    case "bags": return bagZoom(i + 1, a, view);
    case "books": return bookZoom(a);
    case "puppet": return puppetZoom(i, a, st.lamp, c.target);
    case "pipes": {
      const p = PIPE_MAP.pots.find((x) => x.id === candId)!;
      return svg("0 0 200 160", `<rect width="200" height="160" fill="#e8f5e9"/>${pot(candId, 100, 112).replace(`translate(100 112)`, `translate(100 112) scale(2)`)}${tx(100, 154, p.name, 14)}`);
    }
    case "museum": return cartZoom(a, cand.label);
    case "robot": {
      const t = String(a.tile);
      return svg("0 0 200 160", `<rect width="200" height="160" fill="#e1f5fe"/><rect x="50" y="20" width="100" height="100" rx="10" fill="#fff" stroke="#90caf9" stroke-width="3"/><path d="M110 104 V50 L140 62 L110 74" stroke="${INK}" stroke-width="3" fill="#ffca28"/>${tx(100, 146, `Tile ${t}: column ${t[0]}, row ${t[1]}`, 13)}`);
    }
    case "lantern": return crateZoom(a, cand.label, view);
  }
}

/** The visual payoff after a correct answer. Classes animate it (and stand still with reduced motion). */
export function revealSvg(c: CaseDef, candId: string, st: SceneState): string {
  const cand = c.candidates.find((x) => x.id === candId)!;
  const a = cand.attrs;
  switch (c.kind) {
    case "kite": {
      const look = KITE_LOOK[candId];
      return svg("0 0 200 230", `<rect width="200" height="230" fill="#e3f4fb"/>${kiteBody(100, 22, 1.1, look)}${kiteTail(100, 60, 120, 14, a, look.fill, 2.4)}<g class="cc-align" opacity=".72"><rect x="40" y="80" width="120" height="110" fill="#eceff1"/><g>${kiteTail(100, 60, 120, 14, c.target, "#616161", 2.4)}</g><path d="M30 74 L50 66 L66 76 L84 64 L104 74 L122 62 L140 72 L158 64 L170 74" stroke="#90a4ae" stroke-width="2" fill="none"/></g>`, "The torn photo slides over the blue kite. Its two bows and split tail line up exactly.");
    }
    case "shoe":
      return svg("0 0 200 200", `<rect width="200" height="200" fill="#90a4ae"/>${sole(c.target, "#bbdefb", "#1565c0", 100, 100, 1.25)}<g class="cc-stamp-down" opacity=".75">${sole(a, SHOE_COLOR[candId], "#fff", 100, 100, 1.25)}</g>`, "The green sneaker's sole stamps onto the print: three bars and a star at the heel line up.");
    case "play":
      return svg("0 0 400 220", `<rect width="400" height="220" fill="#4a148c"/><rect y="170" width="400" height="50" fill="#8d6e63"/>${kid(110, 150, 1.3, "jo", false)}<g class="cc-walk"><g transform="translate(220 148)"><rect x="-13" y="-12" width="26" height="40" rx="9" fill="#263238"/><circle cx="0" cy="-27" r="14" fill="#d7a77a" stroke="${INK}" stroke-width="1.6"/><path d="M-14 -30 A14 14 0 0 1 14 -30" stroke="${INK}" stroke-width="3" fill="none"/><circle cx="15" cy="-24" r="4" fill="${INK}"/><rect x="10" y="-4" width="16" height="20" rx="2" fill="#fff" stroke="${INK}"/></g></g><g class="cc-arrive"><g transform="translate(330 148)"><rect x="-13" y="-12" width="26" height="40" rx="9" fill="#fff" stroke="${INK}" stroke-width="1.6"/><circle cx="0" cy="-27" r="14" fill="#a1665e" stroke="${INK}" stroke-width="1.6"/><rect x="-10" y="-2" width="20" height="14" rx="3" fill="#e3f2fd" stroke="${INK}"/>${tx(0, 9, "NURSE", 6)}</g></g>${tx(110, 30, "Jo: \u201cI want help.\u201d", 14, "#fff")}${tx(275, 60, "Stage manager fetches the nurse", 12, "#fff59d")}`, "The stage manager hurries off and comes back with the school nurse for Jo.");
    case "bags":
      return svg("0 0 400 170", `<rect width="400" height="170" fill="#fff3e0"/><g transform="translate(90 85)">${ticketArt(c.target, 0.8)}</g><g class="cc-pop">${patchArt(String(a.patch), 230, 85, 1.8)}${tx(230, 132, "leaf ✓", 13, "#2e7d32")}${pullArt(String(a.pull), 320, 72, 1.8)}${tx(320, 132, "square ✓", 13, "#2e7d32")}</g>${tx(275, 24, cand.label, 14)}`, "The ticket and Bag 4 side by side: leaf patch and square zipper pull both match.");
    case "books":
      return svg("0 0 400 300", booksScene(c, st, candId).body, "Wave 15 slides into the gap: wave 13, 14, 15, 16, 17.");
    case "puppet": {
      const i = c.candidates.findIndex((x) => x.id === candId);
      return svg("0 0 240 160", `<rect width="240" height="160" fill="#fff8e1"/><g transform="translate(120 84) scale(1.6)">${puppetShape(c.target, "#1a1a2e", "#1a1a2e")}</g><g class="cc-align-x" opacity=".6"><g transform="translate(120 84) scale(1.6)">${puppetShape(a, PUPPET_FILL[i], INK)}</g></g>`, "Puppet 1 slides over the frozen shadow and covers it exactly.");
    }
    case "pipes": {
      const pot = PIPE_MAP.pots.find((p) => p.id === candId)!;
      return pipeMapSvg({ trace: [] }, { route: flowRoute(pot.at), label: "A water droplet runs from the star tank, over the bridge, through the open right valve and down to the fern." });
    }
    case "museum":
      return svg("0 0 360 210", `<rect width="360" height="210" fill="#eceff1"/>${inner(museumRecord("photo", c.target, true), 0, 0, 126, 105)}${inner(museumRecord("ticket", c.target, true), 0, 105, 126, 105)}${inner(cartZoom(a, cand.label, true), 136, 0, 220, 210)}`, "Stamps mark the striped crate, the triangle seal and the 11:40 arrival on both records and on Cart D's label.");
    case "robot":
      return robotBoardSvg(c, st, { trail: runProgram(), robot: runProgram()[ROBOT.program.length], label: `Pip follows the cards: B3, then B2, turns right, moves to D2, and turns left in place. Pip stops on ${tileName(runProgram()[ROBOT.program.length])}.` });
    case "lantern":
      return svg("0 0 400 260", `${sky("#1a237e", "#5c6bc0", 260)}<rect y="200" width="400" height="60" fill="#33691e"/><g class="cc-light">${[60, 140, 220, 300, 360].map((x, i) => cutoutArt("crescent", x, 60 + (i % 2) * 30, 1.2, "#fff59d")).join("")}<path d="M200 120 L110 220 H290 Z" fill="#fff59d" opacity=".25"/></g><rect x="120" y="150" width="160" height="50" fill="#4e342e"/>${tx(200, 182, "MOON STAGE", 14, "#fff")}<g class="cc-rise">${lanternArt(a, 200, 110, 1.2, true)}</g>`, "The lantern from Crate 4 rises and lights the Moon Stage with crescent shapes.");
  }
}

/** Same search as the answer check: the route the star water really takes. */
const flowRoute = (to: Pt): Pt[] => flowFrom(PIPE_MAP, "star").route(to);

/** Small illustrated stamps for the casebook. */
export function stampSvg(caseId: string, earned: boolean): string {
  const c = CASES.find((x) => x.id === caseId)!;
  const pics: Record<string, string> = {
    kite: `${kiteBody(50, 30, 0.6, KITE_LOOK.blue)}${kiteTail(50, 50, 30, 5, { bows: 2, tail: "split" }, KITE_LOOK.blue.fill, 1.2)}`,
    shoe: sole({ bars: 3, heel: "star" }, "#43a047", "#fff", 50, 50, 0.55),
    play: kid(50, 62, 1, "jo", false),
    bags: `<g transform="translate(50 52)"><rect x="-20" y="-22" width="40" height="46" rx="6" fill="#1976d2" stroke="${INK}" stroke-width="2"/>${patchArt("leaf", 0, 2, 0.9)}</g>`,
    books: spine(32, 18, 36, 64, "wave", 15),
    puppet: `<g transform="translate(52 52) scale(.65)">${puppetShape({ facing: "right", tail: "forked", wing: "raised" }, "#ef5350", INK)}</g>`,
    pipes: pot("fern", 50, 72).replace("translate(50 72)", "translate(50 72) scale(1.2)"),
    museum: crate(50, 50, 0.8, { crate: "striped", seal: "triangle" }),
    robot: `<g transform="translate(50 52) scale(1.2)"><rect x="-17" y="-15" width="34" height="32" rx="8" fill="#90a4ae" stroke="${INK}" stroke-width="2.4"/><circle cx="-7" cy="-4" r="4" fill="#fff"/><circle cx="7" cy="-4" r="4" fill="#fff"/><path d="M0 -30 L9 -18 H-9 Z" fill="#ff7043" stroke="${INK}" stroke-width="2"/></g>`,
    lantern: lanternArt({ cutout: "crescent", tassels: 2 }, 50, 48, 0.9, true),
  };
  const body = `<rect x="3" y="3" width="94" height="94" rx="6" fill="${earned ? "#fffde7" : "#eceff1"}" stroke="${earned ? "#f9a825" : "#b0bec5"}" stroke-width="3" stroke-dasharray="${earned ? "" : "6 4"}"/><g opacity="${earned ? 1 : 0.28}">${pics[c.id]}</g>`;
  return svg("0 0 100 100", body);
}
