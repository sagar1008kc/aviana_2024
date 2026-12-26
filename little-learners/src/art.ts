// Every picture in the meadow is drawn here as SVG, so the game needs no image downloads
// and stays sharp on any screen. Each entry is turned into a texture by the Boot scene.

import type { ColorName } from "./config";

export interface Art {
  key: string;
  w: number;
  h: number;
  svg: string;
}

const svg = (w: number, h: number, body: string, defs = "") =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><defs>${defs}</defs>${body}</svg>`;

function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const f = (n: number) => n.toFixed(1);

/** A painterly leafy blob: dark circles underneath, light ones on top. */
function foliage(r: () => number, cx: number, cy: number, rad: number, n: number, colors: string[]) {
  let out = "";
  colors.forEach((c, layer) => {
    const lift = (layer - (colors.length - 1) / 2) * rad * 0.18;
    for (let i = 0; i < n; i++) {
      const a = r() * Math.PI * 2;
      const d = Math.sqrt(r()) * rad * (0.85 - layer * 0.12);
      const x = cx + Math.cos(a) * d - lift * 0.6;
      const y = cy + Math.sin(a) * d * 0.8 - lift;
      const cr = rad * (0.22 + r() * 0.2) * (1 - layer * 0.12);
      out += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(cr)}" fill="${c}"/>`;
    }
  });
  return out;
}

function petals(cx: number, cy: number, n: number, pr: number, dist: number, color: string, stroke = "none", rot = 0) {
  let out = "";
  for (let i = 0; i < n; i++) {
    const a = rot + (i / n) * Math.PI * 2;
    out += `<circle cx="${f(cx + Math.cos(a) * dist)}" cy="${f(cy + Math.sin(a) * dist)}" r="${f(pr)}" fill="${color}" stroke="${stroke}" stroke-width="1"/>`;
  }
  return out;
}

function rose(cx: number, cy: number, r: number, base: string, dark: string) {
  return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${base}"/>
  <path d="M${cx - r * 0.7},${cy} a${r * 0.7},${r * 0.7} 0 1,1 ${r * 1.2},${r * 0.3}" fill="none" stroke="${dark}" stroke-width="${f(r * 0.14)}" stroke-linecap="round"/>
  <path d="M${cx - r * 0.35},${cy + r * 0.05} a${r * 0.38},${r * 0.38} 0 1,1 ${r * 0.62},${r * 0.2}" fill="none" stroke="${dark}" stroke-width="${f(r * 0.13)}" stroke-linecap="round"/>
  <circle cx="${cx}" cy="${cy}" r="${f(r * 0.14)}" fill="${dark}"/>
  <ellipse cx="${f(cx - r * 0.35)}" cy="${f(cy - r * 0.45)}" rx="${f(r * 0.28)}" ry="${f(r * 0.14)}" fill="#fff" opacity=".35"/>`;
}

// ---------------- Sky things ----------------

function sun(): Art {
  let rays = "";
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const x1 = 90 + Math.cos(a - 0.12) * 62, y1 = 90 + Math.sin(a - 0.12) * 62;
    const x2 = 90 + Math.cos(a) * 86, y2 = 90 + Math.sin(a) * 86;
    const x3 = 90 + Math.cos(a + 0.12) * 62, y3 = 90 + Math.sin(a + 0.12) * 62;
    rays += `<path d="M${f(x1)},${f(y1)} L${f(x2)},${f(y2)} L${f(x3)},${f(y3)} Z" fill="#ffd54f" stroke="#ffca28" stroke-width="2" stroke-linejoin="round"/>`;
  }
  return {
    key: "sun", w: 180, h: 180,
    svg: svg(180, 180,
      `<circle cx="90" cy="90" r="80" fill="#fff59d" opacity=".35"/>${rays}
      <circle cx="90" cy="90" r="54" fill="url(#g)" stroke="#ffb300" stroke-width="3"/>
      <path d="M68,84 q7,-8 14,0" stroke="#8d4d00" stroke-width="4" fill="none" stroke-linecap="round"/>
      <path d="M98,84 q7,-8 14,0" stroke="#8d4d00" stroke-width="4" fill="none" stroke-linecap="round"/>
      <path d="M74,102 q16,16 32,0" stroke="#8d4d00" stroke-width="4" fill="none" stroke-linecap="round"/>
      <circle cx="64" cy="100" r="7" fill="#ff8a65" opacity=".6"/><circle cx="116" cy="100" r="7" fill="#ff8a65" opacity=".6"/>`,
      `<radialGradient id="g" cx=".4" cy=".35" r=".7"><stop offset="0" stop-color="#fffde7"/><stop offset=".55" stop-color="#ffee58"/><stop offset="1" stop-color="#ffc107"/></radialGradient>`),
  };
}

function moon(): Art {
  return {
    key: "moon", w: 150, h: 150,
    svg: svg(150, 150,
      `<circle cx="75" cy="75" r="70" fill="#fffde7" opacity=".18"/>
      <path d="M95,18 A58,58 0 1,0 128,108 A46,46 0 1,1 95,18 Z" fill="url(#m)" stroke="#f0e2a8" stroke-width="2"/>
      <path d="M52,70 q6,6 12,0" stroke="#8a7a40" stroke-width="3.5" fill="none" stroke-linecap="round"/>
      <path d="M56,92 q10,8 20,0" stroke="#8a7a40" stroke-width="3.5" fill="none" stroke-linecap="round"/>
      <circle cx="46" cy="86" r="6" fill="#ffab91" opacity=".5"/>
      <circle cx="40" cy="50" r="5" fill="#f3e5ab"/><circle cx="66" cy="120" r="4" fill="#f3e5ab"/>`,
      `<radialGradient id="m" cx=".3" cy=".4" r=".8"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#fff3b0"/></radialGradient>`),
  };
}

function cloud(key: string, w: number, h: number, seed: number): Art {
  const r = rng(seed);
  let puffs = "";
  const n = 7;
  for (let i = 0; i < n; i++) {
    const x = w * (0.18 + (0.64 * i) / (n - 1));
    const rad = h * (0.24 + r() * 0.2) * (1 - Math.abs(i - (n - 1) / 2) / n);
    puffs += `<circle cx="${f(x)}" cy="${f(h * 0.62 - rad * 0.55)}" r="${f(rad + h * 0.06)}" fill="#fff"/>`;
  }
  return {
    key, w, h,
    svg: svg(w, h,
      `<ellipse cx="${w / 2}" cy="${h * 0.7}" rx="${w * 0.44}" ry="${h * 0.2}" fill="#dfe9f3"/>
      <g>${puffs}</g><ellipse cx="${w / 2}" cy="${h * 0.64}" rx="${w * 0.42}" ry="${h * 0.18}" fill="#fff"/>
      <ellipse cx="${w * 0.4}" cy="${h * 0.38}" rx="${w * 0.12}" ry="${h * 0.07}" fill="#fff" opacity=".9"/>`),
  };
}

function rainbow(): Art {
  const cols = ["#ef5350", "#ffa726", "#ffee58", "#66bb6a", "#42a5f5", "#5c6bc0", "#ab47bc"];
  let arcs = "";
  cols.forEach((c, i) => {
    const R = 430 - i * 24;
    arcs += `<path d="M${450 - R},460 A${R},${R} 0 0,1 ${450 + R},460" fill="none" stroke="${c}" stroke-width="25"/>`;
  });
  return {
    key: "rainbow", w: 900, h: 460,
    svg: svg(900, 460, `<g opacity=".85">${arcs}</g>`),
  };
}

// ---------------- Landscape ----------------

function mountain(): Art {
  const w = 1100, h = 480;
  return {
    key: "mountain", w, h,
    svg: svg(w, h,
      `<path d="M0,480 L170,300 L250,330 L520,36 L650,190 L760,130 L1100,480 Z" fill="#a8bccb"/>
      <path d="M520,36 L600,250 L560,480 L1100,480 L760,130 L650,190 Z" fill="#8ea4b6"/>
      <path d="M520,36 L455,130 L478,124 L500,160 L522,118 L548,150 L566,112 L592,128 Z" fill="#f4f8fb"/>
      <path d="M520,36 L566,112 L592,128 L620,150 L600,108 Z" fill="#d7e2ea"/>
      <path d="M760,130 L728,168 L748,164 L764,186 L782,160 L800,176 Z" fill="#eef4f8"/>
      <path d="M170,300 L150,322 L168,320 L180,334 L196,318 L206,326 Z" fill="#eef4f8"/>
      <path d="M300,300 L380,240 L360,330 Z" fill="#b8cad6" opacity=".7"/>
      <path d="M640,300 L700,260 L690,340 Z" fill="#7f96a9" opacity=".5"/>
      <rect x="0" y="0" width="${w}" height="${h}" fill="url(#haze)"/>`,
      `<linearGradient id="haze" x1="0" y1="0" x2="0" y2="1"><stop offset=".55" stop-color="#dcebf2" stop-opacity="0"/><stop offset="1" stop-color="#dcebf2" stop-opacity=".85"/></linearGradient>`),
  };
}

function pinesStrip(key: string, w: number, h: number, seed: number, hill: string, tree: string[], hillTopFrac: number, treeH: [number, number]): Art {
  const r = rng(seed);
  const top = h * hillTopFrac;
  // A rolling hill line that starts and ends at the same height so it tiles.
  let d = `M0,${f(top)}`;
  for (let x = 0; x <= w; x += 40) {
    const y = top + Math.sin((x / w) * Math.PI * 4) * h * 0.06 + Math.sin((x / w) * Math.PI * 2) * h * 0.04;
    d += ` L${x},${f(y)}`;
  }
  d += ` L${w},${h} L0,${h} Z`;
  let trees = "";
  for (let x = 10; x < w - 10; x += 18 + r() * 26) {
    const th = treeH[0] + r() * (treeH[1] - treeH[0]);
    const base = top + Math.sin((x / w) * Math.PI * 4) * h * 0.06 + Math.sin((x / w) * Math.PI * 2) * h * 0.04 + 8;
    const tw = th * 0.42;
    const c = tree[Math.floor(r() * tree.length)];
    trees += `<path d="M${f(x)},${f(base - th)} L${f(x + tw / 2)},${f(base)} L${f(x - tw / 2)},${f(base)} Z" fill="${c}"/>`;
  }
  return { key, w, h, svg: svg(w, h, `${trees}<path d="${d}" fill="${hill}"/>`) };
}

function nearHills(): Art {
  const w = 1600, h = 300;
  const r = rng(77);
  let d = `M0,140`;
  for (let x = 0; x <= w; x += 20) {
    const y = 140 + Math.sin((x / w) * Math.PI * 2) * 30 + Math.sin((x / w) * Math.PI * 6) * 14;
    d += ` L${x},${f(y)}`;
  }
  d += ` L${w},${h} L0,${h} Z`;
  let trees = "";
  const clusters = [180, 230, 270, 640, 690, 1120, 1170, 1210, 1260];
  for (const cx of clusters) {
    const x = cx + r() * 20;
    const base = 140 + Math.sin((x / w) * Math.PI * 2) * 30 + Math.sin((x / w) * Math.PI * 6) * 14 + 14;
    const th = 70 + r() * 60;
    const tw = th * 0.45;
    trees += `<rect x="${f(x - 3)}" y="${f(base - 12)}" width="6" height="14" fill="#5d4037"/>`;
    for (let k = 0; k < 4; k++) {
      const yy = base - 10 - (k * th) / 4.4;
      const ww = tw * (1 - k * 0.2);
      trees += `<path d="M${f(x)},${f(yy - th * 0.38)} L${f(x + ww / 2)},${f(yy)} L${f(x - ww / 2)},${f(yy)} Z" fill="${k % 2 ? "#3f7a37" : "#356b30"}"/>`;
    }
  }
  return {
    key: "hillsNear", w, h,
    svg: svg(w, h, `${trees}<path d="${d}" fill="url(#hg)"/>`,
      `<linearGradient id="hg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8cc063"/><stop offset="1" stop-color="#79b04e"/></linearGradient>`),
  };
}

function ground(): Art {
  const w = 512, h = 130;
  const r = rng(5);
  let blades = "";
  for (let x = 0; x < w; x += 5) {
    const bh = 5 + r() * 9;
    blades += `<path d="M${x},14 L${f(x + 2.5)},${f(14 - bh)} L${x + 5},14 Z" fill="${r() > 0.5 ? "#8bc34a" : "#7cb342"}"/>`;
  }
  let patches = "";
  for (let i = 0; i < 14; i++) {
    const x = 30 + r() * (w - 60), y = 30 + r() * 60;
    patches += `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(20 + r() * 40)}" ry="${f(5 + r() * 8)}" fill="${r() > 0.5 ? "#9ccc65" : "#6aa83b"}" opacity=".45"/>`;
  }
  let dirtTop = `M0,108`;
  for (let x = 0; x <= w; x += 16) dirtTop += ` L${x},${f(108 + (x % 32 === 0 ? 0 : 4) + r() * 2)}`;
  dirtTop += ` L${w},108 L${w},${h} L0,${h} Z`;
  return {
    key: "ground", w, h,
    svg: svg(w, h,
      `<rect x="0" y="12" width="${w}" height="${h}" fill="url(#gg)"/>${patches}${blades}
      <path d="${dirtTop}" fill="#8d5a3b"/><rect x="0" y="122" width="${w}" height="8" fill="#6d432b"/>
      <path d="M0,108 ${Array.from({ length: 33 }, (_, i) => `L${i * 16},${i % 2 ? 114 : 106}`).join(" ")} L${w},108" fill="none" stroke="#5f9a32" stroke-width="3"/>`,
      `<linearGradient id="gg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8fc552"/><stop offset="1" stop-color="#6fae3d"/></linearGradient>`),
  };
}

function leafyTree(): Art {
  const w = 520, h = 640;
  const r = rng(11);
  const cols = ["#3c7331", "#4f8c3b", "#68a646", "#86bf57"];
  const leaves =
    foliage(r, 150, 300, 120, 16, cols) +
    foliage(r, 380, 290, 120, 16, cols) +
    foliage(r, 260, 190, 165, 26, cols) +
    foliage(r, 250, 90, 110, 14, cols);
  return {
    key: "tree", w, h,
    svg: svg(w, h,
      `<path d="M220,640 C232,560 236,470 228,380 C210,340 170,320 130,318 L134,304 C180,304 214,320 236,346 C240,300 246,260 250,240 L266,240 C266,280 264,320 262,350 C290,318 330,300 380,300 L382,314 C330,318 296,340 276,380 C268,470 280,560 300,640 Z" fill="#6d4c35"/>
      <path d="M262,350 C268,450 280,560 300,640 L280,640 C266,560 258,460 252,380 Z" fill="#5a3c28"/>
      <ellipse cx="260" cy="636" rx="90" ry="8" fill="#4e7d2e" opacity=".35"/>${leaves}`),
  };
}

function umbrellaTree(): Art {
  const w = 560, h = 560;
  const r = rng(23);
  const cols = ["#3d7432", "#4f8a3a", "#66a447", "#84bd58"];
  const leaves =
    foliage(r, 150, 190, 110, 14, cols) +
    foliage(r, 300, 140, 140, 20, cols) +
    foliage(r, 440, 200, 110, 14, cols) +
    foliage(r, 290, 240, 120, 14, cols);
  return {
    key: "tree2", w, h,
    svg: svg(w, h,
      `<path d="M262,560 C270,470 268,400 250,330 C230,290 190,262 150,250 L156,238 C200,248 240,270 262,300 C262,270 270,240 290,214 L302,222 C286,250 282,280 284,308 C310,268 360,246 420,244 L420,258 C366,262 320,290 296,340 C288,410 290,480 304,560 Z" fill="#6b4a33"/>
      <ellipse cx="282" cy="556" rx="80" ry="7" fill="#4e7d2e" opacity=".35"/>${leaves}`),
  };
}

function pine(): Art {
  return {
    key: "pine", w: 100, h: 210,
    svg: svg(100, 210,
      `<rect x="44" y="180" width="12" height="30" fill="#5d4037"/>
      <path d="M50,10 L80,70 L20,70 Z" fill="#2f6a2f"/><path d="M50,40 L88,120 L12,120 Z" fill="#357535"/>
      <path d="M50,90 L96,186 L4,186 Z" fill="#2f6a2f"/><path d="M50,10 L80,70 L50,70 Z" fill="#285c28"/>
      <path d="M50,40 L88,120 L50,120 Z" fill="#2c662c"/><path d="M50,90 L96,186 L50,186 Z" fill="#285c28"/>`),
  };
}

function island(key: string, w: number, h: number, seed: number): Art {
  const r = rng(seed);
  const gt = 26, gb = gt + h * 0.24;
  let fringe = "";
  for (let x = 14; x < w - 14; x += 9) {
    const fh = 6 + r() * 12;
    fringe += `<path d="M${x},${f(gb - 2)} L${f(x + 4.5)},${f(gb + fh)} L${x + 9},${f(gb - 2)} Z" fill="#6aa83b"/>`;
  }
  let tops = "";
  for (let x = 12; x < w - 12; x += 7) {
    const bh = 4 + r() * 8;
    tops += `<path d="M${x},${gt + 4} L${f(x + 3.5)},${f(gt + 4 - bh)} L${x + 7},${gt + 4} Z" fill="#8bc34a"/>`;
  }
  let stones = "";
  for (let i = 0; i < 8; i++) {
    const x = w * (0.2 + r() * 0.6), y = gb + 10 + r() * h * 0.35;
    stones += `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(4 + r() * 5)}" ry="${f(3 + r() * 3)}" fill="#a1887f" opacity=".8"/>`;
  }
  let flowers = "";
  const fc = ["#ce93d8", "#b39ddb", "#f8bbd0", "#fff59d"];
  for (let i = 0; i < Math.round(w / 40); i++) {
    const x = 24 + r() * (w - 48), y = gt + 8 + r() * (gb - gt - 18);
    flowers += petals(x, y, 5, 2.6, 3, fc[Math.floor(r() * fc.length)]) + `<circle cx="${f(x)}" cy="${f(y)}" r="1.8" fill="#fff"/>`;
  }
  const tip = w * (0.45 + r() * 0.1);
  return {
    key, w, h,
    svg: svg(w, h,
      `<path d="M12,${f(gb - 6)} L${w - 12},${f(gb - 6)} C${w - 20},${f(h * 0.62)} ${f(w * 0.66)},${f(h * 0.82)} ${f(tip + 12)},${h - 4} L${f(tip - 6)},${h - 2} C${f(w * 0.3)},${f(h * 0.8)} 26,${f(h * 0.62)} 12,${f(gb - 6)} Z" fill="url(#dirt)"/>
      <path d="M${f(w * 0.62)},${f(gb)} C${w - 30},${f(h * 0.55)} ${f(w * 0.66)},${f(h * 0.8)} ${f(tip + 12)},${h - 4} L${f(tip + 2)},${h - 6} C${f(w * 0.6)},${f(h * 0.7)} ${f(w * 0.66)},${f(h * 0.5)} ${f(w * 0.62)},${f(gb)} Z" fill="#6d432b" opacity=".5"/>
      ${stones}
      <rect x="8" y="${gt}" width="${w - 16}" height="${f(gb - gt)}" rx="${f((gb - gt) / 2)}" fill="url(#gr)"/>
      ${fringe}${tops}${flowers}
      <ellipse cx="${f(w * 0.35)}" cy="${gt + 9}" rx="${f(w * 0.18)}" ry="4" fill="#b5e07a" opacity=".6"/>`,
      `<linearGradient id="dirt" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a0673f"/><stop offset="1" stop-color="#7a4a2e"/></linearGradient>
       <linearGradient id="gr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9bd05a"/><stop offset="1" stop-color="#6aa83b"/></linearGradient>`),
  };
}

function pond(): Art {
  const w = 460, h = 130;
  return {
    key: "pond", w, h,
    svg: svg(w, h,
      `<ellipse cx="230" cy="70" rx="226" ry="56" fill="#a5d6a7"/>
      <ellipse cx="230" cy="70" rx="214" ry="48" fill="url(#pw)" stroke="#b3e5fc" stroke-width="4"/>
      <path d="M90,60 q30,-8 60,0" stroke="#e1f5fe" stroke-width="4" fill="none" stroke-linecap="round" opacity=".8"/>
      <path d="M260,86 q30,-8 60,0" stroke="#e1f5fe" stroke-width="4" fill="none" stroke-linecap="round" opacity=".7"/>
      <path d="M120,84 a18,10 0 1,0 20,-6 l-10,6 z" fill="#66bb6a" stroke="#388e3c" stroke-width="1.5"/>
      <path d="M330,58 a20,11 0 1,0 22,-6 l-11,6 z" fill="#66bb6a" stroke="#388e3c" stroke-width="1.5"/>
      ${petals(346, 52, 6, 5, 6, "#f48fb1", "#ec407a")}<circle cx="346" cy="52" r="4" fill="#fff176"/>
      <g stroke="#2e7d32" stroke-width="4" stroke-linecap="round"><path d="M24,74 L18,20"/><path d="M34,76 L36,12"/><path d="M440,74 L446,24"/><path d="M430,76 L426,30"/></g>
      <g fill="#795548"><rect x="13" y="20" width="9" height="24" rx="4"/><rect x="31" y="12" width="9" height="26" rx="4"/><rect x="441" y="24" width="9" height="24" rx="4"/></g>`,
      `<radialGradient id="pw" cx=".45" cy=".35" r=".75"><stop offset="0" stop-color="#81d4fa"/><stop offset="1" stop-color="#0288d1"/></radialGradient>`),
  };
}

// ---------------- Flowers & bushes ----------------

const FLOWER_COLORS: Record<string, [string, string]> = {
  red: ["#e53935", "#ffeb3b"],
  orange: ["#fb8c00", "#fff59d"],
  yellow: ["#fdd835", "#ff8f00"],
  blue: ["#42a5f5", "#fff59d"],
  purple: ["#ab47bc", "#fff59d"],
  pink: ["#f06292", "#fff9c4"],
  white: ["#fafafa", "#fbc02d"],
};
export const FLOWER_COLOR_NAMES = Object.keys(FLOWER_COLORS) as ColorName[];

function smallFlower(color: string): Art {
  const [p, c] = FLOWER_COLORS[color];
  return {
    key: `f_${color}`, w: 30, h: 30,
    svg: svg(30, 30, `${petals(15, 15, 5, 5.4, 6.4, p, "rgba(0,0,0,.12)", -Math.PI / 2)}<circle cx="15" cy="15" r="4" fill="${c}"/>`),
  };
}

function bloom(color: string): Art {
  const [p, c] = FLOWER_COLORS[color];
  return {
    key: `bloom_${color}`, w: 60, h: 96,
    svg: svg(60, 96,
      `<path d="M30,96 C30,80 31,60 30,36" stroke="#43a047" stroke-width="4" fill="none"/>
      <path d="M30,74 C16,70 10,60 8,52 C20,54 28,62 30,74 Z" fill="#66bb6a"/>
      <path d="M31,64 C44,60 50,50 52,42 C40,44 33,52 31,64 Z" fill="#4caf50"/>
      ${petals(30, 28, 6, 10, 12, p, "rgba(0,0,0,.15)", -Math.PI / 2)}
      <circle cx="30" cy="28" r="8" fill="${c}"/><circle cx="27" cy="25" r="2.5" fill="#fff" opacity=".7"/>`),
  };
}

function sunflower(): Art {
  let ps = "";
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    ps += `<ellipse cx="${f(32 + Math.cos(a) * 15)}" cy="${f(30 + Math.sin(a) * 15)}" rx="9" ry="4.5" transform="rotate(${f((a * 180) / Math.PI)} ${f(32 + Math.cos(a) * 15)} ${f(30 + Math.sin(a) * 15)})" fill="#ffca28" stroke="#f9a825" stroke-width="1"/>`;
  }
  return {
    key: "sunflower", w: 64, h: 130,
    svg: svg(64, 130,
      `<path d="M32,130 C33,100 31,70 32,40" stroke="#388e3c" stroke-width="5" fill="none"/>
      <path d="M32,96 C18,90 10,80 8,70 C22,72 30,82 32,96 Z" fill="#4caf50"/><path d="M33,82 C46,78 54,68 56,58 C42,60 35,70 33,82 Z" fill="#66bb6a"/>
      ${ps}<circle cx="32" cy="30" r="11" fill="#6d4c41"/><circle cx="29" cy="27" r="3" fill="#8d6e63"/>`),
  };
}

function daisy(): Art {
  let ps = "";
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const x = 35 + Math.cos(a) * 15, y = 30 + Math.sin(a) * 15;
    ps += `<ellipse cx="${f(x)}" cy="${f(y)}" rx="13" ry="5.5" transform="rotate(${f((a * 180) / Math.PI)} ${f(x)} ${f(y)})" fill="#f5fbff" stroke="#b3d4ea" stroke-width="1.2"/>`;
  }
  return {
    key: "daisy", w: 70, h: 90,
    svg: svg(70, 90,
      `<path d="M18,88 C10,70 22,62 30,70 C28,78 24,84 18,88 Z" fill="#4caf50"/><path d="M50,88 C60,72 48,62 40,70 C42,78 46,84 50,88 Z" fill="#388e3c"/>
      ${ps}<circle cx="35" cy="30" r="8" fill="#fbc02d"/><circle cx="33" cy="28" r="2.5" fill="#fff59d"/>`),
  };
}

function hibiscus(): Art {
  return {
    key: "hibiscus", w: 76, h: 84,
    svg: svg(76, 84,
      `<path d="M14,84 C6,66 20,60 30,66 C28,76 22,80 14,84 Z" fill="#43a047"/><path d="M60,84 C70,68 56,58 46,66 C48,76 54,80 60,84 Z" fill="#2e7d32"/>
      ${petals(38, 36, 5, 15, 15, "#fce4ec", "#f48fb1", -Math.PI / 2)}
      <circle cx="38" cy="36" r="12" fill="#e91e63" opacity=".85"/><circle cx="38" cy="36" r="5" fill="#880e4f"/>
      <path d="M38,36 L48,22" stroke="#fdd835" stroke-width="3" stroke-linecap="round"/>`),
  };
}

function roseBush(key: string, roses: [string, string][], seed: number): Art {
  const r = rng(seed);
  const w = 240, h = 220;
  const leaves = foliage(r, 120, 130, 100, 22, ["#2f5f2a", "#3e7a34", "#4f8f3e"]);
  let fl = "";
  const spots = [[70, 90], [120, 60], [170, 85], [95, 135], [150, 140], [55, 160], [190, 150], [125, 105]];
  spots.forEach(([x, y], i) => {
    const [b, d] = roses[i % roses.length];
    fl += rose(x + (r() - 0.5) * 10, y + (r() - 0.5) * 10, 20 + r() * 6, b, d);
  });
  return {
    key, w, h,
    svg: svg(w, h, `<g stroke="#4e7d2e" stroke-width="5"><path d="M100,220 L96,170"/><path d="M140,220 L146,170"/></g>${leaves}${fl}`),
  };
}

function tulipBush(): Art {
  const r = rng(41);
  let out = "";
  for (let i = 0; i < 9; i++) {
    const x = 30 + i * 20 + (r() - 0.5) * 8;
    const top = 30 + r() * 50;
    out += `<path d="M${f(x)},170 C${f(x - 2)},130 ${f(x + 2)},${top + 40} ${f(x)},${f(top + 18)}" stroke="#4e8a3a" stroke-width="4" fill="none"/>`;
    out += `<path d="M${f(x)},160 C${f(x - 22)},140 ${f(x - 20)},110 ${f(x - 14)},100 C${f(x - 6)},120 ${f(x)},140 ${f(x)},160 Z" fill="#5a9a42"/>`;
    out += `<path d="M${f(x - 11)},${f(top + 4)} L${f(x - 11)},${f(top + 18)} C${f(x - 11)},${f(top + 28)} ${f(x + 11)},${f(top + 28)} ${f(x + 11)},${f(top + 18)} L${f(x + 11)},${f(top + 4)} L${f(x + 5)},${f(top + 12)} L${f(x)},${f(top)} L${f(x - 5)},${f(top + 12)} Z" fill="url(#t)" stroke="#e65100" stroke-width="1"/>`;
  }
  return {
    key: "tulipBush", w: 220, h: 170,
    svg: svg(220, 170, out, `<linearGradient id="t" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff7043"/><stop offset=".5" stop-color="#ffb300"/><stop offset="1" stop-color="#ffd54f"/></linearGradient>`),
  };
}

function pinkBush(): Art {
  const r = rng(57);
  const w = 250, h = 150;
  const leaves = foliage(r, 125, 92, 105, 26, ["#24481f", "#2f5c29", "#3d7134"]);
  let fl = "";
  for (let i = 0; i < 16; i++) {
    const a = r() * Math.PI * 2, d = Math.sqrt(r()) * 85;
    const x = 125 + Math.cos(a) * d * 1.1, y = 88 + Math.sin(a) * d * 0.55;
    fl += petals(x, y, 5, 4.5, 5, "#f48fb1", "#d81b60", r()) + `<circle cx="${f(x)}" cy="${f(y)}" r="2.6" fill="#ad1457"/>`;
  }
  return { key: "pinkBush", w, h, svg: svg(w, h, leaves + fl) };
}

// ---------------- Creatures ----------------

function butterfly(key: string, a: string, b: string): Art {
  return {
    key, w: 72, h: 60,
    svg: svg(72, 60,
      `<g stroke="#263238" stroke-width="1.5">
        <path d="M36,28 C26,2 4,2 6,18 C8,32 24,34 36,30 Z" fill="url(#w)"/>
        <path d="M36,28 C46,2 68,2 66,18 C64,32 48,34 36,30 Z" fill="url(#w)"/>
        <path d="M36,31 C24,34 12,46 20,54 C28,58 34,46 36,34 Z" fill="${b}"/>
        <path d="M36,31 C48,34 60,46 52,54 C44,58 38,46 36,34 Z" fill="${b}"/>
      </g>
      <circle cx="18" cy="16" r="3.5" fill="#fff" opacity=".85"/><circle cx="54" cy="16" r="3.5" fill="#fff" opacity=".85"/>
      <ellipse cx="36" cy="32" rx="3.2" ry="13" fill="#37474f"/>
      <path d="M35,20 Q30,8 26,6 M37,20 Q42,8 46,6" stroke="#37474f" stroke-width="1.6" fill="none" stroke-linecap="round"/>`,
      `<linearGradient id="w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`),
  };
}

const eye = (x: number, y: number, r = 3.4) =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="#2d2420"/><circle cx="${x + r * 0.35}" cy="${y - r * 0.35}" r="${r * 0.35}" fill="#fff"/>`;

function goat(): Art {
  return {
    key: "goat", w: 180, h: 160,
    svg: svg(180, 160,
      `<path d="M38,72 L22,52 L44,64 Z" fill="#e8e2d6" stroke="#bdb4a3" stroke-width="2" stroke-linejoin="round"/>
      <g fill="#ebe5d8" stroke="#bdb4a3" stroke-width="2"><rect x="48" y="96" width="13" height="50" rx="5"/><rect x="66" y="98" width="13" height="48" rx="5"/>
      <rect x="108" y="98" width="13" height="48" rx="5"/><rect x="124" y="96" width="13" height="50" rx="5"/></g>
      <g fill="#5d4037"><rect x="48" y="140" width="13" height="10" rx="3"/><rect x="66" y="140" width="13" height="10" rx="3"/><rect x="108" y="140" width="13" height="10" rx="3"/><rect x="124" y="140" width="13" height="10" rx="3"/></g>
      <ellipse cx="92" cy="86" rx="58" ry="32" fill="#f7f3ea" stroke="#bdb4a3" stroke-width="2.5"/>
      <ellipse cx="74" cy="78" rx="20" ry="12" fill="#d8c3a0" opacity=".75"/>
      <path d="M116,98 C120,76 130,56 144,38 L160,50 C152,66 148,82 148,98 Z" fill="#f7f3ea" stroke="#bdb4a3" stroke-width="2.5" stroke-linejoin="round"/>
      <ellipse cx="132" cy="88" rx="16" ry="14" fill="#f7f3ea"/>
      <path d="M144,30 C138,16 128,8 118,10" stroke="#a1887f" stroke-width="7" fill="none" stroke-linecap="round"/>
      <path d="M152,28 C150,14 142,4 132,4" stroke="#8d6e63" stroke-width="6" fill="none" stroke-linecap="round"/>
      <ellipse cx="152" cy="42" rx="19" ry="15" fill="#f7f3ea" stroke="#bdb4a3" stroke-width="2.5"/>
      <ellipse cx="166" cy="52" rx="11" ry="9" fill="#efe4d2" stroke="#bdb4a3" stroke-width="2"/>
      <ellipse cx="132" cy="44" rx="14" ry="5.5" transform="rotate(-24 132 44)" fill="#e6dccb" stroke="#bdb4a3" stroke-width="2"/>
      <path d="M156,60 L160,80 L166,60 Z" fill="#e0d6c4" stroke="#bdb4a3" stroke-width="1.5" stroke-linejoin="round"/>
      ${eye(155, 38)}<circle cx="171" cy="50" r="2" fill="#5d4037"/>
      <path d="M163,57 q4,3 8,0" stroke="#5d4037" stroke-width="2" fill="none" stroke-linecap="round"/>
      <circle cx="160" cy="48" r="3.5" fill="#f8bbd0" opacity=".7"/>`),
  };
}

function chicken(): Art {
  return {
    key: "chicken", w: 120, h: 130,
    svg: svg(120, 130,
      `<g stroke="#ff8f00" stroke-width="4" stroke-linecap="round" fill="none"><path d="M52,100 L50,122 L42,126 M50,122 L56,127"/><path d="M68,100 L70,122 L62,126 M70,122 L77,127"/></g>
      <path d="M34,74 C18,66 10,44 14,26 C22,38 26,40 30,40 C26,30 28,20 34,14 C38,30 44,40 48,54 Z" fill="#f4f4f4" stroke="#cfd8dc" stroke-width="2"/>
      <path d="M14,26 C16,30 18,33 22,36 M34,14 C33,20 32,25 32,30" stroke="#546e7a" stroke-width="4" fill="none" stroke-linecap="round"/>
      <ellipse cx="60" cy="80" rx="38" ry="28" fill="#fafafa" stroke="#cfd8dc" stroke-width="2"/>
      <path d="M44,74 C52,92 72,96 80,84 C72,82 58,80 44,74 Z" fill="#eceff1" stroke="#cfd8dc" stroke-width="1.5"/>
      <path d="M76,72 C76,58 78,46 86,40" stroke="#fafafa" stroke-width="20" fill="none" stroke-linecap="round"/>
      <circle cx="88" cy="40" r="16" fill="#fafafa" stroke="#cfd8dc" stroke-width="2"/>
      <g fill="#e53935"><circle cx="82" cy="24" r="6"/><circle cx="90" cy="22" r="6.5"/><circle cx="98" cy="26" r="5.5"/></g>
      <path d="M101,38 L114,43 L101,48 Z" fill="#ffb300" stroke="#f57c00" stroke-width="1.5" stroke-linejoin="round"/>
      <ellipse cx="100" cy="54" rx="4" ry="7" fill="#e53935"/>${eye(92, 36, 3)}`),
  };
}

function cow(): Art {
  return {
    key: "cow", w: 210, h: 165,
    svg: svg(210, 165,
      `<path d="M28,74 C18,90 16,110 20,126" stroke="#bdbdbd" stroke-width="4" fill="none"/><ellipse cx="20" cy="130" rx="6" ry="9" fill="#424242"/>
      <g fill="#fafafa" stroke="#bdbdbd" stroke-width="2"><rect x="46" y="100" width="16" height="52" rx="6"/><rect x="66" y="102" width="16" height="50" rx="6"/><rect x="122" y="102" width="16" height="50" rx="6"/><rect x="142" y="100" width="16" height="52" rx="6"/></g>
      <g fill="#4e342e"><rect x="46" y="146" width="16" height="10" rx="3"/><rect x="66" y="146" width="16" height="10" rx="3"/><rect x="122" y="146" width="16" height="10" rx="3"/><rect x="142" y="146" width="16" height="10" rx="3"/></g>
      <ellipse cx="100" cy="84" rx="72" ry="38" fill="#fafafa" stroke="#bdbdbd" stroke-width="2.5"/>
      <g clip-path="url(#body)" fill="#2b2b2b"><path d="M54,50 C74,54 80,74 66,86 C52,94 34,84 32,70 Z"/><path d="M110,60 C130,52 150,66 146,84 C140,100 116,98 108,84 Z"/><ellipse cx="90" cy="118" rx="18" ry="8"/></g>
      <ellipse cx="96" cy="118" rx="12" ry="6" fill="#f8bbd0"/>
      <path d="M160,40 C154,30 150,26 144,26" stroke="#e0d4b8" stroke-width="6" fill="none" stroke-linecap="round"/>
      <path d="M186,40 C192,30 196,26 202,26" stroke="#e0d4b8" stroke-width="6" fill="none" stroke-linecap="round"/>
      <ellipse cx="150" cy="56" rx="14" ry="7" transform="rotate(-20 150 56)" fill="#2b2b2b"/><ellipse cx="196" cy="56" rx="14" ry="7" transform="rotate(20 196 56)" fill="#2b2b2b"/>
      <ellipse cx="173" cy="70" rx="25" ry="30" fill="#fafafa" stroke="#bdbdbd" stroke-width="2.5"/>
      <path d="M150,58 C160,44 172,46 170,66 C162,70 154,68 150,58 Z" fill="#2b2b2b"/>
      <ellipse cx="173" cy="92" rx="21" ry="14" fill="#f8bbd0" stroke="#e8a0b4" stroke-width="2"/>
      <ellipse cx="166" cy="92" rx="3" ry="4" fill="#c2185b"/><ellipse cx="180" cy="92" rx="3" ry="4" fill="#c2185b"/>
      ${eye(163, 66, 3.8)}${eye(184, 66, 3.8)}`,
      `<clipPath id="body"><ellipse cx="100" cy="84" rx="71" ry="37"/></clipPath>`),
  };
}

function sheep(): Art {
  const r = rng(91);
  let wool = "";
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2;
    wool += `<circle cx="${f(82 + Math.cos(a) * 50)}" cy="${f(74 + Math.sin(a) * 28)}" r="${f(15 + r() * 6)}" fill="#fbf8f1" stroke="#e3dccd" stroke-width="2"/>`;
  }
  return {
    key: "sheep", w: 180, h: 145,
    svg: svg(180, 145,
      `<g fill="#3e3e3e"><rect x="50" y="96" width="11" height="42" rx="5"/><rect x="66" y="98" width="11" height="40" rx="5"/><rect x="102" y="98" width="11" height="40" rx="5"/><rect x="116" y="96" width="11" height="42" rx="5"/></g>
      ${wool}<ellipse cx="82" cy="74" rx="52" ry="30" fill="#fbf8f1"/>
      <ellipse cx="60" cy="64" rx="16" ry="8" fill="#fff" opacity=".9"/>
      <ellipse cx="136" cy="58" rx="12" ry="6" transform="rotate(-30 136 58)" fill="#454545"/>
      <ellipse cx="150" cy="66" rx="19" ry="23" fill="#4a4a4a"/>
      <g fill="#fbf8f1" stroke="#e3dccd" stroke-width="1.5"><circle cx="142" cy="44" r="9"/><circle cx="154" cy="42" r="9"/><circle cx="148" cy="36" r="8"/></g>
      <circle cx="156" cy="62" r="5" fill="#fff"/>${eye(157, 62, 3)}<ellipse cx="160" cy="80" rx="5" ry="3" fill="#2f2f2f"/>
      <circle cx="162" cy="72" r="3" fill="#f8bbd0" opacity=".6"/>`),
  };
}

function duck(): Art {
  return {
    key: "duck", w: 130, h: 100,
    svg: svg(130, 100,
      `<path d="M14,60 L4,44 L26,52 Z" fill="#ffca28" stroke="#f9a825" stroke-width="2" stroke-linejoin="round"/>
      <ellipse cx="56" cy="64" rx="46" ry="26" fill="#ffd54f" stroke="#f9a825" stroke-width="2.5"/>
      <path d="M32,58 C42,48 66,48 76,60 C66,74 42,74 32,58 Z" fill="#ffca28" stroke="#f9a825" stroke-width="2"/>
      <circle cx="92" cy="34" r="20" fill="#ffd54f" stroke="#f9a825" stroke-width="2.5"/>
      <path d="M86,54 C88,46 90,44 92,52" fill="#ffd54f"/>
      <path d="M106,36 C118,34 126,38 124,44 C116,48 108,46 104,44 Z" fill="#ff8f00" stroke="#e65100" stroke-width="1.5"/>
      ${eye(96, 30, 3.2)}<circle cx="100" cy="40" r="3.5" fill="#ffab91" opacity=".6"/>
      <path d="M8,86 q14,-8 28,0 t28,0 t28,0 t28,0" stroke="#b3e5fc" stroke-width="4" fill="none" stroke-linecap="round"/>`),
  };
}

function bunny(): Art {
  return {
    key: "bunny", w: 115, h: 125,
    svg: svg(115, 125,
      `<circle cx="18" cy="92" r="11" fill="#fff" stroke="#e0e0e0" stroke-width="2"/>
      <ellipse cx="50" cy="88" rx="36" ry="30" fill="#c8b6aa" stroke="#a1887f" stroke-width="2"/>
      <ellipse cx="72" cy="22" rx="8" ry="24" transform="rotate(-10 72 22)" fill="#c8b6aa" stroke="#a1887f" stroke-width="2"/>
      <ellipse cx="72" cy="22" rx="3.5" ry="17" transform="rotate(-10 72 22)" fill="#f8bbd0"/>
      <ellipse cx="88" cy="22" rx="8" ry="24" transform="rotate(12 88 22)" fill="#c8b6aa" stroke="#a1887f" stroke-width="2"/>
      <ellipse cx="88" cy="22" rx="3.5" ry="17" transform="rotate(12 88 22)" fill="#f8bbd0"/>
      <circle cx="80" cy="56" r="22" fill="#c8b6aa" stroke="#a1887f" stroke-width="2"/>
      <ellipse cx="88" cy="66" rx="10" ry="7" fill="#efe7e1"/>
      ${eye(88, 52, 3.6)}<ellipse cx="99" cy="61" rx="3.5" ry="2.6" fill="#ec407a"/>
      <path d="M98,64 L112,62 M98,66 L112,70" stroke="#8d6e63" stroke-width="1.2"/>
      <circle cx="80" cy="64" r="4" fill="#f8bbd0" opacity=".7"/>
      <ellipse cx="76" cy="112" rx="12" ry="7" fill="#d7ccc8" stroke="#a1887f" stroke-width="2"/>
      <ellipse cx="40" cy="114" rx="16" ry="7" fill="#d7ccc8" stroke="#a1887f" stroke-width="2"/>`),
  };
}

function frog(): Art {
  return {
    key: "frog", w: 104, h: 82,
    svg: svg(104, 82,
      `<ellipse cx="22" cy="66" rx="18" ry="10" fill="#43a047"/><ellipse cx="82" cy="66" rx="18" ry="10" fill="#43a047"/>
      <ellipse cx="52" cy="54" rx="36" ry="24" fill="#66bb6a" stroke="#388e3c" stroke-width="2"/>
      <ellipse cx="52" cy="62" rx="22" ry="13" fill="#c5e1a5"/>
      <circle cx="36" cy="28" r="13" fill="#66bb6a" stroke="#388e3c" stroke-width="2"/><circle cx="68" cy="28" r="13" fill="#66bb6a" stroke="#388e3c" stroke-width="2"/>
      <circle cx="36" cy="28" r="8" fill="#fff"/><circle cx="68" cy="28" r="8" fill="#fff"/>${eye(38, 29, 4.2)}${eye(70, 29, 4.2)}
      <path d="M36,50 q16,12 32,0" stroke="#1b5e20" stroke-width="3" fill="none" stroke-linecap="round"/>
      <circle cx="30" cy="48" r="4" fill="#f48fb1" opacity=".6"/><circle cx="74" cy="48" r="4" fill="#f48fb1" opacity=".6"/>`),
  };
}

function hero(frame: "a" | "b" | "jump"): Art {
  const skin = "#e8b48c", skinD = "#c98f68";
  const legs =
    frame === "a"
      ? `<path d="M42,112 L34,136" /><path d="M58,112 L68,136" />`
      : frame === "b"
        ? `<path d="M43,112 L42,138" /><path d="M57,112 L58,138" />`
        : `<path d="M42,112 L30,124 L38,134" /><path d="M58,112 L70,122 L64,134" />`;
  const shoes =
    frame === "a"
      ? `<ellipse cx="32" cy="139" rx="9" ry="5.5"/><ellipse cx="72" cy="139" rx="9" ry="5.5"/>`
      : frame === "b"
        ? `<ellipse cx="42" cy="141" rx="9" ry="5.5"/><ellipse cx="62" cy="141" rx="9" ry="5.5"/>`
        : `<ellipse cx="40" cy="136" rx="8" ry="5"/><ellipse cx="66" cy="136" rx="8" ry="5"/>`;
  const arms =
    frame === "jump"
      ? `<path d="M30,76 L16,54"/><path d="M70,76 L86,54"/>`
      : frame === "a"
        ? `<path d="M30,78 L20,100"/><path d="M70,78 L82,98"/>`
        : `<path d="M30,78 L24,102"/><path d="M70,78 L76,102"/>`;
  const hands =
    frame === "jump"
      ? `<circle cx="15" cy="51" r="6"/><circle cx="87" cy="51" r="6"/>`
      : frame === "a"
        ? `<circle cx="19" cy="102" r="6"/><circle cx="83" cy="100" r="6"/>`
        : `<circle cx="23" cy="104" r="6"/><circle cx="77" cy="104" r="6"/>`;
  return {
    key: `hero_${frame}`, w: 100, h: 150,
    svg: svg(100, 150,
      `<g stroke="#3949ab" stroke-width="13" stroke-linecap="round" fill="none">${legs}</g>
      <g fill="#e53935" stroke="#b71c1c" stroke-width="1.5">${shoes}</g>
      <rect x="32" y="96" width="36" height="20" rx="8" fill="#3f51b5"/>
      <g stroke="${skin}" stroke-width="10" stroke-linecap="round" fill="none">${arms}</g>
      <g fill="${skin}">${hands}</g>
      <rect x="27" y="66" width="46" height="40" rx="15" fill="#ffca28" stroke="#f9a825" stroke-width="2"/>
      <path d="M50,76 l3,7 7,0 -5.5,4.5 2,7 -6.5,-4 -6.5,4 2,-7 -5.5,-4.5 7,0 z" fill="#22b573"/>
      <circle cx="50" cy="40" r="27" fill="${skin}"/>
      <circle cx="25" cy="44" r="6" fill="${skin}" stroke="${skinD}" stroke-width="1.5"/>
      <path d="M24,38 C22,18 38,10 52,12 C66,13 76,22 76,34 C66,30 50,30 40,28 C34,32 28,36 24,38 Z" fill="#4e342e"/>
      <path d="M24,30 C24,10 76,6 78,28 C66,22 40,22 24,30 Z" fill="#22b573" stroke="#178a57" stroke-width="2"/>
      <path d="M70,24 C82,22 94,24 96,30 C88,32 78,32 70,30 Z" fill="#178a57"/>
      <circle cx="51" cy="10" r="4" fill="#ffca28"/>
      <ellipse cx="48" cy="43" rx="3.6" ry="4.6" fill="#2d2420"/><ellipse cx="64" cy="43" rx="3.6" ry="4.6" fill="#2d2420"/>
      <circle cx="49.5" cy="41.5" r="1.4" fill="#fff"/><circle cx="65.5" cy="41.5" r="1.4" fill="#fff"/>
      <circle cx="42" cy="53" r="5" fill="#ff8a80" opacity=".45"/><circle cx="70" cy="52" r="5" fill="#ff8a80" opacity=".45"/>
      <path d="M50,55 q7,${frame === "jump" ? 9 : 6} 14,0" stroke="#8d4a2f" stroke-width="3" fill="${frame === "jump" ? "#fff" : "none"}" stroke-linecap="round"/>`),
  };
}

/** The girl explorer for older players: brown hair in a high ponytail, big brown eyes and a lavender sweater. */
function girl(frame: "a" | "b" | "jump"): Art {
  const skin = "#dca27c", skinD = "#b97a55", hair = "#5b3722", hairD = "#3e2415", sweater = "#b8a9e3", sweaterD = "#8f7fc9";
  const legs =
    frame === "a"
      ? `<path d="M43,114 L35,136" /><path d="M57,114 L67,136" />`
      : frame === "b"
        ? `<path d="M44,114 L43,138" /><path d="M56,114 L57,138" />`
        : `<path d="M43,114 L31,124 L39,134" /><path d="M57,114 L69,122 L63,134" />`;
  const shoes =
    frame === "a"
      ? `<ellipse cx="33" cy="139" rx="8.5" ry="5.5"/><ellipse cx="71" cy="139" rx="8.5" ry="5.5"/>`
      : frame === "b"
        ? `<ellipse cx="42" cy="141" rx="8.5" ry="5.5"/><ellipse cx="60" cy="141" rx="8.5" ry="5.5"/>`
        : `<ellipse cx="41" cy="136" rx="8" ry="5"/><ellipse cx="65" cy="136" rx="8" ry="5"/>`;
  const arms =
    frame === "jump"
      ? `<path d="M31,76 L17,54"/><path d="M69,76 L85,54"/>`
      : frame === "a"
        ? `<path d="M31,78 L21,99"/><path d="M69,78 L81,97"/>`
        : `<path d="M31,78 L25,101"/><path d="M69,78 L75,101"/>`;
  const hands =
    frame === "jump"
      ? `<circle cx="15" cy="51" r="5.5"/><circle cx="87" cy="51" r="5.5"/>`
      : frame === "a"
        ? `<circle cx="19" cy="102" r="5.5"/><circle cx="83" cy="100" r="5.5"/>`
        : `<circle cx="24" cy="104" r="5.5"/><circle cx="76" cy="104" r="5.5"/>`;
  // One high ponytail behind the head, tied with a pink scrunchie. It swings a little as she walks and flies up when she jumps.
  const tail =
    frame === "jump"
      ? "M68,16 C81,6 93,8 93,18 C93,27 86,29 83,25 C86,22 86,16 80,17 C76,18 72,20 70,22 Z"
      : frame === "a"
        ? "M68,16 C86,10 98,24 94,44 C92,58 84,66 80,62 C86,52 86,36 78,28 C75,25 72,22 70,22 Z"
        : "M68,16 C84,12 94,28 90,48 C88,62 80,70 76,66 C82,56 82,40 76,30 C73,26 71,23 69,22 Z";
  const ponytail = `<path d="${tail}" fill="${hair}" stroke="${hairD}" stroke-width="1.4" stroke-linejoin="round"/>
      <path d="${frame === "jump" ? "M76,14 C83,10 88,12 90,17" : "M76,22 C84,26 88,36 86,48"}" stroke="${hairD}" stroke-width="1.2" fill="none" stroke-linecap="round" opacity=".7"/>
      <ellipse cx="69" cy="18" rx="5" ry="6.5" fill="#f06292" stroke="#c2185b" stroke-width="1.3" transform="rotate(-30 69 18)"/>`;
  const mouth = frame === "jump"
    ? `<path d="M42,55 q8,11 16,0 Z" fill="#a33b3b" stroke="#7a2b2b" stroke-width="1.5" stroke-linejoin="round"/><path d="M43.5,55.5 h13 l-1,2.6 h-11 Z" fill="#fff"/>`
    : `<path d="M42,54.5 q8,8 16,0 Z" fill="#a33b3b" stroke="#7a2b2b" stroke-width="1.5" stroke-linejoin="round"/><path d="M43.5,55 h13 l-1,2.2 h-11 Z" fill="#fff"/>`;
  const eye = (cx: number, side: number) => `
      <ellipse cx="${cx}" cy="43" rx="5.2" ry="5.8" fill="#fff"/>
      <circle cx="${cx + 0.4}" cy="43.6" r="4" fill="#8d5524"/><circle cx="${cx + 0.4}" cy="43.8" r="2.4" fill="#1d120b"/>
      <circle cx="${cx + 1.8}" cy="42" r="1.3" fill="#fff"/>
      <path d="M${cx - 5.4},41 Q${cx},36.6 ${cx + 5.4},41" stroke="#2a1a10" stroke-width="1.3" fill="none" stroke-linecap="round"/>
      <path d="M${cx + side * 5},40.4 l${side * 2.2},-1.8" stroke="#2a1a10" stroke-width="1.2" stroke-linecap="round"/>`;
  return {
    key: `girl_${frame}`, w: 100, h: 150,
    svg: svg(100, 150,
      `<g stroke="#5c6bc0" stroke-width="12" stroke-linecap="round" fill="none">${legs}</g>
      <g fill="#f06292" stroke="#c2185b" stroke-width="1.5">${shoes}</g>
      <rect x="33" y="98" width="34" height="19" rx="8" fill="#5c6bc0"/>
      <g stroke="${sweater}" stroke-width="11" stroke-linecap="round" fill="none">${arms}</g>
      <g fill="${skin}">${hands}</g>
      <rect x="27" y="66" width="46" height="42" rx="15" fill="${sweater}" stroke="${sweaterD}" stroke-width="2"/>
      <path d="M41,67 q9,6 18,0" stroke="${sweaterD}" stroke-width="2.4" fill="none" stroke-linecap="round"/>
      ${ponytail}
      <circle cx="50" cy="40" r="26" fill="${skin}"/>
      <circle cx="24.5" cy="45" r="5.5" fill="${skin}" stroke="${skinD}" stroke-width="1.4"/>
      <circle cx="75.5" cy="45" r="5.5" fill="${skin}" stroke="${skinD}" stroke-width="1.4"/>
      <path d="M23,42 C19,15 35,8 50,9 C65,8 81,15 77,42 C75,30 66,21 50,21 C34,21 25,30 23,42 Z" fill="${hair}" stroke="${hairD}" stroke-width="1.4"/>
      <path d="M27,26 q6,-6 12,-8 M33,21 q5,-4 11,-5 M73,26 q-6,-6 -12,-8 M67,21 q-5,-4 -11,-5" stroke="${hairD}" stroke-width="1.3" fill="none" stroke-linecap="round"/>
      <path d="M25,38 q-2,4 0,7" stroke="${hair}" stroke-width="1.6" fill="none" stroke-linecap="round"/>
      <path d="M36.5,33 q4.5,-2.6 9,-1.2 M54.5,31.8 q4.5,-1.4 9,1.2" stroke="#5b3722" stroke-width="1.8" fill="none" stroke-linecap="round"/>
      ${eye(41, -1)}${eye(59, 1)}
      <path d="M47,50 q3,2.4 6,0" stroke="${skinD}" stroke-width="2" fill="none" stroke-linecap="round"/>
      <circle cx="35" cy="52" r="4.6" fill="#ff8a80" opacity=".4"/><circle cx="65" cy="52" r="4.6" fill="#ff8a80" opacity=".4"/>
      ${mouth}`),
  };
}

// ---------------- Treats ----------------

function star(): Art {
  return {
    key: "star", w: 70, h: 70,
    svg: svg(70, 70,
      `<path d="M35,4 L44,25 L67,27 L49,42 L55,65 L35,52 L15,65 L21,42 L3,27 L26,25 Z" fill="url(#s)" stroke="#f9a825" stroke-width="3" stroke-linejoin="round"/>
      <path d="M35,12 L41,27 L30,24 Z" fill="#fff" opacity=".6"/>
      <circle cx="29" cy="36" r="3" fill="#6d4c00"/><circle cx="41" cy="36" r="3" fill="#6d4c00"/>
      <path d="M30,43 q5,5 10,0" stroke="#6d4c00" stroke-width="2.5" fill="none" stroke-linecap="round"/>`,
      `<radialGradient id="s" cx=".4" cy=".35" r=".7"><stop offset="0" stop-color="#fffde7"/><stop offset=".6" stop-color="#ffe082"/><stop offset="1" stop-color="#ffc107"/></radialGradient>`),
  };
}

function bubble(): Art {
  return {
    key: "bubble", w: 130, h: 130,
    svg: svg(130, 130,
      `<circle cx="65" cy="65" r="60" fill="url(#b)" stroke="#ffffff" stroke-width="4" stroke-opacity=".9"/>
      <circle cx="65" cy="65" r="56" fill="none" stroke="url(#rim)" stroke-width="6" opacity=".55"/>
      <ellipse cx="42" cy="36" rx="18" ry="10" transform="rotate(-35 42 36)" fill="#fff" opacity=".85"/>
      <circle cx="96" cy="94" r="6" fill="#fff" opacity=".5"/>`,
      `<radialGradient id="b" cx=".4" cy=".35" r=".75"><stop offset="0" stop-color="#ffffff" stop-opacity=".55"/><stop offset=".7" stop-color="#b3e5fc" stop-opacity=".45"/><stop offset="1" stop-color="#81d4fa" stop-opacity=".75"/></radialGradient>
       <linearGradient id="rim" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f48fb1"/><stop offset=".5" stop-color="#fff59d"/><stop offset="1" stop-color="#80deea"/></linearGradient>`),
  };
}

function basket(): Art {
  let weave = "";
  for (let x = 26; x < 200; x += 22) weave += `<path d="M${x},52 L${x - 6},126" stroke="#8d5a2b" stroke-width="3" opacity=".6"/>`;
  for (let y = 66; y < 126; y += 16) weave += `<path d="M${18 + (y - 52) * 0.08},${y} L${202 - (y - 52) * 0.08},${y}" stroke="#a86a33" stroke-width="3" opacity=".7"/>`;
  return {
    key: "basket", w: 220, h: 140,
    svg: svg(220, 140,
      `<path d="M40,52 C40,6 180,6 180,52" stroke="#8d5a2b" stroke-width="9" fill="none" stroke-linecap="round"/>
      <path d="M10,50 L210,50 L192,132 C190,138 30,138 28,132 Z" fill="url(#bk)" stroke="#7a4a22" stroke-width="3" stroke-linejoin="round"/>
      ${weave}<rect x="6" y="44" width="208" height="16" rx="8" fill="#c98a4b" stroke="#7a4a22" stroke-width="3"/>`,
      `<linearGradient id="bk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e0a15f"/><stop offset="1" stop-color="#b87533"/></linearGradient>`),
  };
}

function apple(): Art {
  return {
    key: "apple", w: 50, h: 54,
    svg: svg(50, 54,
      `<path d="M25,16 C14,8 2,14 3,30 C4,44 14,54 25,50 C36,54 46,44 47,30 C48,14 36,8 25,16 Z" fill="url(#a)" stroke="#b71c1c" stroke-width="1.5"/>
      <path d="M25,16 C25,10 27,6 30,3" stroke="#5d4037" stroke-width="3" fill="none" stroke-linecap="round"/>
      <path d="M28,9 C34,2 42,4 44,8 C38,12 32,12 28,9 Z" fill="#66bb6a"/>
      <ellipse cx="14" cy="26" rx="4" ry="7" fill="#fff" opacity=".45"/>`,
      `<radialGradient id="a" cx=".35" cy=".35" r=".8"><stop offset="0" stop-color="#ff8a80"/><stop offset="1" stop-color="#d32f2f"/></radialGradient>`),
  };
}

// ---------------- Particles & UI ----------------

function particles(): Art[] {
  return [
    { key: "spark", w: 26, h: 26, svg: svg(26, 26, `<path d="M13,0 C14,9 17,12 26,13 C17,14 14,17 13,26 C12,17 9,14 0,13 C9,12 12,9 13,0 Z" fill="#fff"/>`) },
    { key: "dot", w: 16, h: 16, svg: svg(16, 16, `<circle cx="8" cy="8" r="7" fill="#fff"/>`) },
    { key: "drop", w: 8, h: 22, svg: svg(8, 22, `<path d="M4,0 C6,8 8,14 8,17 A4,4 0 0,1 0,17 C0,14 2,8 4,0 Z" fill="#4fa3e8"/><path d="M3,9 L3,15" stroke="#e3f2fd" stroke-width="1.4" stroke-linecap="round"/>`) },
    { key: "conf", w: 14, h: 9, svg: svg(14, 9, `<rect width="14" height="9" rx="2" fill="#fff"/>`) },
    { key: "glow", w: 40, h: 40, svg: svg(40, 40, `<circle cx="20" cy="20" r="20" fill="url(#g)"/>`, `<radialGradient id="g"><stop offset="0" stop-color="#fffde7"/><stop offset=".25" stop-color="#fff59d" stop-opacity=".9"/><stop offset="1" stop-color="#fff59d" stop-opacity="0"/></radialGradient>`) },
    { key: "puff", w: 36, h: 36, svg: svg(36, 36, `<circle cx="18" cy="18" r="17" fill="url(#p)"/>`, `<radialGradient id="p"><stop offset="0" stop-color="#fff" stop-opacity=".9"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>`) },
    { key: "twinkle", w: 12, h: 12, svg: svg(12, 12, `<path d="M6,0 L7.4,4.6 L12,6 L7.4,7.4 L6,12 L4.6,7.4 L0,6 L4.6,4.6 Z" fill="#fffde7"/>`) },
  ];
}

const G = "#37474f";
function glyphs(): Art[] {
  const g = (key: string, body: string): Art => ({ key, w: 64, h: 64, svg: svg(64, 64, body) });
  return [
    g("g_left", `<path d="M40,12 L18,32 L40,52" stroke="${G}" stroke-width="9" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`),
    g("g_right", `<path d="M24,12 L46,32 L24,52" stroke="${G}" stroke-width="9" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`),
    g("g_up", `<path d="M12,40 L32,18 L52,40" stroke="${G}" stroke-width="9" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M20,52 L44,52" stroke="${G}" stroke-width="7" stroke-linecap="round" opacity=".5"/>`),
    g("g_music", `<path d="M24,46 L24,14 L50,8 L50,40" stroke="${G}" stroke-width="5" fill="none" stroke-linejoin="round"/><ellipse cx="18" cy="47" rx="8" ry="6" fill="${G}"/><ellipse cx="44" cy="41" rx="8" ry="6" fill="${G}"/>`),
    g("g_mute", `<path d="M24,46 L24,14 L50,8 L50,40" stroke="${G}" stroke-width="5" fill="none" stroke-linejoin="round" opacity=".4"/><ellipse cx="18" cy="47" rx="8" ry="6" fill="${G}" opacity=".4"/><ellipse cx="44" cy="41" rx="8" ry="6" fill="${G}" opacity=".4"/><path d="M10,10 L54,54" stroke="#e53935" stroke-width="6" stroke-linecap="round"/>`),
    g("g_moon", `<path d="M40,8 A24,24 0 1,0 56,42 A19,19 0 1,1 40,8 Z" fill="#5c6bc0"/><circle cx="48" cy="16" r="3" fill="#ffca28"/><circle cx="54" cy="28" r="2" fill="#ffca28"/>`),
    g("g_sun", `<circle cx="32" cy="32" r="13" fill="#ffb300"/><g stroke="#ffb300" stroke-width="5" stroke-linecap="round"><path d="M32,6 V12 M32,52 V58 M6,32 H12 M52,32 H58 M13,13 L17,17 M47,47 L51,51 M13,51 L17,47 M47,17 L51,13"/></g>`),
    g("g_rain", `<path d="M16,36 A10,10 0 0,1 18,16 A14,14 0 0,1 44,14 A11,11 0 0,1 48,36 Z" fill="#78909c"/><g stroke="#42a5f5" stroke-width="4.5" stroke-linecap="round"><path d="M20,44 L17,54 M32,44 L29,56 M44,44 L41,54"/></g>`),
    g("g_speaker", `<path d="M10,24 H20 L34,12 V52 L20,40 H10 Z" fill="${G}"/><path d="M42,22 Q50,32 42,42 M48,14 Q62,32 48,50" stroke="${G}" stroke-width="5" fill="none" stroke-linecap="round"/>`),
    g("g_next", `<path d="M14,14 L34,32 L14,50 Z M34,14 L54,32 L34,50 Z" fill="${G}" stroke="${G}" stroke-width="3" stroke-linejoin="round"/>`),
    g("g_home", `<path d="M8,32 L32,10 L56,32" stroke="${G}" stroke-width="7" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M16,30 V54 H28 V40 H36 V54 H48 V30" fill="${G}"/>`),
    g("g_check", `<path d="M12,34 L26,48 L52,18" stroke="#2e7d32" stroke-width="9" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`),
    { key: "ic_clock", w: 120, h: 120, svg: svg(120, 120, `<circle cx="60" cy="63" r="52" fill="#000" opacity=".1"/><circle cx="60" cy="60" r="52" fill="#fff" stroke="#22b573" stroke-width="7"/>
      <g fill="#37474f" font-family="Arial, sans-serif" font-weight="700" font-size="17" text-anchor="middle"><text x="60" y="27">12</text><text x="97" y="66">3</text><text x="60" y="103">6</text><text x="23" y="66">9</text></g>
      <path d="M60,60 L60,30" stroke="#e53935" stroke-width="5" stroke-linecap="round"/><path d="M60,60 L80,72" stroke="#37474f" stroke-width="7" stroke-linecap="round"/><circle cx="60" cy="60" r="6" fill="#ffca28"/>`) },
    // Clue Club: a magnifying glass enlarging a kite's split tail.
    { key: "ic_clue", w: 140, h: 120, svg: svg(140, 120, `<path d="M28,6 L48,24 L28,46 L8,24 Z" fill="#1e88e5" stroke="#263238" stroke-width="3" stroke-linejoin="round"/>
      <circle cx="22" cy="20" r="2.6" fill="#bbdefb"/><circle cx="34" cy="28" r="2.6" fill="#bbdefb"/><circle cx="24" cy="32" r="2.6" fill="#bbdefb"/>
      <path d="M28,46 Q22,54 30,60 T34,74 T38,84" stroke="#263238" stroke-width="2" fill="none"/>
      <path d="M38,84 L31,96 M38,84 L45,96" stroke="#1e88e5" stroke-width="4" stroke-linecap="round"/>
      <circle cx="86" cy="58" r="36" fill="#e3f4fb" stroke="#263238" stroke-width="7"/>
      <path d="M86,28 Q78,40 86,50" stroke="#263238" stroke-width="3" fill="none"/>
      <path d="M86,40 L74,33 L74,47 Z M86,40 L98,33 L98,47 Z" fill="#1e88e5" stroke="#263238" stroke-width="2.4" stroke-linejoin="round"/>
      <path d="M86,50 L70,82 M86,50 L102,82" stroke="#1e88e5" stroke-width="9" stroke-linecap="round"/>
      <path d="M86,50 L70,82 M86,50 L102,82" stroke="#263238" stroke-width="1.6" opacity=".45"/>
      <path d="M58,52 A30,30 0 0 1 72,30" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round" opacity=".9"/>
      <path d="M112,84 L132,108" stroke="#8d6e63" stroke-width="13" stroke-linecap="round"/><path d="M112,84 L132,108" stroke="#263238" stroke-width="2" opacity=".35"/>`) },
    { key: "ic_shapes", w: 130, h: 120, svg: svg(130, 120, `<path d="M34,10 L62,58 L6,58 Z" fill="#e53935" stroke="#37474f" stroke-width="3" stroke-linejoin="round"/>
      <rect x="72" y="12" width="46" height="46" rx="4" fill="#1e88e5" stroke="#37474f" stroke-width="3"/>
      <circle cx="36" cy="88" r="24" fill="#fdd835" stroke="#37474f" stroke-width="3"/>
      <path d="M95,64 L101,80 L118,81 L105,92 L109,109 L95,100 L81,109 L85,92 L72,81 L89,80 Z" fill="#43a047" stroke="#37474f" stroke-width="3" stroke-linejoin="round"/>`) },
    g("g_pause", `<rect x="16" y="12" width="11" height="40" rx="4" fill="${G}"/><rect x="37" y="12" width="11" height="40" rx="4" fill="${G}"/>`),
    g("g_playg", `<path d="M20,10 L54,32 L20,54 Z" fill="${G}" stroke="${G}" stroke-width="4" stroke-linejoin="round"/>`),
    { key: "ic_theater", w: 140, h: 120, svg: svg(140, 120, `<rect x="6" y="8" width="128" height="106" rx="14" fill="#fff3e0" stroke="#6d4c41" stroke-width="5"/>
      <path d="M10,12 H44 Q36,60 46,110 H10 Z" fill="#c62828"/><path d="M130,12 H96 Q104,60 94,110 H130 Z" fill="#c62828"/>
      <path d="M22,14 Q20,60 26,108 M118,14 Q120,60 114,108" stroke="#8e1515" stroke-width="4" fill="none"/>
      <rect x="8" y="8" width="124" height="16" rx="6" fill="#c62828"/><path d="M8,24 L132,24" stroke="#ffca28" stroke-width="5" stroke-dasharray="7 5"/>
      <path d="M70,98 C40,78 46,50 62,52 C66,52 69,55 70,59 C71,55 74,52 78,52 C94,50 100,78 70,98 Z" fill="#ec407a" stroke="#ad1457" stroke-width="3"/>
      <circle cx="63" cy="70" r="2.6" fill="#4a148c"/><circle cx="77" cy="70" r="2.6" fill="#4a148c"/><path d="M63,78 Q70,84 77,78" stroke="#4a148c" stroke-width="2.6" fill="none" stroke-linecap="round"/>
      <path d="M58,58 Q60,56 63,57" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" opacity=".7"/>`) },
    g("g_play", `<path d="M20,10 L54,32 L20,54 Z" fill="#fff" stroke="#fff" stroke-width="4" stroke-linejoin="round"/>`),
  ];
}

export function allArt(): Art[] {
  const list: Art[] = [
    sun(), moon(), cloud("cloud1", 260, 120, 3), cloud("cloud2", 190, 95, 8), rainbow(),
    mountain(),
    pinesStrip("forestFar", 1600, 230, 13, "#a9c6a0", ["#9dbc93", "#93b489", "#a6c49b"], 0.55, [60, 120]),
    nearHills(), ground(), leafyTree(), umbrellaTree(), pine(),
    island("islandL", 440, 240, 101), island("islandM", 330, 190, 202), island("islandS", 250, 150, 303),
    pond(), sunflower(), daisy(), hibiscus(),
    roseBush("roseBush", [["#ec407a", "#ad1457"], ["#ef5350", "#b71c1c"], ["#ff8a65", "#d84315"]], 61),
    roseBush("roseBushPeach", [["#ff8a65", "#d84315"], ["#ffab91", "#e64a19"]], 62),
    tulipBush(), pinkBush(),
    butterfly("bf_blue", "#90caf9", "#1e88e5"), butterfly("bf_yellow", "#fff59d", "#fbc02d"),
    butterfly("bf_pink", "#f8bbd0", "#ec407a"), butterfly("bf_orange", "#ffcc80", "#fb8c00"), butterfly("bf_purple", "#e1bee7", "#8e24aa"),
    goat(), chicken(), cow(), sheep(), duck(), bunny(), frog(),
    hero("a"), hero("b"), hero("jump"), girl("a"), girl("b"), girl("jump"),
    star(), apple(), bubble(), basket(),
    ...particles(), ...glyphs(),
  ];
  for (const c of FLOWER_COLOR_NAMES) list.push(smallFlower(c), bloom(c));
  return list;
}
