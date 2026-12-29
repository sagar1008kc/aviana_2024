/** Clue Club rooms (800 × 500 backdrops) and the clue props placed in them. */
import { INK, type Pt } from "./people";

export type Room =
  | "kitchen" | "kitchenNight" | "hallway" | "artroom" | "living" | "park" | "classroom" | "bakery" | "garden" | "snow"
  | "beach" | "library" | "party" | "museum";

const o = `stroke="${INK}" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"`;
const thin = `stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"`;

const planks = (y: number, c1: string, c2: string) => {
  let s = `<rect y="${y}" width="800" height="${500 - y}" fill="${c1}"/>`;
  for (let i = 0, yy = y + 18; yy < 500; i++, yy += 22) s += `<path d="M0,${yy} H800" stroke="${c2}" stroke-width="2"/>${Array.from({ length: 6 }, (_, k) => `<path d="M${((k * 150 + i * 70) % 820) - 10},${yy - 22} V${yy}" stroke="${c2}" stroke-width="2"/>`).join("")}`;
  return s;
};
const tiles = (x: number, y: number, w: number, h: number, c1: string, c2: string, size = 26) => {
  let s = `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c1}"/>`;
  for (let xx = x + size; xx < x + w; xx += size) s += `<path d="M${xx},${y} V${y + h}" stroke="${c2}" stroke-width="1.5"/>`;
  for (let yy = y + size; yy < y + h; yy += size) s += `<path d="M${x},${yy} H${x + w}" stroke="${c2}" stroke-width="1.5"/>`;
  return s;
};
const windowFrame = (x: number, y: number, w: number, h: number, sky: string, extra = "") =>
  `<rect x="${x - 8}" y="${y - 8}" width="${w + 16}" height="${h + 16}" rx="4" fill="#fff" ${o}/><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${sky}"/>${extra}<path d="M${x + w / 2},${y} V${y + h} M${x},${y + h / 2} H${x + w}" stroke="#fff" stroke-width="7"/><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="none" ${thin}/>`;
const rain = (x: number, y: number, w: number, h: number) =>
  Array.from({ length: Math.floor((w * h) / 900) }, (_, i) => {
    const rx = x + ((i * 53) % w), ry = y + ((i * 37) % (h - 12));
    return `<path d="M${rx},${ry} l-4,12" stroke="#bbdefb" stroke-width="2" stroke-linecap="round"/>`;
  }).join("");
const cabinet = (x: number, y: number, w: number, h: number, c: string) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="4" fill="${c}" ${o}/><rect x="${x + 8}" y="${y + 8}" width="${w - 16}" height="${h - 16}" rx="3" fill="none" stroke="#00000022" stroke-width="2"/><circle cx="${x + w - 14}" cy="${y + h / 2}" r="3" fill="#fff" ${thin}/>`;
const plant = (x: number, y: number, s = 1) =>
  `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0,-10 Q-22,-40 -18,-62 M0,-10 Q4,-48 0,-70 M0,-10 Q22,-40 20,-60" stroke="#388e3c" stroke-width="4" fill="none"/><ellipse cx="-18" cy="-60" rx="9" ry="14" fill="#66bb6a" ${thin}/><ellipse cx="0" cy="-70" rx="9" ry="15" fill="#81c784" ${thin}/><ellipse cx="20" cy="-58" rx="9" ry="14" fill="#66bb6a" ${thin}/><path d="M-16,-12 H16 L12,14 H-12 Z" fill="#d17a4a" ${o}/></g>`;
const frame = (x: number, y: number, w: number, h: number, art: string) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" fill="#c49a6c" ${o}/><rect x="${x + 7}" y="${y + 7}" width="${w - 14}" height="${h - 14}" fill="#fffde7"/>${art}`;
const shelfBooks = (x: number, y: number, w: number, seed: number) => {
  const cols = ["#e57373", "#64b5f6", "#81c784", "#ffd54f", "#ba68c8", "#4db6ac", "#ff8a65"];
  let s = "", xx = x;
  for (let i = 0; xx < x + w - 10; i++) {
    const bw = 9 + ((i * 7 + seed) % 7), bh = 34 + ((i * 11 + seed) % 14);
    s += `<rect x="${xx}" y="${y - bh}" width="${bw}" height="${bh}" fill="${cols[(i + seed) % cols.length]}" ${thin}/>`;
    xx += bw + 1;
  }
  return s;
};
const clock = (x: number, y: number, h: number, m: number) => {
  const ha = ((h % 12) + m / 60) * 30 * (Math.PI / 180), ma = m * 6 * (Math.PI / 180);
  return `<circle cx="${x}" cy="${y}" r="24" fill="#fff" ${o}/>${Array.from({ length: 12 }, (_, i) => `<circle cx="${x + Math.sin((i * Math.PI) / 6) * 18}" cy="${y - Math.cos((i * Math.PI) / 6) * 18}" r="1.6" fill="${INK}"/>`).join("")}<path d="M${x},${y} L${x + Math.sin(ha) * 11},${y - Math.cos(ha) * 11}" stroke="${INK}" stroke-width="3.4" stroke-linecap="round"/><path d="M${x},${y} L${x + Math.sin(ma) * 17},${y - Math.cos(ma) * 17}" stroke="${INK}" stroke-width="2.4" stroke-linecap="round"/>`;
};

export function roomSvg(r: Room): string {
  switch (r) {
    case "kitchen":
    case "kitchenNight": {
      const night = r === "kitchenNight";
      let s = `<rect width="800" height="500" fill="${night ? "#d9cba8" : "#fbeccb"}"/>`;
      s += tiles(0, 190, 800, 110, night ? "#e6e0cf" : "#fffaf0", "#e0d6c2");
      s += cabinet(10, 40, 90, 120, "#c98b52") + cabinet(104, 40, 90, 120, "#c98b52") + cabinet(560, 40, 90, 120, "#c98b52") + cabinet(654, 40, 90, 120, "#c98b52");
      s += windowFrame(270, 50, 220, 130, night ? "#283593" : "#bfe3f7", night ? `<circle cx="440" cy="85" r="16" fill="#fff9c4"/>${[[300, 80], [350, 70], [410, 130], [320, 140]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2" fill="#fff"/>`).join("")}` : `<circle cx="300" cy="90" r="18" fill="#fff59d"/><ellipse cx="420" cy="110" rx="34" ry="12" fill="#fff"/>`);
      s += `<path d="M380,0 V22" stroke="${INK}" stroke-width="3"/><path d="M350,40 Q380,14 410,40 Z" fill="${night ? "#ffe082" : "#ffcc80"}" ${o}/>${night ? `<path d="M352,42 L300,190 H460 L408,42 Z" fill="#fff59d" opacity=".25"/>` : ""}`;
      s += `<rect x="0" y="292" width="800" height="16" fill="#b0773f" ${o}/><rect x="0" y="308" width="800" height="100" fill="#d9a066"/>${[0, 100, 200, 300, 400, 500, 600, 700].map((x) => cabinet(x + 6, 316, 88, 84, "#c98b52")).join("")}`;
      s += `<rect x="680" y="150" width="110" height="250" rx="8" fill="#eceff1" ${o}/><path d="M680,240 H790 M698,170 V220 M698,256 V300" stroke="${INK}" stroke-width="2.6"/>`;
      s += planks(400, night ? "#b98d5d" : "#d6a874", night ? "#a27a4e" : "#c09062");
      if (night) s += `<rect width="800" height="500" fill="#1a237e" opacity=".14"/>`;
      return s;
    }
    case "hallway": {
      let s = `<rect width="800" height="500" fill="#e8f1e4"/>${[...Array(16)].map((_, i) => `<path d="M${i * 50 + 25},0 V400" stroke="#d7e6d0" stroke-width="14"/>`).join("")}`;
      s += `<rect x="560" y="60" width="160" height="340" rx="4" fill="#8d5a3b" ${o}/>${windowFrame(590, 90, 100, 110, "#78909c", rain(590, 90, 100, 110))}<circle cx="700" cy="260" r="6" fill="#ffd54f" ${thin}/>`;
      s += `<rect x="40" y="110" width="200" height="12" rx="4" fill="#8d6e63" ${o}/>${[70, 130, 190].map((x) => `<path d="M${x},122 v14 q0,8 8,6" stroke="${INK}" stroke-width="3" fill="none"/>`).join("")}`;
      s += `<path d="M68,138 Q50,150 52,220 H92 Q94,150 76,138 Z" fill="#ffca28" ${o}/><path d="M184,140 Q168,160 170,210 H204 Q206,160 190,140 Z" fill="#5c6bc0" ${o}/>`;
      s += frame(300, 90, 120, 90, `<path d="M312,170 L340,130 L360,150 L380,120 L408,170 Z" fill="#81c784"/><circle cx="390" cy="112" r="8" fill="#ffb74d"/>`);
      s += planks(400, "#c8a27c", "#b38d68") + `<rect x="560" y="404" width="170" height="26" rx="6" fill="#8d6e63" ${o}/><text x="645" y="422" font-size="13" font-weight="700" text-anchor="middle" fill="#fff" font-family="Fredoka Variable, system-ui, sans-serif">WELCOME</text>`;
      return s;
    }
    case "artroom": {
      let s = `<rect width="800" height="500" fill="#fff4e8"/>`;
      s += frame(40, 50, 110, 90, `<circle cx="80" cy="95" r="20" fill="#ff8a65"/><path d="M50,130 Q95,90 140,130" stroke="#4fc3f7" stroke-width="6" fill="none"/>`);
      s += frame(170, 70, 90, 110, `<path d="M190,160 L215,90 L240,160Z" fill="#9575cd"/>`);
      s += frame(600, 50, 150, 100, `<path d="M615,135 q30,-50 60,-10 t60,-20" stroke="#66bb6a" stroke-width="7" fill="none"/><circle cx="720" cy="80" r="12" fill="#ffee58"/>`);
      s += `<rect x="0" y="330" width="800" height="70" fill="#bcaaa4" opacity=".35"/>`;
      s += `<path d="M640,400 L680,200 L720,400 M680,200 V400 M650,330 H710" stroke="#8d6e63" stroke-width="6" fill="none"/><rect x="636" y="200" width="88" height="110" fill="#fff" ${o}/><path d="M650,280 q20,-40 40,-10 t30,-30" stroke="#ab47bc" stroke-width="5" fill="none"/>`;
      s += planks(400, "#cfd8dc", "#b0bec5");
      return s;
    }
    case "living":
    case "party": {
      let s = `<rect width="800" height="500" fill="#efe6f7"/>${[...Array(20)].map((_, i) => `<circle cx="${(i % 10) * 84 + (Math.floor(i / 10) ? 42 : 0) + 20}" cy="${Math.floor(i / 10) * 120 + 60}" r="6" fill="#e1d2ef"/>`).join("")}`;
      s += windowFrame(300, 50, 200, 140, "#bfe3f7", `<ellipse cx="350" cy="100" rx="30" ry="10" fill="#fff"/><path d="M300,170 Q360,140 420,160 T500,150 V190 H300Z" fill="#a5d6a7"/>`);
      s += `<path d="M280,40 Q290,140 270,210 L300,210 Q296,120 300,40Z M520,40 Q510,140 530,210 L500,210 Q504,120 500,40Z" fill="#ef9a9a" ${o}/>`;
      s += `<rect x="40" y="70" width="140" height="300" fill="#a1887f" ${o}/>${[130, 200, 270].map((y, i) => `<path d="M40,${y} H180" stroke="${INK}" stroke-width="2.6"/>${shelfBooks(48, y, 124, i * 3)}`).join("")}${shelfBooks(48, 360, 124, 9)}`;
      s += `<path d="M640,150 L700,150 L690,110 L650,110 Z" fill="#fff59d" ${o}/><path d="M670,150 V380" stroke="${INK}" stroke-width="4"/><ellipse cx="670" cy="384" rx="22" ry="6" fill="#795548" ${thin}/>`;
      s += planks(400, "#d7b08a", "#c39b74") + `<ellipse cx="400" cy="450" rx="300" ry="40" fill="#ce93d8" opacity=".55"/>`;
      if (r === "party") {
        s += `<path d="M0,30 Q200,80 400,30 T800,30" stroke="${INK}" stroke-width="2" fill="none"/>${[...Array(12)].map((_, i) => `<path d="M${i * 68 + 20},${34 + Math.sin(i) * 10} l12,24 l12,-24z" fill="${["#ef5350", "#ffca28", "#42a5f5", "#66bb6a"][i % 4]}" ${thin}/>`).join("")}`;
        s += [[230, 120, "#ef5350"], [560, 110, "#42a5f5"], [600, 150, "#ffca28"], [200, 160, "#66bb6a"]].map(([x, y, c]) => `<path d="M${x},${(y as number) + 30} q-6,40 4,80" stroke="${INK}" stroke-width="1.5" fill="none"/><ellipse cx="${x}" cy="${y}" rx="20" ry="26" fill="${c}" ${o}/>`).join("");
      }
      return s;
    }
    case "park": {
      let s = `<rect width="800" height="500" fill="#bfe6fb"/><circle cx="700" cy="70" r="34" fill="#fff176"/>`;
      s += `<ellipse cx="180" cy="70" rx="60" ry="18" fill="#fff"/><ellipse cx="480" cy="50" rx="50" ry="14" fill="#fff"/>`;
      s += `<path d="M0,300 Q200,250 420,290 T800,270 V500 H0Z" fill="#9ccc65"/>`;
      s += `<rect x="30" y="110" width="250" height="210" fill="#ffccbc" ${o}/><path d="M10,120 L155,30 L300,120 Z" fill="#e57373" ${o}/><rect x="190" y="220" width="56" height="100" fill="#8d6e63" ${o}/>`;
      s += `<path d="M640,320 V200" stroke="#6d4c41" stroke-width="14"/><circle cx="640" cy="170" r="54" fill="#66bb6a" ${o}/><circle cx="610" cy="200" r="32" fill="#81c784" ${o}/>`;
      s += `<rect y="380" width="800" height="120" fill="#8bc34a"/>${[...Array(30)].map((_, i) => `<path d="M${i * 27 + 8},${400 + (i % 4) * 22} l3,-8 l3,8" stroke="#689f38" stroke-width="2" fill="none"/>`).join("")}`;
      return s;
    }
    case "classroom": {
      let s = `<rect width="800" height="500" fill="#fff8e1"/>`;
      s += `<rect x="160" y="40" width="420" height="170" rx="6" fill="#2e7d5b" stroke="#8d6e63" stroke-width="10"/><text x="190" y="90" font-size="26" fill="#fff" font-family="Fredoka Variable, system-ui, sans-serif" opacity=".9">2 + 3 = 5</text><text x="190" y="140" font-size="22" fill="#fff" font-family="Fredoka Variable, system-ui, sans-serif" opacity=".85">Feed Nibbles at 3:00</text><path d="M440,90 q20,-30 40,0 q20,30 40,0" stroke="#fff59d" stroke-width="4" fill="none"/>`;
      s += `<rect x="0" y="0" width="800" height="26" fill="#ffcc80"/>${"ABCDEFGHIJKLMNOP".split("").map((c, i) => `<text x="${i * 50 + 18}" y="20" font-size="16" font-weight="700" fill="#5d4037" font-family="Fredoka Variable, system-ui, sans-serif">${c}</text>`).join("")}`;
      s += windowFrame(640, 60, 120, 120, "#bfe3f7", `<circle cx="730" cy="90" r="12" fill="#fff59d"/>`);
      s += plant(700, 182, 0.7);
      s += `<rect x="20" y="300" width="200" height="14" fill="#a1887f" ${o}/><path d="M36,314 V400 M204,314 V400" stroke="${INK}" stroke-width="5"/>`;
      s += planks(400, "#d6c3a5", "#c2ae8f");
      return s;
    }
    case "bakery": {
      let s = `<rect width="800" height="500" fill="#fde4ec"/>${tiles(0, 0, 800, 240, "#fde4ec", "#f8c8d8", 40)}`;
      s += `<rect x="250" y="30" width="300" height="110" rx="10" fill="#4e342e" ${o}/><text x="400" y="72" font-size="26" font-weight="700" text-anchor="middle" fill="#ffe082" font-family="Fredoka Variable, system-ui, sans-serif">SUNNY BAKERY</text><text x="400" y="110" font-size="17" text-anchor="middle" fill="#fff" font-family="Fredoka Variable, system-ui, sans-serif">Buns · Cakes · Pies</text>`;
      s += `<rect x="0" y="250" width="800" height="150" fill="#f8bbd0" ${o}/><rect x="0" y="250" width="800" height="20" fill="#f48fb1" ${o}/>${[60, 180, 600, 720].map((x) => `<circle cx="${x}" cy="240" r="14" fill="#d7a86e" ${thin}/><circle cx="${x + 26}" cy="242" r="12" fill="#c88a4a" ${thin}/>`).join("")}`;
      s += planks(400, "#e0c4a8", "#cdae90");
      return s;
    }
    case "garden": {
      let s = `<rect width="800" height="500" fill="#c6ecff"/><circle cx="90" cy="70" r="30" fill="#fff176"/>`;
      s += `<rect x="560" y="140" width="200" height="180" fill="#a1887f" ${o}/><path d="M545,150 L660,80 L775,150Z" fill="#6d4c41" ${o}/><rect x="630" y="220" width="56" height="100" fill="#795548" ${o}/>`;
      s += `<path d="M0,250 H800" stroke="#fff" stroke-width="0"/>${[...Array(17)].map((_, i) => `<rect x="${i * 48}" y="220" width="30" height="110" rx="4" fill="#fff" ${thin}/>`).join("")}<rect x="0" y="244" width="800" height="10" fill="#fff" ${thin}/>`;
      s += `<rect y="320" width="800" height="180" fill="#8bc34a"/><rect x="0" y="316" width="560" height="28" rx="8" fill="#795548" opacity=".85"/>`;
      return s;
    }
    case "snow": {
      let s = `<rect width="800" height="500" fill="#dbeaf6"/>${[...Array(40)].map((_, i) => `<circle cx="${(i * 97) % 800}" cy="${(i * 53) % 300}" r="${2 + (i % 3)}" fill="#fff"/>`).join("")}`;
      s += `<rect x="500" y="130" width="240" height="190" fill="#ef9a9a" ${o}/><path d="M480,140 L620,50 L760,140Z" fill="#fff" ${o}/>${windowFrame(530, 180, 70, 60, "#ffe082")}<rect x="650" y="220" width="54" height="100" fill="#6d4c41" ${o}/>`;
      s += `<path d="M120,320 L160,200 L200,320Z M90,320 L160,150 L230,320Z" fill="#2e7d32" ${o}/><path d="M130,240 l60,0 M110,290 l100,0" stroke="#fff" stroke-width="8" stroke-linecap="round"/>`;
      s += `<path d="M0,320 Q300,290 800,320 V500 H0Z" fill="#fff" ${o}/>`;
      return s;
    }
    case "beach": {
      let s = `<rect width="800" height="500" fill="#bfe9ff"/><circle cx="660" cy="70" r="36" fill="#fff176"/>`;
      s += `<path d="M0,210 Q200,196 400,210 T800,206 V280 H0Z" fill="#29b6f6"/><path d="M0,250 Q80,240 160,252 T320,250 T480,252 T640,248 T800,252" stroke="#e1f5fe" stroke-width="5" fill="none"/>`;
      s += `<path d="M0,270 Q400,250 800,270 V500 H0Z" fill="#f6dc9c"/>${[...Array(40)].map((_, i) => `<circle cx="${(i * 71) % 800}" cy="${300 + ((i * 43) % 190)}" r="1.6" fill="#d8b56a"/>`).join("")}`;
      s += `<path d="M90,300 L120,140" stroke="#8d6e63" stroke-width="5"/><path d="M30,160 Q120,90 210,160 Z" fill="#ef5350" ${o}/><path d="M60,160 Q90,118 120,140 Q150,118 180,160" fill="none" stroke="#fff" stroke-width="5"/>`;
      s += `<path d="M640,300 h60 l-10,-30 h-40z" fill="#ffca28" ${o}/><path d="M650,270 q20,-30 40,0" fill="none" ${o}/>`;
      return s;
    }
    case "library": {
      let s = `<rect width="800" height="500" fill="#efe3d0"/>`;
      for (const x of [20, 540]) s += `<rect x="${x}" y="40" width="240" height="340" fill="#8d6e63" ${o}/>${[110, 180, 250, 320].map((y, i) => `<path d="M${x},${y} H${x + 240}" stroke="${INK}" stroke-width="3"/>${shelfBooks(x + 8, y, 224, i * 2 + x)}`).join("")}${shelfBooks(x + 8, 372, 224, 5 + x)}`;
      s += windowFrame(320, 60, 160, 150, "#78909c", rain(320, 60, 160, 150) + `<path d="M320,190 Q370,170 420,186 T480,180 V210 H320Z" fill="#546e7a"/>`);
      s += clock(400, 260, 10, 0) + `<text x="400" y="306" font-size="13" font-weight="700" text-anchor="middle" fill="#5d4037" font-family="Fredoka Variable, system-ui, sans-serif">QUIET PLEASE</text>`;
      s += planks(400, "#b78f65", "#a37c54") ;
      return s;
    }
    case "museum": {
      let s = `<rect width="800" height="500" fill="#e9e4dc"/><rect y="0" width="800" height="30" fill="#c9bfae"/>`;
      s += frame(250, 60, 130, 110, `<circle cx="315" cy="115" r="28" fill="#90caf9"/><path d="M280,155 L315,100 L350,155Z" fill="#8d6e63"/>`);
      s += frame(640, 60, 130, 120, `<path d="M655,165 q30,-60 60,-20 t40,-30" stroke="#e57373" stroke-width="8" fill="none"/>`);
      s += `<rect x="0" y="380" width="800" height="12" fill="#bcaaa4"/>`;
      s += `<path d="M0,400 H800 V500 H0Z" fill="#d7ccc8"/>${tiles(0, 400, 800, 100, "#e0d6cf", "#cbbdb4", 50)}`;
      return s;
    }
  }
}

export interface PropDraw {
  svg: string;
  anchors: Record<string, Pt>;
}

export type Prop =
  | { kind: "cookieJar"; x: number; y: number }
  | { kind: "crumbTrail"; x1: number; x2: number; y: number }
  | { kind: "handprint"; x: number; y: number; color: string }
  | { kind: "paintPots"; x: number; y: number }
  | { kind: "tippedPlant"; x: number; y: number }
  | { kind: "brokenWindow"; x: number; y: number }
  | { kind: "ball"; x: number; y: number }
  | { kind: "cage"; x: number; y: number }
  | { kind: "cake"; x: number; y: number }
  | { kind: "sunflowers"; x: number; y: number; cut: number }
  | { kind: "mitten"; x: number; y: number }
  | { kind: "snowman"; x: number; y: number }
  | { kind: "footprints"; x1: number; x2: number; y: number; style: "crutches" }
  | { kind: "present"; x: number; y: number }
  | { kind: "topShelf"; x: number; y: number }
  | { kind: "crownCase"; x: number; y: number }
  | { kind: "wetSign"; x: number; y: number }
  | { kind: "wetPrints"; x1: number; x2: number; y: number }
  | { kind: "doorDrips"; x: number; y: number }
  | { kind: "table"; x: number; y: number; w: number }
  | { kind: "brokenVase"; x: number; y: number }
  | { kind: "trophyStand"; x: number; y: number };

export function propSvg(p: Prop): PropDraw {
  switch (p.kind) {
    case "cookieJar": {
      const { x, y } = p;
      return {
        svg: `<g><path d="M${x - 26},${y - 54} Q${x - 30},${y} ${x - 22},${y} H${x + 22} Q${x + 30},${y} ${x + 26},${y - 54} Z" fill="#e3f2fd" opacity=".9" ${o}/><rect x="${x - 22}" y="${y - 62}" width="44" height="10" rx="4" fill="#90caf9" ${o}/><text x="${x}" y="${y - 24}" font-size="11" font-weight="700" text-anchor="middle" fill="#5d4037" font-family="Fredoka Variable, system-ui, sans-serif">COOKIES</text><path d="M${x - 14},${y - 6} l3,-2 2,3z M${x + 8},${y - 8} l3,-2 2,3z" fill="#c68b3e"/><ellipse cx="${x + 44}" cy="${y - 4}" rx="18" ry="5" fill="#90caf9" ${o}/></g>`,
        anchors: { jar: [x, y - 30] },
      };
    }
    case "crumbTrail": {
      let s = "";
      for (let xx = p.x1, i = 0; xx < p.x2; xx += 26, i++) s += `<path d="M${xx},${p.y + (i % 2) * 6} l4,-3 3,4 -4,3z" fill="#c68b3e" stroke="#8d5a1f" stroke-width=".8"/>`;
      return { svg: s, anchors: { crumbs: [(p.x1 + p.x2) / 2, p.y] } };
    }
    case "handprint": {
      const { x, y, color } = p;
      return {
        svg: `<g fill="${color}"><ellipse cx="${x}" cy="${y + 8}" rx="15" ry="17"/>${[-14, -5, 5, 14].map((dx, i) => `<rect x="${x + dx - 4}" y="${y - 22 + Math.abs(i - 1.5) * 4}" width="8" height="24" rx="4"/>`).join("")}<rect x="${x + 12}" y="${y + 2}" width="20" height="8" rx="4" transform="rotate(-30 ${x + 12} ${y + 6})"/><circle cx="${x - 8}" cy="${y + 34}" r="3"/><path d="M${x + 4},${y + 24} q-2,14 2,18 q4,-4 -2,-18z"/></g>`,
        anchors: { handprint: [x, y] },
      };
    }
    case "paintPots": {
      const { x, y } = p;
      return {
        svg: [["#e53935", 0], ["#1e88e5", 46], ["#fdd835", 92], ["#43a047", 138]].map(([c, dx]) => `<path d="M${x + (dx as number) - 18},${y - 34} H${x + (dx as number) + 18} L${x + (dx as number) + 15},${y} H${x + (dx as number) - 15} Z" fill="#eceff1" ${o}/><ellipse cx="${x + (dx as number)}" cy="${y - 34}" rx="18" ry="5" fill="${c}" ${o}/>`).join("") + `<rect x="${x - 30}" y="${y}" width="200" height="10" fill="#8d6e63" ${o}/>`,
        anchors: { pots: [x + 69, y - 18] },
      };
    }
    case "tippedPlant": {
      const { x, y } = p;
      return {
        svg: `<g><path d="M${x - 70},${y + 4} q30,-18 60,-6 q30,-10 50,6 q-50,10 -110,0z" fill="#5d4037"/>${[[-60, -4], [-40, 2], [0, -6], [20, 2]].map(([dx, dy]) => `<circle cx="${x + dx}" cy="${y + dy}" r="3" fill="#4e342e"/>`).join("")}<g transform="rotate(-80 ${x + 30} ${y})">${`<path d="M${x + 14},${y - 26} H${x + 46} L${x + 42},${y} H${x + 18} Z" fill="#d17a4a" ${o}/>`}</g><path d="M${x - 20},${y - 4} Q${x - 50},${y - 30} ${x - 70},${y - 20}" stroke="#388e3c" stroke-width="4" fill="none"/><ellipse cx="${x - 70}" cy="${y - 22}" rx="12" ry="7" fill="#66bb6a" ${thin}/><ellipse cx="${x - 44}" cy="${y - 30}" rx="11" ry="6" fill="#81c784" ${thin}/></g>`,
        anchors: { plant: [x - 20, y - 10] },
      };
    }
    case "brokenWindow": {
      const { x, y } = p;
      return {
        svg: `<g>${windowFrame(x, y, 70, 60, "#90a4ae")}<path d="M${x + 22},${y + 18} l10,8 l12,-6 l-4,12 l10,8 l-14,0 l-6,12 l-4,-12 l-12,-2 l8,-8z" fill="#37474f" ${thin}/><path d="M${x + 30},${y + 30} L${x + 4},${y + 6} M${x + 30},${y + 30} L${x + 66},${y + 10} M${x + 30},${y + 30} L${x + 60},${y + 56} M${x + 30},${y + 30} L${x + 6},${y + 54}" stroke="#eceff1" stroke-width="2"/></g>`,
        anchors: { window: [x + 32, y + 30] },
      };
    }
    case "ball":
      return { svg: `<circle cx="${p.x}" cy="${p.y}" r="15" fill="#fff" ${o}/><path d="M${p.x},${p.y - 6} l6,4 -2,7 h-8 l-2,-7z" fill="${INK}"/>`, anchors: { ball: [p.x, p.y] } };
    case "cage": {
      const { x, y } = p;
      return {
        svg: `<g><rect x="${x - 60}" y="${y - 70}" width="120" height="70" rx="6" fill="#fffde7" opacity=".5" ${o}/>${[...Array(11)].map((_, i) => `<path d="M${x - 50 + i * 10},${y - 70} V${y}" stroke="#90a4ae" stroke-width="2"/>`).join("")}<rect x="${x - 64}" y="${y - 6}" width="128" height="10" rx="3" fill="#ffb74d" ${o}/><circle cx="${x - 22}" cy="${y - 30}" r="22" fill="none" stroke="#7e57c2" stroke-width="4"/><rect x="${x + 28}" y="${y - 66}" width="30" height="36" fill="#fffde7" ${o} transform="rotate(-40 ${x + 28} ${y - 66})"/><text x="${x}" y="${y - 76}" font-size="12" font-weight="700" text-anchor="middle" fill="#5d4037" font-family="Fredoka Variable, system-ui, sans-serif">NIBBLES</text><path d="M${x + 14},${y - 12} q6,-6 12,0 q-6,4 -12,0z" fill="#f4a261"/><path d="M${x + 30},${y - 14} l2,-3 2,3 M${x + 36},${y - 10} l2,-3 2,3" stroke="#c68b3e" stroke-width="2"/></g>`,
        anchors: { cage: [x + 30, y - 50] },
      };
    }
    case "cake": {
      const { x, y } = p;
      // A bite out of the top edge: round tooth marks with a ridge in the middle where a tooth is missing.
      const T = y - 64;
      const bite = `L${x + 2},${T} q2,10 7,12 q4,2 7,1 q4,0 6,-1 L${x + 23},${T + 4} L${x + 27},${T + 4} L${x + 28},${T + 12} q3,1 7,1 q4,0 7,-1 q5,-2 7,-12`;
      const body = `M${x - 56},${y} V${T + 8} Q${x - 56},${T} ${x - 46},${T} ${bite} H${x + 46} Q${x + 56},${T} ${x + 56},${T + 8} V${y} Z`;
      return {
        svg: `<g><path d="M${x - 70},${y} H${x + 70} L${x + 50},${y + 12} H${x - 50} Z" fill="#cfd8dc" ${o}/><path d="${body}" fill="#fff3e0" ${o}/><path d="M${x - 56},${y - 30} H${x + 56}" stroke="#f48fb1" stroke-width="8"/><path d="M${x - 56},${T + 3} H${x + 2} M${x + 50},${T + 3} H${x + 56}" stroke="#f8bbd0" stroke-width="5"/>${[-40, -22, -4].map((dx) => `<rect x="${x + dx}" y="${T - 20}" width="6" height="20" fill="#81d4fa" ${thin}/><path d="M${x + dx + 3},${T - 28} q5,5 0,8 q-5,-3 0,-8z" fill="#ffb300"/>`).join("")}<text x="${x}" y="${y - 8}" font-size="11" font-weight="700" text-anchor="middle" fill="#ad1457" font-family="Fredoka Variable, system-ui, sans-serif">HAPPY BIRTHDAY</text></g>`,
        anchors: { bite: [x + 25, T + 6], cake: [x, y - 40] },
      };
    }
    case "sunflowers": {
      const { x, y, cut } = p;
      let s = "";
      for (let i = 0; i < 5; i++) {
        const fx = x + i * 46, top = y - 150 - (i % 2) * 20;
        if (i === cut) {
          s += `<path d="M${fx},${y} V${y - 70}" stroke="#558b2f" stroke-width="6"/><path d="M${fx - 6},${y - 70} L${fx + 6},${y - 74}" stroke="#33691e" stroke-width="4"/>${[[-8, -76], [6, -80], [-2, -86], [10, -72]].map(([dx, dy]) => `<circle cx="${fx + dx}" cy="${y + dy}" r="2" fill="#fdd835"/>`).join("")}<ellipse cx="${fx - 14}" cy="${y - 40}" rx="12" ry="5" fill="#7cb342" ${thin}/>`;
          continue;
        }
        s += `<path d="M${fx},${y} V${top}" stroke="#558b2f" stroke-width="6"/><ellipse cx="${fx - 14}" cy="${y - 60}" rx="14" ry="6" fill="#7cb342" ${thin}/>${[...Array(12)].map((_, k) => `<ellipse cx="${fx}" cy="${top - 22}" rx="7" ry="16" fill="#fdd835" ${thin} transform="rotate(${k * 30} ${fx} ${top})"/>`).join("")}<circle cx="${fx}" cy="${top}" r="14" fill="#6d4c41" ${thin}/>`;
      }
      s += `<rect x="${x + cut * 46 - 24}" y="${y + 6}" width="48" height="20" rx="3" fill="#fff" ${thin}/><text x="${x + cut * 46}" y="${y + 20}" font-size="10" font-weight="700" text-anchor="middle" fill="#c62828" font-family="Fredoka Variable, system-ui, sans-serif">PRIZE</text>`;
      return { svg: s, anchors: { stem: [x + cut * 46, y - 74] } };
    }
    case "mitten":
      return { svg: `<g transform="rotate(-20 ${p.x} ${p.y})"><path d="M${p.x - 10},${p.y} q0,-14 10,-14 q10,0 10,14 v6 q0,6 -10,6 q-10,0 -10,-6z" fill="#43a047" ${o}/><path d="M${p.x + 9},${p.y - 4} q8,-2 6,8" fill="#43a047" ${o}/><path d="M${p.x - 10},${p.y + 8} h20" stroke="#fff" stroke-width="3"/></g>`, anchors: { mitten: [p.x, p.y] } };
    case "snowman": {
      const { x, y } = p;
      return { svg: `<circle cx="${x}" cy="${y - 36}" r="38" fill="#fff" ${o}/><circle cx="${x}" cy="${y - 100}" r="28" fill="#fff" ${o}/><circle cx="${x - 9}" cy="${y - 106}" r="3" fill="${INK}"/><circle cx="${x + 9}" cy="${y - 106}" r="3" fill="${INK}"/><path d="M${x},${y - 98} l20,4 -20,4z" fill="#ff7043" ${thin}/><path d="M${x - 26},${y - 130} h52 M${x - 16},${y - 130} v-26 h32 v26" fill="#37474f" ${o}/><path d="M${x - 36},${y - 50} l-34,-20 M${x + 36},${y - 50} l34,-20" stroke="#6d4c41" stroke-width="4"/>`, anchors: { snowman: [x, y - 60] } };
    }
    case "footprints": {
      let s = "";
      for (let xx = p.x1, i = 0; xx < p.x2; xx += 58, i++) {
        const yy = p.y + (i % 2 ? 6 : -6);
        s += `<ellipse cx="${xx}" cy="${yy}" rx="11" ry="6" fill="#d8b56a" stroke="#b08d4a" stroke-width="1.5"/><circle cx="${xx - 16}" cy="${p.y - 18}" r="4" fill="#c9a35a"/><circle cx="${xx - 16}" cy="${p.y + 18}" r="4" fill="#c9a35a"/>`;
      }
      return { svg: s, anchors: { prints: [(p.x1 + p.x2) / 2, p.y] } };
    }
    case "present": {
      const { x, y } = p;
      return {
        svg: `<g><path d="M${x - 40},${y} V${y - 50} H${x + 40} V${y} Z" fill="#7e57c2" ${o}/><path d="M${x - 40},${y - 50} L${x - 52},${y - 70} L${x - 12},${y - 62} Z M${x + 40},${y - 50} L${x + 56},${y - 64} L${x + 18},${y - 66} Z" fill="#b39ddb" ${o}/><path d="M${x - 6},${y} V${y - 50} H${x + 6} V${y} Z" fill="#43a047" ${thin}/><path d="M${x - 5},${y - 40} h10 M${x - 5},${y - 26} h10 M${x - 5},${y - 12} h10" stroke="#fff" stroke-width="3"/><path d="M${x + 44},${y + 4} q20,6 36,-4" stroke="#43a047" stroke-width="7" fill="none"/><path d="M${x + 52},${y + 3} l2,-6 M${x + 64},${y + 4} l2,-6" stroke="#fff" stroke-width="2.4"/>${[...Array(18)].map((_, i) => `<path d="M${x - 60 + ((i * 23) % 120)},${y + 10 + ((i * 7) % 14) - 3} l1,2 2,1 -2,1 -1,2 -1,-2 -2,-1 2,-1z" fill="#f06292"/>`).join("")}<text x="${x}" y="${y - 80}" font-size="11" font-weight="700" text-anchor="middle" fill="#5d4037" font-family="Fredoka Variable, system-ui, sans-serif">FOR MAX · DO NOT OPEN</text></g>`,
        anchors: { present: [x, y - 30], ribbon: [x + 60, y + 2] },
      };
    }
    case "topShelf": {
      const { x, y } = p;
      return {
        svg: `<g><rect x="${x - 80}" y="${y}" width="160" height="12" fill="#a1887f" ${o}/><path d="M${x - 70},${y + 12} l10,16 M${x + 70},${y + 12} l-10,16" stroke="${INK}" stroke-width="3"/><rect x="${x - 60}" y="${y - 14}" width="90" height="14" rx="3" fill="#b0bec5" ${o}/>${[-48, -26, -4].map((dx) => `<circle cx="${x + dx + 8}" cy="${y - 14}" r="7" fill="none" stroke="#78909c" stroke-width="2"/>`).join("")}<g fill="#f5f0e6" stroke="#d7ccc8" stroke-width="1"><ellipse cx="${x + 50}" cy="${y + 4}" rx="10" ry="6"/>${[-8, -3, 2, 7].map((dx) => `<rect x="${x + 50 + dx - 2}" y="${y - 6}" width="4" height="9" rx="2"/>`).join("")}</g><text x="${x}" y="${y - 22}" font-size="11" font-weight="700" text-anchor="middle" fill="#5d4037" font-family="Fredoka Variable, system-ui, sans-serif">CUPCAKES (FOR LATER!)</text></g><path d="M${x + 110},${y + 120} h40 l-6,60 h-28z" fill="#fff8e1" ${o}/><text x="${x + 130}" y="${y + 154}" font-size="10" font-weight="700" text-anchor="middle" fill="#8d6e63" font-family="Fredoka Variable, system-ui, sans-serif">FLOUR</text>${[...Array(10)].map((_, i) => `<circle cx="${x + 96 + ((i * 17) % 70)}" cy="${y + 184 + (i % 3) * 3}" r="3" fill="#f5f0e6"/>`).join("")}`,
        anchors: { shelf: [x, y - 6], print: [x + 50, y + 2], flour: [x + 130, y + 160] },
      };
    }
    case "crownCase": {
      const { x, y } = p;
      return {
        svg: `<g><rect x="${x - 40}" y="${y}" width="80" height="${400 - y}" fill="#8d6e63" ${o}/><rect x="${x - 50}" y="${y - 8}" width="100" height="12" fill="#6d4c41" ${o}/><rect x="${x - 44}" y="${y - 70}" width="88" height="62" fill="#e3f2fd" opacity=".55" ${o}/><path d="M${x - 30},${y - 60} l20,40 M${x + 4},${y - 64} l20,40" stroke="#fff" stroke-width="4" opacity=".8"/><rect x="${x - 24}" y="${y - 20}" width="48" height="10" rx="3" fill="#c62828" ${thin}/>${[...Array(12)].map((_, i) => `<circle cx="${x - 22 + ((i * 13) % 44)}" cy="${y - 22 - (i % 3) * 3}" r="2" fill="#ffc107"/>`).join("")}<rect x="${x - 38}" y="${y + 30}" width="76" height="26" rx="3" fill="#fff8e1" ${thin}/><text x="${x}" y="${y + 47}" font-size="9" font-weight="700" text-anchor="middle" fill="#5d4037" font-family="Fredoka Variable, system-ui, sans-serif">GOLDEN CROWN</text></g>`,
        anchors: { case: [x, y - 30], dust: [x, y - 24] },
      };
    }
    case "wetSign": {
      const { x, y } = p;
      return { svg: `<path d="M${x - 24},${y} L${x},${y - 70} L${x + 24},${y} Z" fill="#ffd600" ${o}/><path d="M${x - 8},${y - 26} q8,-16 16,0 q-2,10 -8,10 q-6,0 -8,-10z" fill="#1e88e5"/><text x="${x}" y="${y - 6}" font-size="8" font-weight="700" text-anchor="middle" fill="${INK}" font-family="Fredoka Variable, system-ui, sans-serif">WET FLOOR</text><ellipse cx="${x + 40}" cy="${y + 6}" rx="50" ry="9" fill="#90caf9" opacity=".7"/>`, anchors: { sign: [x, y - 34], wet: [x + 40, y + 6] } };
    }
    case "wetPrints": {
      let s = "";
      for (let xx = p.x1, i = 0; xx < p.x2; xx += 46, i++) s += `<ellipse cx="${xx}" cy="${p.y + (i % 2 ? 5 : -5)}" rx="11" ry="5" fill="#64b5f6" opacity=".75"/>`;
      return { svg: s, anchors: { prints: [(p.x1 + p.x2) / 2, p.y] } };
    }
    case "doorDrips":
      return { svg: [...Array(6)].map((_, i) => `<path d="M${p.x + i * 24},${p.y} q-4,7 0,9 q4,-2 0,-9z" fill="#64b5f6"/>`).join(""), anchors: { drips: [p.x + 60, p.y] } };
    case "table": {
      const { x, y, w } = p;
      return { svg: `<rect x="${x}" y="${y}" width="${w}" height="12" rx="3" fill="#a1887f" ${o}/><path d="M${x + 14},${y + 12} V${y + 80} M${x + w - 14},${y + 12} V${y + 80}" stroke="${INK}" stroke-width="5"/>`, anchors: {} };
    }
    case "brokenVase": {
      // A little side table, an empty spot on it, and the vase in pieces on the floor with its flowers.
      const { x, y } = p;
      const shard = (dx: number, dy: number, r: number) => `<path d="M${x + dx},${y + dy} l14,-4 l6,10 l-12,6 z" transform="rotate(${r} ${x + dx} ${y + dy})" fill="#4fc3f7" ${thin}/>`;
      return {
        svg: `<g><rect x="${x - 70}" y="${y - 110}" width="80" height="10" rx="3" fill="#a1887f" ${o}/><path d="M${x - 60},${y - 100} V${y - 4} M${x},${y - 100} V${y - 4}" stroke="${INK}" stroke-width="5"/><ellipse cx="${x - 30}" cy="${y - 112}" rx="16" ry="3" fill="#00000018"/>${shard(20, -4, 0)}${shard(52, 2, 40)}${shard(84, -6, -30)}${shard(36, 6, 120)}<path d="M${x + 60},${y - 2} q10,-26 30,-30 M${x + 66},${y} q-6,-24 -24,-30" stroke="#388e3c" stroke-width="3.5" fill="none"/><circle cx="${x + 90}" cy="${y - 32}" r="8" fill="#f06292" ${thin}/><circle cx="${x + 42}" cy="${y - 30}" r="7" fill="#ffd54f" ${thin}/><ellipse cx="${x + 60}" cy="${y + 4}" rx="44" ry="6" fill="#90caf9" opacity=".6"/></g>`,
        anchors: { vase: [x + 50, y - 4], table: [x - 30, y - 112] },
      };
    }
    case "trophyStand": {
      // A high wall shelf with a trophy-shaped gap in the dust and a WET PAINT label: the shelf was painted green this morning.
      const { x, y } = p;
      return {
        svg: `<g><rect x="${x - 70}" y="${y}" width="140" height="14" rx="3" fill="#43a047" ${o}/><path d="M${x - 56},${y + 14} l12,22 M${x + 56},${y + 14} l-12,22" stroke="${INK}" stroke-width="4"/><path d="M${x - 16},${y - 2} h32 l-4,-10 h-24z M${x - 14},${y - 12} q-2,-30 14,-34 q16,4 14,34z" fill="none" stroke="#9e9e9e" stroke-width="2.4" stroke-dasharray="5 4"/><rect x="${x - 46}" y="${y + 40}" width="92" height="22" rx="4" fill="#fff" ${thin}/><text x="${x}" y="${y + 56}" font-size="11" font-weight="700" text-anchor="middle" fill="#2e7d32" font-family="Fredoka Variable, system-ui, sans-serif">WET PAINT!</text><rect x="${x - 50}" y="${y - 70}" width="100" height="18" rx="4" fill="#fff8e1" ${thin}/><text x="${x}" y="${y - 57}" font-size="10" font-weight="700" text-anchor="middle" fill="#5d4037" font-family="Fredoka Variable, system-ui, sans-serif">SCHOOL CUP</text></g>`,
        anchors: { stand: [x, y - 20], paint: [x + 40, y + 7] },
      };
    }
  }
}
