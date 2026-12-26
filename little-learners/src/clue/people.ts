/**
 * Clue Club characters, drawn as SVG from plain descriptions. Every visible detail a riddle can depend on is a named
 * "feature", so the drawing, the reveal spotlight and the answer check all come from the same description.
 */

export type Pt = [number, number];
export type Age = "adult" | "teen" | "kid" | "elder";
export type Pose = "down" | "hips" | "crossed" | "hold" | "mouth" | "wave" | "behind" | "carry" | "crutches";
export type Hair = "short" | "buzz" | "spiky" | "bob" | "long" | "ponytail" | "curly" | "bun" | "grey";
export type Face = "smile" | "grin" | "gap" | "o" | "neutral" | "worried" | "smirk";
export type Top = "sweater" | "tee" | "hoodie" | "jacket" | "apron" | "dress" | "coat" | "pajamas" | "vest";
export type Hat = "cap" | "beanie" | "party" | "chef" | "helmet" | "detective";
export type Item =
  | "book" | "bookUpside" | "mug" | "milkGlass" | "waterGlass" | "soccerBall" | "basketball" | "racket" | "bat"
  | "lettuce" | "toyMouse" | "wateringCan" | "umbrellaDry" | "helmet" | "fork" | "apple" | "tablet" | "notebook"
  | "remote" | "broom" | "map" | "camera" | "giftBag" | "flashlight" | "clipboard" | "cane" | "newspaper";
/** Details on a person that riddles use (and red herrings that look similar). */
export type Mark =
  | "crumbs" | "chocolate" | "milkMustache" | "wetHair" | "puddle" | "wetShoes" | "mudShoes" | "paintBlue"
  | "paintRed" | "paintGreen" | "pollen" | "grassKnees" | "flourHands" | "flourApron" | "glitterPink" | "goldDust"
  | "mittenGreenLeft" | "mittensGreen" | "mittensBlue" | "scarfGreen" | "scarfRed" | "hamsterHood" | "cast"
  | "ribbonShoe" | "bowGreen" | "starTag" | "shinGuards" | "bandageKnee" | "greenInk" | "headphones" | "glovesWhite"
  | "sunglasses" | "leafHair" | "sandFeet" | "flippers" | "sandals";

export interface Look {
  age: Age;
  skin: string;
  hair: Hair;
  hairColor: string;
  top: Top;
  topColor: string;
  stripe?: string;
  logo?: "star" | "heart" | "moon";
  bottom: string;
  bottomKind?: "pants" | "shorts" | "skirt";
  shoes: string;
  face?: Face;
  eyes?: -1 | 0 | 1;
  pose?: Pose;
  hold?: Item;
  marks?: Mark[];
  glasses?: boolean;
  beard?: boolean;
  hat?: Hat;
  hatColor?: string;
}

export interface Drawn {
  svg: string;
  /** Named points in scene coordinates (head, mouth, hands, feet…) for spotlights and badges. */
  anchors: Record<string, Pt>;
  /** Tap area in scene coordinates. */
  box: { x: number; y: number; w: number; h: number };
}

export const INK = "#2b2d42";
const SW = 2.6;

export const SKIN = { light: "#f6d3b3", fair: "#f1c19b", tan: "#d9a173", brown: "#a86b45", deep: "#6e4429" };
export const HAIR = { black: "#2a2420", brown: "#6b4226", auburn: "#9c4a22", blond: "#e8c15a", red: "#c4562a", grey: "#c9c9cf", white: "#eeeeee" };

const SCALE: Record<Age, [number, number]> = { adult: [1, 1], teen: [0.9, 0.97], kid: [0.72, 0.92], elder: [0.95, 1] };

let uid = 0;

const shade = (hex: string, f: number) => {
  const n = parseInt(hex.slice(1), 16);
  const c = (v: number) => Math.max(0, Math.min(255, Math.round(v * f)));
  return `#${[(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => c(v).toString(16).padStart(2, "0")).join("")}`;
};

/** Which features a person shows: their marks, what they hold, their face, hat and height. */
export function features(l: Look): string[] {
  const f = [...(l.marks ?? [])] as string[];
  if (l.hold) f.push(`hold:${l.hold}`);
  if (l.face === "gap") f.push("gapTooth");
  if (l.hat) f.push(`hat:${l.hat}`);
  if (l.glasses) f.push("glasses");
  if (l.logo) f.push(`logo:${l.logo}`);
  f.push(l.age === "kid" ? "short" : "tall");
  return f;
}

interface Arm {
  pts: [Pt, Pt, Pt];
  front: boolean;
}

function arms(pose: Pose): { L: Arm; R: Arm } {
  const S = (x: number, y: number): Pt => [x, y];
  switch (pose) {
    case "hips":
      return { L: { pts: [S(-29, -180), S(-50, -146), S(-27, -118)], front: true }, R: { pts: [S(29, -180), S(50, -146), S(27, -118)], front: true } };
    case "crossed":
      return { L: { pts: [S(-29, -180), S(-36, -148), S(16, -142)], front: true }, R: { pts: [S(29, -180), S(36, -150), S(-15, -148)], front: true } };
    case "hold":
      return { L: { pts: [S(-29, -180), S(-37, -146), S(-11, -130)], front: true }, R: { pts: [S(29, -180), S(37, -146), S(11, -130)], front: true } };
    case "carry":
      return { L: { pts: [S(-29, -180), S(-38, -142), S(-36, -104)], front: true }, R: { pts: [S(29, -180), S(42, -150), S(30, -126)], front: true } };
    case "mouth":
      return { L: { pts: [S(-29, -180), S(-38, -142), S(-36, -104)], front: true }, R: { pts: [S(29, -180), S(42, -168), S(10, -205)], front: true } };
    case "wave":
      return { L: { pts: [S(-29, -180), S(-38, -142), S(-36, -104)], front: true }, R: { pts: [S(29, -180), S(50, -206), S(46, -240)], front: true } };
    case "behind":
      return { L: { pts: [S(-28, -180), S(-34, -150), S(-24, -122)], front: false }, R: { pts: [S(28, -180), S(34, -150), S(24, -122)], front: false } };
    case "crutches":
      return { L: { pts: [S(-29, -180), S(-44, -150), S(-46, -122)], front: true }, R: { pts: [S(29, -180), S(44, -150), S(46, -122)], front: true } };
    default:
      return { L: { pts: [S(-29, -180), S(-38, -142), S(-36, -104)], front: true }, R: { pts: [S(29, -180), S(38, -142), S(36, -104)], front: true } };
  }
}

const curve = (a: Pt, b: Pt, c: Pt) => `M${a[0]},${a[1]} Q${b[0]},${b[1]} ${c[0]},${c[1]}`;

function torsoPath(top: Top) {
  const bottom = top === "dress" ? -62 : top === "coat" ? -78 : -100;
  const flare = top === "dress" ? 44 : top === "coat" ? 34 : 31;
  return `M-30,-178 Q-31,-193 -16,-194 L16,-194 Q31,-193 30,-178 L${flare},${bottom} Q0,${bottom + 4} ${-flare},${bottom} Z`;
}

function itemSvg(item: Item, at: Pt): string {
  const [x, y] = at;
  const o = `stroke="${INK}" stroke-width="${SW}" stroke-linejoin="round"`;
  switch (item) {
    case "book":
    case "bookUpside": {
      const up = item === "book";
      const t = up ? "" : ` rotate(180 ${x} ${y})`;
      return `<g transform="translate(0 0)${t}"><rect x="${x - 17}" y="${y - 24}" width="34" height="44" rx="3" fill="#3f7fd9" ${o}/><rect x="${x - 12}" y="${y - 19}" width="24" height="14" rx="2" fill="#fff8e1"/><circle cx="${x - 5}" cy="${y - 12}" r="3.4" fill="#ffca28"/><path d="M${x - 9},${y - 6} L${x - 2},${y - 13} L${x + 9},${y - 6}Z" fill="#43a047"/><path d="M${x - 11},${y + 6} H${x + 11} M${x - 11},${y + 12} H${x + 5}" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/></g>`;
    }
    case "notebook":
      return `<rect x="${x - 16}" y="${y - 22}" width="32" height="40" rx="3" fill="#7e57c2" ${o}/><path d="M${x - 12},${y - 22} V${y + 18}" stroke="#fff" stroke-width="2" stroke-dasharray="3 3"/>`;
    case "mug":
      return `<path d="M${x + 10},${y - 6} q10,0 10,8 t-10,8" fill="none" ${o}/><rect x="${x - 11}" y="${y - 12}" width="22" height="26" rx="4" fill="#ef5350" ${o}/><path d="M${x - 5},${y - 20} q3,-5 0,-9 M${x + 3},${y - 20} q3,-5 0,-9" stroke="#b0bec5" stroke-width="2" fill="none"/>`;
    case "milkGlass":
    case "waterGlass": {
      const fill = item === "milkGlass" ? "#ffffff" : "#b3e5fc";
      return `<path d="M${x - 10},${y - 18} L${x - 8},${y + 14} H${x + 8} L${x + 10},${y - 18}Z" fill="#e3f2fd" ${o}/><path d="M${x - 9.4},${y - 8} L${x - 8},${y + 14} H${x + 8} L${x + 9.4},${y - 8}Z" fill="${fill}"/>`;
    }
    case "soccerBall":
      return `<circle cx="${x}" cy="${y}" r="15" fill="#fff" ${o}/><path d="M${x},${y - 6} l6,4 -2,7 h-8 l-2,-7z" fill="${INK}"/><path d="M${x - 14},${y - 2} l6,2 M${x + 14},${y - 2} l-6,2 M${x - 6},${y + 13} l2,-5 M${x + 6},${y + 13} l-2,-5" stroke="${INK}" stroke-width="2"/>`;
    case "basketball":
      return `<circle cx="${x}" cy="${y}" r="15" fill="#fb8c00" ${o}/><path d="M${x - 15},${y} H${x + 15} M${x},${y - 15} V${y + 15} M${x - 10},${y - 11} Q${x - 4},${y} ${x - 10},${y + 11} M${x + 10},${y - 11} Q${x + 4},${y} ${x + 10},${y + 11}" stroke="${INK}" stroke-width="1.8" fill="none"/>`;
    case "racket":
      return `<path d="M${x},${y} L${x + 4},${y + 34}" stroke="${INK}" stroke-width="5" stroke-linecap="round"/><ellipse cx="${x - 3}" cy="${y - 20}" rx="14" ry="19" fill="#fff8" ${o}/><path d="M${x - 12},${y - 26} H${x + 6} M${x - 14},${y - 18} H${x + 8} M${x - 12},${y - 10} H${x + 6} M${x - 3},${y - 38} V${y - 2} M${x - 9},${y - 36} V${y - 4} M${x + 3},${y - 36} V${y - 4}" stroke="#90a4ae" stroke-width="1.2"/><circle cx="${x + 12}" cy="${y + 26}" r="7" fill="#d4e157" ${o}/>`;
    case "bat":
      return `<path d="M${x - 2},${y + 6} L${x + 10},${y - 54}" stroke="${INK}" stroke-width="12" stroke-linecap="round"/><path d="M${x - 2},${y + 6} L${x + 10},${y - 54}" stroke="#c8a06a" stroke-width="7" stroke-linecap="round"/>`;
    case "lettuce":
      return `<circle cx="${x}" cy="${y - 4}" r="14" fill="#8bc34a" ${o}/><path d="M${x - 8},${y - 6} q8,-10 16,0 M${x - 6},${y + 2} q6,-6 12,0" stroke="#558b2f" stroke-width="2" fill="none"/>`;
    case "toyMouse":
      return `<ellipse cx="${x}" cy="${y}" rx="15" ry="10" fill="#bdbdbd" ${o}/><circle cx="${x - 9}" cy="${y - 9}" r="5" fill="#f8bbd0" ${o}/><circle cx="${x - 14}" cy="${y}" r="1.8" fill="${INK}"/><path d="M${x + 15},${y + 2} q10,2 8,10" stroke="${INK}" stroke-width="2" fill="none"/><path d="M${x - 4},${y + 10} V${y + 14}" stroke="#90a4ae" stroke-width="3"/>`;
    case "wateringCan":
      return `<rect x="${x - 14}" y="${y - 12}" width="28" height="24" rx="5" fill="#26a69a" ${o}/><path d="M${x + 14},${y - 4} L${x + 30},${y - 16}" stroke="${INK}" stroke-width="6" stroke-linecap="round"/><path d="M${x + 14},${y - 4} L${x + 30},${y - 16}" stroke="#26a69a" stroke-width="3" stroke-linecap="round"/><path d="M${x - 10},${y - 12} q10,-14 20,0" fill="none" ${o}/>`;
    case "umbrellaDry":
      return `<path d="M${x},${y - 6} L${x - 3},${y + 56}" stroke="${INK}" stroke-width="3"/><path d="M${x - 6},${y - 4} Q${x + 2},${y - 20} ${x + 10},${y - 6} L${x + 2},${y + 44} Z" fill="#7b1fa2" ${o}/><path d="M${x - 3},${y + 56} q-6,6 -10,0" stroke="${INK}" stroke-width="3" fill="none"/>`;
    case "helmet":
      return `<path d="M${x - 18},${y + 6} Q${x - 18},${y - 20} ${x},${y - 20} Q${x + 18},${y - 20} ${x + 18},${y + 6} Z" fill="#e53935" ${o}/><path d="M${x - 8},${y - 18} V${y + 4} M${x + 6},${y - 18} V${y + 4}" stroke="#ffcdd2" stroke-width="3"/>`;
    case "fork":
      return `<path d="M${x},${y + 4} V${y - 26} M${x - 5},${y - 26} V${y - 38} M${x},${y - 26} V${y - 38} M${x + 5},${y - 26} V${y - 38} M${x - 5},${y - 26} H${x + 5}" stroke="#78909c" stroke-width="2.6" stroke-linecap="round"/>`;
    case "apple":
      return `<circle cx="${x}" cy="${y}" r="11" fill="#e53935" ${o}/><path d="M${x},${y - 11} q2,-6 6,-7" stroke="#6d4c41" stroke-width="2.4" fill="none"/><path d="M${x + 2},${y - 13} q8,-4 10,2 q-6,3 -10,-2z" fill="#66bb6a"/>`;
    case "tablet":
      return `<rect x="${x - 18}" y="${y - 24}" width="36" height="46" rx="5" fill="#37474f" ${o}/><rect x="${x - 14}" y="${y - 20}" width="28" height="36" rx="2" fill="#80deea"/>`;
    case "remote":
      return `<rect x="${x - 6}" y="${y - 20}" width="12" height="34" rx="4" fill="#424242" ${o}/><circle cx="${x}" cy="${y - 12}" r="2.4" fill="#ef5350"/><path d="M${x - 2},${y - 4} h4 M${x - 2},${y + 2} h4" stroke="#bdbdbd" stroke-width="2"/>`;
    case "broom":
      return `<path d="M${x},${y - 40} L${x},${y + 50}" stroke="#8d6e63" stroke-width="5"/><path d="M${x - 14},${y + 50} L${x - 18},${y + 78} H${x + 18} L${x + 14},${y + 50}Z" fill="#ffca28" ${o}/>`;
    case "map":
      return `<path d="M${x - 20},${y - 16} L${x - 7},${y - 20} L${x + 7},${y - 16} L${x + 20},${y - 20} V${y + 16} L${x + 7},${y + 20} L${x - 7},${y + 16} L${x - 20},${y + 20}Z" fill="#fff3c4" ${o}/><path d="M${x - 14},${y + 6} q8,-14 16,-4 t10,-6" stroke="#e53935" stroke-width="2" fill="none" stroke-dasharray="3 2"/>`;
    case "camera":
      return `<rect x="${x - 17}" y="${y - 12}" width="34" height="24" rx="5" fill="#455a64" ${o}/><circle cx="${x}" cy="${y}" r="8" fill="#90caf9" ${o}/><rect x="${x - 12}" y="${y - 17}" width="9" height="6" rx="2" fill="#455a64" ${o}/>`;
    case "giftBag":
      return `<path d="M${x - 15},${y - 12} H${x + 15} L${x + 13},${y + 18} H${x - 13} Z" fill="#ec407a" ${o}/><path d="M${x - 7},${y - 12} q7,-14 14,0" fill="none" ${o}/>`;
    case "flashlight":
      return `<rect x="${x - 6}" y="${y - 4}" width="12" height="28" rx="3" fill="#546e7a" ${o}/><path d="M${x - 9},${y - 4} L${x - 6},${y - 14} H${x + 6} L${x + 9},${y - 4}Z" fill="#ffd54f" ${o}/>`;
    case "cane":
      return `<path d="M${x + 2},${y - 6} L${x + 6},0" stroke="${INK}" stroke-width="7" stroke-linecap="round"/><path d="M${x + 2},${y - 6} L${x + 6},0" stroke="#8d6e63" stroke-width="3.6" stroke-linecap="round"/><path d="M${x + 2},${y - 6} q-1,-10 -10,-8" stroke="${INK}" stroke-width="7" fill="none" stroke-linecap="round"/><path d="M${x + 2},${y - 6} q-1,-10 -10,-8" stroke="#8d6e63" stroke-width="3.6" fill="none" stroke-linecap="round"/>`;
    case "newspaper":
      return `<rect x="${x - 22}" y="${y - 26}" width="44" height="34" fill="#f5f5f5" ${o}/><path d="M${x - 16},${y - 18} h32 M${x - 16},${y - 10} h14 M${x + 2},${y - 10} h14 M${x - 16},${y - 3} h14 M${x + 2},${y - 3} h14" stroke="#90a4ae" stroke-width="2.4"/>`;
    case "clipboard":
      return `<rect x="${x - 16}" y="${y - 22}" width="32" height="42" rx="3" fill="#a1887f" ${o}/><rect x="${x - 12}" y="${y - 16}" width="24" height="32" fill="#fff"/><rect x="${x - 6}" y="${y - 25}" width="12" height="7" rx="2" fill="#90a4ae" ${o}/><path d="M${x - 8},${y - 8} h16 M${x - 8},${y - 1} h16 M${x - 8},${y + 6} h10" stroke="#90a4ae" stroke-width="2"/>`;
  }
}

/** Draws a person standing with their feet at (x, footY). */
export function person(l: Look, x: number, footY: number): Drawn {
  const id = `p${++uid}`;
  const [sb, sh] = SCALE[l.age];
  const marks = new Set(l.marks ?? []);
  const pose: Pose = marks.has("cast") ? "crutches" : l.pose ?? "down";
  const B = (p: Pt): Pt => [x + p[0] * sb, footY + p[1] * sb];
  const headBase = footY - 190 * sb;
  const H = (p: Pt): Pt => [x + p[0] * sh, headBase + p[1] * sh];
  const o = `stroke="${INK}" stroke-width="${SW}" stroke-linejoin="round" stroke-linecap="round"`;
  const skin = l.skin;
  const a = arms(pose);
  const bg: string[] = []; // ground layer (scene coordinates)
  let back = ""; // head coordinates, behind the body
  let body = ""; // body coordinates
  let head = ""; // head coordinates
  let front = ""; // body coordinates, over the torso

  // Ground: shadow, puddles, sand.
  bg.push(`<ellipse cx="${x}" cy="${footY + 2}" rx="${44 * sb}" ry="${8 * sb}" fill="#000" opacity=".13"/>`);
  if (marks.has("puddle")) bg.push(`<ellipse cx="${x + 6 * sb}" cy="${footY + 4}" rx="${58 * sb}" ry="${12 * sb}" fill="#64b5f6" opacity=".75" stroke="#1e88e5" stroke-width="2"/><ellipse cx="${x - 22 * sb}" cy="${footY + 2}" rx="${10 * sb}" ry="${3 * sb}" fill="#e3f2fd" opacity=".9"/>`);

  // Legs and shoes.
  const kind = l.top === "dress" ? "skirt" : l.bottomKind ?? "pants";
  const legTop = -104;
  if (marks.has("cast")) {
    body += `<rect x="-21" y="${legTop}" width="16" height="${-legTop - 8}" rx="7" fill="${l.bottom}" ${o}/><rect x="5" y="${legTop}" width="16" height="44" rx="7" fill="${l.bottom}" ${o}/><rect x="4" y="-62" width="19" height="58" rx="8" fill="#fafafa" ${o}/><path d="M7,-48 h13 M7,-36 h13 M7,-24 h13" stroke="#cfd8dc" stroke-width="2"/>`;
  } else {
    const legC = kind === "pants" ? l.bottom : skin;
    body += `<rect x="-21" y="${legTop}" width="16" height="${-legTop - 8}" rx="7" fill="${legC}" ${o}/><rect x="5" y="${legTop}" width="16" height="${-legTop - 8}" rx="7" fill="${legC}" ${o}/>`;
    if (kind === "shorts") body += `<path d="M-23,${legTop} H23 L24,-64 H3 L0,-80 L-3,-64 H-24 Z" fill="${l.bottom}" ${o}/>`;
    if (kind === "skirt" && l.top !== "dress") body += `<path d="M-26,${legTop} H26 L34,-62 H-34 Z" fill="${l.bottom}" ${o}/>`;
  }
  if (marks.has("shinGuards")) body += `<rect x="-22" y="-56" width="18" height="34" rx="5" fill="#fff" ${o}/><rect x="4" y="-56" width="18" height="34" rx="5" fill="#fff" ${o}/><path d="M-22,-46 h18 M4,-46 h18 M-22,-36 h18 M4,-36 h18" stroke="#e53935" stroke-width="3"/>`;
  if (marks.has("grassKnees")) body += `<path d="M-19,-66 q5,-4 11,0 q-2,5 -11,0z M7,-62 q5,-5 12,-1 q-3,6 -12,1z" fill="#7cb342"/>`;
  if (marks.has("bandageKnee")) body += `<rect x="6" y="-70" width="14" height="9" rx="2" fill="#ffe0b2" stroke="#d7a77a" stroke-width="1.5"/>`;
  const shoe = (sx: number, cast: boolean) =>
    cast
      ? `<path d="M${sx - 10},-6 Q${sx - 10},-12 ${sx},-12 L${sx + 14},-12 Q${sx + 18},-6 ${sx + 14},0 L${sx - 10},0 Z" fill="#fafafa" ${o}/>`
      : marks.has("flippers")
        ? `<path d="M${sx - 10},-8 L${sx + 10},-8 L${sx + 22},4 L${sx - 22},4 Z" fill="#00acc1" ${o}/>`
        : marks.has("sandals")
          ? `<ellipse cx="${sx}" cy="-3" rx="15" ry="5" fill="#a1887f" ${o}/><path d="M${sx - 8},-8 L${sx + 6},-3 M${sx + 8},-8 L${sx - 6},-3" stroke="#6d4c41" stroke-width="3"/><circle cx="${sx}" cy="-8" r="5" fill="${skin}" ${o}/>`
          : `<path d="M${sx - 14},-2 Q${sx - 15},-14 ${sx - 2},-15 Q${sx + 10},-15 ${sx + 15},-5 L${sx + 15},0 L${sx - 14},0 Z" fill="${l.shoes}" ${o}/><path d="M${sx - 14},-2 H${sx + 15}" stroke="#fff" stroke-width="2.4" opacity=".85"/>`;
  body += shoe(-13, false) + shoe(13, marks.has("cast"));
  if (marks.has("mudShoes")) body += `<path d="M-24,-3 q4,-8 9,-3 q3,-6 7,0 q-2,5 -16,3z M3,-4 q5,-9 10,-2 q4,-5 9,1 q-6,5 -19,1z" fill="#6d4c41"/><circle cx="-28" cy="-2" r="2.4" fill="#6d4c41"/><circle cx="29" cy="-3" r="2" fill="#6d4c41"/>`;
  if (marks.has("sandFeet")) body += `<circle cx="-20" cy="-4" r="2" fill="#e0c068"/><circle cx="-8" cy="-6" r="1.6" fill="#e0c068"/><circle cx="10" cy="-5" r="2" fill="#e0c068"/><circle cx="22" cy="-3" r="1.6" fill="#e0c068"/>`;
  if (marks.has("wetShoes")) body += `<path d="M-26,-14 q-3,6 0,8 q3,-2 0,-8z M27,-16 q-3,6 0,8 q3,-2 0,-8z M-4,-20 q-3,6 0,8 q3,-2 0,-8z" fill="#42a5f5" stroke="#1565c0" stroke-width="1"/><path d="M-26,0 h52" stroke="#42a5f5" stroke-width="3" opacity=".8"/>`;
  if (marks.has("ribbonShoe")) body += `<path d="M10,-12 q8,-10 16,-4 l-3,4 q-6,-3 -10,3z" fill="#43a047" stroke="${INK}" stroke-width="1.4"/><path d="M14,-12 l3,-5 M19,-14 l2,-5" stroke="#fff" stroke-width="2"/>`;

  // Arms behind the back go under the torso.
  const armSvg = (arm: Arm, side: "L" | "R") => {
    const [s, e, h] = arm.pts;
    const sleeve = l.top === "tee" || l.top === "vest" ? (l.top === "vest" ? 0 : 0.45) : 1;
    let s2 = "";
    s2 += `<path d="${curve(s, e, h)}" fill="none" stroke="${INK}" stroke-width="19" stroke-linecap="round"/>`;
    s2 += `<path d="${curve(s, e, h)}" fill="none" stroke="${sleeve === 1 ? l.topColor : skin}" stroke-width="13.5" stroke-linecap="round"/>`;
    if (sleeve > 0 && sleeve < 1) {
      const m: Pt = [s[0] + (e[0] - s[0]) * 0.9, s[1] + (e[1] - s[1]) * 0.9];
      s2 += `<path d="M${s[0]},${s[1]} L${m[0]},${m[1]}" stroke="${l.topColor}" stroke-width="15" stroke-linecap="round"/>`;
    }
    const mitten = (side === "L" && (marks.has("mittenGreenLeft") || marks.has("mittensGreen"))) || (side === "R" && marks.has("mittensGreen")) ? "#43a047" : marks.has("mittensBlue") ? "#1e88e5" : marks.has("glovesWhite") ? "#fafafa" : "";
    if (arm.front || pose !== "behind") {
      s2 += mitten
        ? `<path d="M${h[0] - 8},${h[1] - 4} q0,-8 8,-8 q8,0 8,8 v6 q0,6 -8,6 q-8,0 -8,-6z" fill="${mitten}" ${o}/><path d="M${h[0] + (side === "L" ? 7 : -7)},${h[1] - 4} q${side === "L" ? 6 : -6},-2 ${side === "L" ? 4 : -4},5" fill="${mitten}" ${o}/>`
        : `<circle cx="${h[0]}" cy="${h[1]}" r="8" fill="${skin}" ${o}/>`;
    }
    return s2;
  };
  if (!a.L.front) body += armSvg(a.L, "L") + armSvg(a.R, "R");

  // Torso.
  const clip = `${id}c`;
  const tp = torsoPath(l.top);
  if (l.top === "hoodie") body += `<path d="M-22,-196 Q-30,-214 0,-216 Q30,-214 22,-196 Z" fill="${shade(l.topColor, 0.85)}" ${o}/>`;
  body += `<clipPath id="${clip}"><path d="${tp}"/></clipPath><path d="${tp}" fill="${l.top === "pajamas" ? l.topColor : l.topColor}" ${o}/>`;
  if (l.stripe) body += `<g clip-path="url(#${clip})">${[-186, -172, -158, -144, -130, -116, -102, -88, -74].map((y) => `<rect x="-50" y="${y}" width="100" height="6.5" fill="${l.stripe}"/>`).join("")}</g>`;
  if (l.top === "pajamas") body += `<g clip-path="url(#${clip})">${[[-14, -170], [10, -160], [-6, -140], [16, -128], [-18, -120], [4, -112]].map(([px, py]) => `<circle cx="${px}" cy="${py}" r="3" fill="#fff" opacity=".8"/>`).join("")}</g>`;
  if (l.top === "hoodie") body += `<path d="M-16,-138 H16 L19,-110 H-19 Z" fill="${shade(l.topColor, 0.9)}" ${o}/><path d="M-6,-192 L-8,-168 M6,-192 L8,-168" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/>`;
  if (l.top === "jacket" || l.top === "coat") body += `<path d="M-6,-194 L0,-170 L6,-194 Z" fill="#fff" ${o}/><path d="M0,-170 V${l.top === "coat" ? -80 : -102}" stroke="${INK}" stroke-width="2"/><circle cx="-5" cy="-150" r="2.2" fill="${INK}"/><circle cx="-5" cy="-128" r="2.2" fill="${INK}"/>`;
  if (l.top === "vest") body += `<path d="M-18,-194 L-8,-150 L-18,-104 M18,-194 L8,-150 L18,-104" stroke="${shade(l.topColor, 0.7)}" stroke-width="3" fill="none"/>`;
  if (l.top === "apron") body += `<path d="M-15,-184 H15 L18,-140 Q26,-138 26,-120 L24,-96 H-24 L-26,-120 Q-26,-138 -18,-140 Z" fill="#fafafa" ${o}/><path d="M-15,-184 Q-22,-196 -18,-202 M15,-184 Q22,-196 18,-202" stroke="#fafafa" stroke-width="3" fill="none"/>`;
  if (marks.has("flourApron")) body += `<path d="M-14,-132 q8,-6 14,2 q-6,6 -14,-2z M2,-116 q10,-4 14,4 q-8,4 -14,-4z M-18,-110 q4,-3 7,2" fill="#e8e2d6" opacity=".95"/>`;
  if (l.logo === "star") body += `<path d="M0,-162 l4,9 10,1 -8,6 3,10 -9,-6 -9,6 3,-10 -8,-6 10,-1z" fill="#ffd54f" ${o}/>`;
  if (l.logo === "heart") body += `<path d="M0,-140 q-14,-10 -8,-20 q5,-6 8,1 q3,-7 8,-1 q6,10 -8,20z" fill="#ec407a" ${o}/>`;
  if (l.logo === "moon") body += `<path d="M4,-164 a12,12 0 1 0 6,18 a9,9 0 1 1 -6,-18z" fill="#fff59d" ${o}/>`;
  if (marks.has("crumbs")) body += [[-12, -160], [-4, -150], [6, -156], [12, -142], [-8, -136], [2, -128], [-16, -146]].map(([px, py]) => `<path d="M${px},${py} l3,-2 2,3 -3,2z" fill="#c68b3e" stroke="#8d5a1f" stroke-width=".8"/>`).join("");
  if (marks.has("starTag")) body += `<path d="M20,-108 v10" stroke="#9e9e9e" stroke-width="2"/><circle cx="20" cy="-108" r="3" fill="none" stroke="#9e9e9e" stroke-width="2"/><path d="M20,-98 l2.6,5.4 6,.6 -4.6,4 1.4,6 -5.4,-3.2 -5.4,3.2 1.4,-6 -4.6,-4 6,-.6z" fill="#ffca28" stroke="${INK}" stroke-width="1.4"/>`;
  if (marks.has("scarfGreen") || marks.has("scarfRed")) {
    const c = marks.has("scarfGreen") ? "#43a047" : "#e53935";
    body += `<path d="M-20,-194 Q0,-180 20,-194 L20,-184 Q0,-170 -20,-184 Z" fill="${c}" ${o}/><path d="M10,-182 L16,-150 L6,-150 L4,-178" fill="${c}" ${o}/>`;
  }
  // Arms in front of the torso.
  if (a.L.front) front += armSvg(a.L, "L") + armSvg(a.R, "R");
  if (marks.has("hamsterHood"))
    front += `<g transform="translate(-30 -194) rotate(-18)"><circle cx="-8" cy="-12" r="4.4" fill="#f4a261" ${o}/><circle cx="8" cy="-12" r="4.4" fill="#f4a261" ${o}/><path d="M-12,4 Q-13,-12 0,-12 Q13,-12 12,4 Z" fill="#f4a261" ${o}/><ellipse cx="0" cy="-1" rx="6" ry="4" fill="#ffe8cc"/><circle cx="-4.5" cy="-5" r="1.8" fill="${INK}"/><circle cx="4.5" cy="-5" r="1.8" fill="${INK}"/><circle cx="0" cy="-1.5" r="1.6" fill="#e76f51"/><path d="M-12,4 H12" stroke="${shade(l.topColor, 0.8)}" stroke-width="6"/></g>`;
  if (pose === "crutches") front += `<path d="M-46,-118 L-52,0 M46,-118 L52,0" stroke="${INK}" stroke-width="7" stroke-linecap="round"/><path d="M-46,-118 L-52,0 M46,-118 L52,0" stroke="#b0bec5" stroke-width="3.5" stroke-linecap="round"/><path d="M-56,-180 H-36 M36,-180 H56" stroke="${INK}" stroke-width="8" stroke-linecap="round"/><path d="M-46,-180 L-46,-118 M46,-180 L46,-118" stroke="#b0bec5" stroke-width="4"/>`;
  // Hand details.
  const hL = a.L.pts[2], hR = a.R.pts[2];
  const dots = (h: Pt, c: string, n = 6, r = 2.2) => Array.from({ length: n }, (_, i) => `<circle cx="${(h[0] + Math.cos(i * 2.1) * (5 + (i % 3) * 3)).toFixed(1)}" cy="${(h[1] + Math.sin(i * 2.1) * (5 + (i % 3) * 3)).toFixed(1)}" r="${r}" fill="${c}"/>`).join("");
  if (marks.has("paintBlue") || marks.has("paintRed") || marks.has("paintGreen")) {
    const c = marks.has("paintBlue") ? "#1e88e5" : marks.has("paintRed") ? "#e53935" : "#43a047";
    front += `<path d="M${hR[0] - 10},${hR[1] - 4} q5,-12 14,-6 q9,5 2,15 q-10,8 -16,-9z" fill="${c}" stroke="${INK}" stroke-width="1.2"/><path d="M${hR[0] - 5},${hR[1] - 22} q7,-4 11,3 q-4,5 -11,-3z" fill="${c}"/><path d="M${hR[0] - 2},${hR[1] - 34} q5,-3 8,2 q-3,4 -8,-2z" fill="${c}"/><circle cx="${hR[0] + 11}" cy="${hR[1] + 11}" r="3" fill="${c}"/>`;
  }
  if (marks.has("flourHands")) front += dots(hL, "#f5f0e6", 7, 2.6) + dots(hR, "#f5f0e6", 7, 2.6);
  if (marks.has("glitterPink")) front += [hL, hR].map((h) => [[-6, -6], [5, -8], [8, 3], [-7, 5], [0, 9]].map(([dx, dy]) => `<path d="M${h[0] + dx},${h[1] + dy - 3} l1,2 2,1 -2,1 -1,2 -1,-2 -2,-1 2,-1z" fill="#f06292"/>`).join("")).join("");
  if (marks.has("goldDust")) front += dots(hL, "#ffc107", 8, 2) + dots(hR, "#ffc107", 8, 2);
  if (marks.has("greenInk")) front += `<circle cx="${hR[0] - 4}" cy="${hR[1] - 6}" r="2.4" fill="#2e7d32"/><circle cx="${hR[0] + 3}" cy="${hR[1] - 7}" r="2.4" fill="#2e7d32"/><circle cx="${hR[0] + 6}" cy="${hR[1] - 2}" r="2" fill="#2e7d32"/>`;
  if (marks.has("pollen")) front += dots(hR, "#fdd835", 6, 2.2);
  if (l.hold) {
    const at: Pt = pose === "hold" ? [0, -134] : pose === "carry" ? [30, -128] : pose === "mouth" ? [hR[0] + 2, hR[1] + 6] : [hR[0], hR[1] - 4];
    front += itemSvg(l.hold, at);
  }

  // Head (head coordinates: neck at 0, head centre (0,-28)).
  const hc = l.hairColor;
  const ho = `fill="${hc}" ${o}`;
  if (l.hair === "long") back += `<path d="M-31,-34 Q-36,8 -30,34 Q0,42 30,34 Q36,8 31,-34 Z" ${ho}/>`;
  if (l.hair === "ponytail") back += `<path d="M20,-50 Q44,-46 40,-16 Q38,6 30,14 Q32,-8 24,-26 Z" ${ho}/>`;
  if (l.hair === "bun") back += `<circle cx="0" cy="-60" r="12" ${ho}/>`;
  head += `<rect x="-7" y="-8" width="14" height="14" fill="${skin}" ${o}/>`;
  head += `<circle cx="-26" cy="-26" r="6" fill="${skin}" ${o}/><circle cx="26" cy="-26" r="6" fill="${skin}" ${o}/>`;
  head += `<circle cx="0" cy="-28" r="26" fill="${skin}" ${o}/>`;
  if (l.beard) head += `<path d="M-24,-26 Q-24,4 0,6 Q24,4 24,-26 Q18,-10 0,-12 Q-18,-10 -24,-26Z" fill="${hc}" ${o}/>`;
  const hairFront: Record<Hair, string> = {
    short: `M-27,-24 Q-30,-58 0,-57 Q30,-58 27,-24 Q24,-40 13,-44 Q0,-38 -15,-45 Q-24,-40 -27,-24Z`,
    buzz: `M-26,-30 Q-25,-56 0,-55 Q25,-56 26,-30 Q20,-46 0,-47 Q-20,-46 -26,-30Z`,
    spiky: `M-27,-26 L-31,-44 L-20,-48 L-19,-62 L-7,-53 L0,-66 L8,-54 L20,-62 L21,-48 L31,-44 L27,-26 Q20,-43 0,-44 Q-20,-43 -27,-26Z`,
    bob: `M-31,-6 Q-36,-50 -8,-57 Q0,-59 8,-57 Q36,-50 31,-6 L24,-6 Q26,-32 18,-41 Q3,-35 -14,-43 Q-24,-34 -24,-6Z`,
    long: `M-31,-14 Q-36,-52 -6,-57 Q0,-58 6,-57 Q36,-52 31,-14 L25,-18 Q26,-36 16,-42 Q0,-34 -16,-42 Q-26,-36 -25,-18Z`,
    ponytail: `M-27,-24 Q-28,-58 2,-57 Q28,-56 27,-28 Q20,-46 -2,-46 Q-18,-44 -27,-24Z`,
    curly: `M-28,-22 Q-36,-34 -28,-44 Q-30,-58 -14,-58 Q-6,-68 6,-60 Q20,-66 26,-52 Q36,-46 30,-30 Q34,-22 28,-18 Q24,-40 0,-42 Q-24,-40 -28,-22Z`,
    bun: `M-27,-24 Q-29,-57 0,-56 Q29,-57 27,-24 Q24,-42 0,-45 Q-24,-42 -27,-24Z`,
    grey: `M-27,-18 Q-31,-38 -21,-46 Q-24,-32 -22,-18Z M27,-18 Q31,-38 21,-46 Q24,-32 22,-18Z`,
  };
  head += `<path d="${hairFront[l.hair]}" ${ho}/>`;
  if (l.hair === "ponytail") head += `<rect x="18" y="-50" width="8" height="8" rx="2" fill="#ec407a" ${o} transform="rotate(30 22 -46)"/>`;
  if (marks.has("wetHair")) head += `<path d="M-18,-46 q6,-4 10,2 M6,-50 q6,-4 10,2" stroke="#e3f2fd" stroke-width="2.4" fill="none" opacity=".9"/>${[[-30, -12], [31, -8], [-24, 2], [28, 6]].map(([dx, dy]) => `<path d="M${dx},${dy} q-5,9 0,12 q5,-3 0,-12z" fill="#42a5f5" stroke="#1565c0" stroke-width="1.2"/>`).join("")}`;
  if (marks.has("bowGreen")) head += `<path d="M-22,-50 l-10,-7 v14z M-22,-50 l10,-7 v14z" fill="#43a047" ${o}/><circle cx="-22" cy="-50" r="3" fill="#2e7d32"/>`;
  if (marks.has("leafHair")) head += `<path d="M6,-56 q10,-12 20,-4 q-8,10 -20,4z" fill="#7cb342" ${o}/>`;
  // Face.
  const look = (l.eyes ?? 0) * 1.8;
  const worried = l.face === "worried";
  head += `<ellipse cx="-9" cy="-30" rx="4.6" ry="5.6" fill="#fff" stroke="${INK}" stroke-width="1.4"/><ellipse cx="9" cy="-30" rx="4.6" ry="5.6" fill="#fff" stroke="${INK}" stroke-width="1.4"/><circle cx="${-9 + look}" cy="-29.5" r="2.8" fill="${INK}"/><circle cx="${9 + look}" cy="-29.5" r="2.8" fill="${INK}"/>`;
  head += worried
    ? `<path d="M-14,-40 L-5,-38 M14,-40 L5,-38" stroke="${INK}" stroke-width="2.2" stroke-linecap="round"/>`
    : `<path d="M-14,-39 Q-9,-42 -4,-39 M4,-39 Q9,-42 14,-39" stroke="${INK}" stroke-width="2.2" fill="none" stroke-linecap="round"/>`;
  head += `<path d="M-1,-25 Q2,-21 -1,-19" stroke="${shade(skin, 0.72)}" stroke-width="2" fill="none" stroke-linecap="round"/>`;
  head += `<circle cx="-16" cy="-19" r="3.6" fill="#ff8a80" opacity=".35"/><circle cx="16" cy="-19" r="3.6" fill="#ff8a80" opacity=".35"/>`;
  const mouth: Record<Face, string> = {
    smile: `<path d="M-7,-15 Q0,-9 7,-15" stroke="${INK}" stroke-width="2.2" fill="none" stroke-linecap="round"/>`,
    grin: `<path d="M-8,-16 Q0,-6 8,-16 Z" fill="#fff" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>`,
    gap: `<path d="M-8,-16 Q0,-5 8,-16 Z" fill="#fff" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/><rect x="-1.8" y="-16" width="3.6" height="4.6" fill="#7a2e2e"/>`,
    o: `<ellipse cx="0" cy="-13" rx="3.4" ry="4.2" fill="#7a2e2e" stroke="${INK}" stroke-width="1.6"/>`,
    neutral: `<path d="M-5,-13 H5" stroke="${INK}" stroke-width="2.2" stroke-linecap="round"/>`,
    worried: `<path d="M-6,-11 Q0,-16 6,-11" stroke="${INK}" stroke-width="2.2" fill="none" stroke-linecap="round"/>`,
    smirk: `<path d="M-6,-13 Q2,-11 7,-16" stroke="${INK}" stroke-width="2.2" fill="none" stroke-linecap="round"/>`,
  };
  head += mouth[l.face ?? "smile"];
  if (marks.has("chocolate")) head += `<path d="M4,-16 q6,-2 8,4 q-2,5 -6,3 q-4,-2 -2,-7z" fill="#6d3b1c" opacity=".9"/><circle cx="-6" cy="-9" r="1.8" fill="#6d3b1c"/>`;
  if (marks.has("milkMustache")) head += `<path d="M-10,-19 Q0,-14 10,-19 Q8,-15 0,-14 Q-8,-15 -10,-19Z" fill="#fff" stroke="#cfd8dc" stroke-width="1"/>`;
  if (marks.has("pollen")) head += `<circle cx="-2" cy="-23" r="2" fill="#fdd835"/><circle cx="2" cy="-21" r="1.8" fill="#fdd835"/><circle cx="-3" cy="-19" r="1.5" fill="#fdd835"/><circle cx="3" cy="-25" r="1.4" fill="#fdd835"/>`;
  if (l.glasses) head += `<circle cx="-9" cy="-30" r="8" fill="none" stroke="${INK}" stroke-width="2.2"/><circle cx="9" cy="-30" r="8" fill="none" stroke="${INK}" stroke-width="2.2"/><path d="M-1,-30 H1" stroke="${INK}" stroke-width="2.2"/>`;
  if (marks.has("sunglasses")) head += `<path d="M-18,-34 H18" stroke="${INK}" stroke-width="2.4"/><rect x="-17" y="-35" width="14" height="10" rx="4" fill="${INK}"/><rect x="3" y="-35" width="14" height="10" rx="4" fill="${INK}"/>`;
  if (marks.has("headphones")) head += `<path d="M-27,-30 Q-28,-62 0,-62 Q28,-62 27,-30" stroke="${INK}" stroke-width="5" fill="none"/><rect x="-33" y="-36" width="10" height="16" rx="4" fill="#ef5350" ${o}/><rect x="23" y="-36" width="10" height="16" rx="4" fill="#ef5350" ${o}/>`;
  const hatC = l.hatColor ?? "#e53935";
  if (l.hat === "cap") head += `<path d="M-27,-40 Q-26,-62 0,-62 Q26,-62 27,-40 Z" fill="${hatC}" ${o}/><path d="M10,-42 Q30,-44 40,-38 L27,-38" fill="${hatC}" ${o}/>`;
  if (l.hat === "beanie") head += `<path d="M-28,-38 Q-28,-66 0,-66 Q28,-66 28,-38 Z" fill="${hatC}" ${o}/><rect x="-29" y="-42" width="58" height="9" rx="4" fill="${shade(hatC, 0.8)}" ${o}/><circle cx="0" cy="-68" r="6" fill="#fff" ${o}/>`;
  if (l.hat === "party") head += `<path d="M-12,-50 L4,-92 L16,-50 Z" fill="${hatC}" ${o}/><path d="M-6,-64 L10,-66 M-2,-76 L8,-78" stroke="#fff" stroke-width="3"/><circle cx="4" cy="-93" r="5" fill="#ffd54f" ${o}/>`;
  if (l.hat === "chef") head += `<rect x="-20" y="-60" width="40" height="12" fill="#fff" ${o}/><path d="M-22,-60 Q-32,-78 -14,-82 Q-6,-96 8,-86 Q28,-88 22,-60 Z" fill="#fff" ${o}/>`;
  if (l.hat === "helmet") head += `<path d="M-30,-34 Q-30,-66 0,-66 Q30,-66 30,-34 Z" fill="${hatC}" ${o}/><path d="M-10,-64 V-36 M10,-64 V-36" stroke="#fff" stroke-width="3" opacity=".6"/>`;
  if (l.hat === "detective") head += `<path d="M-34,-44 Q0,-38 34,-44 L30,-48 Q0,-44 -30,-48 Z" fill="${hatC}" ${o}/><path d="M-22,-46 Q-22,-70 0,-70 Q22,-70 22,-46 Z" fill="${hatC}" ${o}/><rect x="-22" y="-52" width="44" height="6" fill="${shade(hatC, 0.6)}"/>`;

  const svg = `<g class="cc-person">${bg.join("")}<g transform="translate(${x} ${headBase}) scale(${sh})">${back}</g><g transform="translate(${x} ${footY}) scale(${sb})">${body}</g><g transform="translate(${x} ${headBase}) scale(${sh})">${head}</g><g transform="translate(${x} ${footY}) scale(${sb})">${front}</g></g>`;
  const topY = H([0, l.hat === "party" ? -94 : l.hat === "chef" ? -90 : -66])[1];
  const anchors: Record<string, Pt> = {
    top: [x, topY],
    head: H([0, -30]),
    hair: H([0, -50]),
    face: H([0, -26]),
    eyes: H([0, -30]),
    nose: H([0, -22]),
    mouth: H([0, -14]),
    hood: B([-30, -200]),
    torso: B([0, -150]),
    pocket: B([20, -100]),
    handL: B(hL),
    handR: B(hR),
    hands: B([(hL[0] + hR[0]) / 2, (hL[1] + hR[1]) / 2]),
    item: B(pose === "hold" ? [0, -134] : pose === "carry" ? [30, -128] : [hR[0], hR[1] - 4]),
    knee: B([0, -60]),
    feet: B([0, -6]),
    ground: [x, footY + 4],
  };
  const half = 52 * Math.max(sb, 0.8);
  return { svg, anchors, box: { x: x - half, y: topY - 4, w: half * 2, h: footY - topY + 14 } };
}

export interface Pet {
  kind: "dog";
  color: string;
  spot?: string;
  collar: string;
  ears?: "flop" | "up";
  marks?: ("soilPaws" | "leafHead" | "soilNose" | "bowRed" | "wet")[];
}

export function petFeatures(p: Pet): string[] {
  return [...(p.marks ?? []), `collar:${p.collar}`];
}

/** A sitting dog with its front paws at (x, footY). */
export function dog(p: Pet, x: number, footY: number, flip = false): Drawn {
  const o = `stroke="${INK}" stroke-width="${SW}" stroke-linejoin="round" stroke-linecap="round"`;
  const m = new Set(p.marks ?? []);
  const c = p.color;
  let s = `<ellipse cx="0" cy="2" rx="46" ry="8" fill="#000" opacity=".13"/>`;
  s += `<path d="M30,-30 Q52,-40 50,-62" stroke="${INK}" stroke-width="12" fill="none" stroke-linecap="round"/><path d="M30,-30 Q52,-40 50,-62" stroke="${c}" stroke-width="7" fill="none" stroke-linecap="round"/>`;
  s += `<ellipse cx="10" cy="-30" rx="32" ry="30" fill="${c}" ${o}/>`;
  if (p.spot) s += `<ellipse cx="22" cy="-36" rx="12" ry="10" fill="${p.spot}"/>`;
  s += `<rect x="-20" y="-34" width="13" height="34" rx="6" fill="${c}" ${o}/><rect x="-2" y="-34" width="13" height="34" rx="6" fill="${c}" ${o}/>`;
  s += `<ellipse cx="-13" cy="-2" rx="10" ry="6" fill="${c}" ${o}/><ellipse cx="5" cy="-2" rx="10" ry="6" fill="${c}" ${o}/>`;
  if (m.has("soilPaws")) s += `<path d="M-22,-4 q4,-6 9,-2 q4,-4 8,2 q-8,6 -17,0z M-4,-4 q4,-6 9,-2 q4,-4 8,2 q-8,6 -17,0z" fill="#5d4037"/><circle cx="-26" cy="0" r="2" fill="#5d4037"/><circle cx="18" cy="-1" r="2" fill="#5d4037"/>`;
  s += `<path d="M-30,-60 Q-28,-38 -16,-36 L4,-46 Z" fill="${c}"/>`;
  s += `<circle cx="-12" cy="-72" r="24" fill="${c}" ${o}/>`;
  if (p.spot) s += `<circle cx="-4" cy="-80" r="9" fill="${p.spot}"/>`;
  s +=
    p.ears === "up"
      ? `<path d="M-30,-86 L-34,-110 L-18,-94 Z M2,-88 L6,-112 L-8,-95 Z" fill="${c}" ${o}/>`
      : `<path d="M-32,-86 Q-46,-80 -40,-58 Q-30,-64 -28,-80 Z M4,-88 Q18,-82 14,-60 Q4,-66 2,-82 Z" fill="${shade(c, 0.8)}" ${o}/>`;
  s += `<ellipse cx="-14" cy="-62" rx="14" ry="10" fill="${shade(c, 1.12)}" ${o}/><ellipse cx="-14" cy="-67" rx="5" ry="3.6" fill="${INK}"/>`;
  if (m.has("soilNose")) s += `<circle cx="-20" cy="-60" r="3" fill="#5d4037"/><circle cx="-8" cy="-58" r="2.4" fill="#5d4037"/><circle cx="-14" cy="-55" r="2" fill="#5d4037"/>`;
  s += `<path d="M-20,-59 Q-14,-54 -8,-59" stroke="${INK}" stroke-width="2" fill="none"/><circle cx="-22" cy="-78" r="3.4" fill="${INK}"/><circle cx="-4" cy="-78" r="3.4" fill="${INK}"/><circle cx="-21" cy="-79" r="1.1" fill="#fff"/><circle cx="-3" cy="-79" r="1.1" fill="#fff"/>`;
  s += `<path d="M-30,-50 Q-12,-42 6,-50" stroke="${p.collar}" stroke-width="6" fill="none"/><circle cx="-12" cy="-44" r="4" fill="#ffd54f" ${o}/>`;
  if (m.has("leafHead")) s += `<path d="M-14,-96 q10,-14 22,-6 q-8,12 -22,6z" fill="#7cb342" ${o}/><path d="M-14,-96 l18,-4" stroke="#558b2f" stroke-width="1.5"/>`;
  if (m.has("bowRed")) s += `<path d="M-12,-96 l-10,-7 v14z M-12,-96 l10,-7 v14z" fill="#e53935" ${o}/>`;
  const svg = `<g class="cc-pet" transform="translate(${x} ${footY}) scale(${flip ? -1 : 1} 1)">${s}</g>`;
  const fx = (dx: number) => x + (flip ? -dx : dx);
  return {
    svg,
    anchors: { top: [fx(-12), footY - 118], head: [fx(-12), footY - 74], nose: [fx(-14), footY - 62], hair: [fx(-12), footY - 96], feet: [fx(-4), footY - 4], torso: [fx(10), footY - 30], ground: [x, footY + 4] },
    box: { x: x - 60, y: footY - 120, w: 120, h: 128 },
  };
}
