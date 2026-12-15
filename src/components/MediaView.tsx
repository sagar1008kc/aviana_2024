import type { Media, SceneName } from "@/content/types";

const INK = "#1D1640";
const GRAPE = "#8358F0";
const SUN = "#FFC43D";
const MINT = "#1FC9A0";
const CORAL = "#FF6B57";
const SKY = "#3AA8F5";

/** Renders declarative question illustrations as accessible SVG. */
export function MediaView({ media, className = "" }: { media: Media; className?: string }) {
  return (
    <figure className={`mx-auto flex w-full justify-center ${className}`}>
      <div role="img" aria-label={media.alt} className="w-full max-w-sm">
        {render(media)}
      </div>
    </figure>
  );
}

function render(m: Media) {
  switch (m.kind) {
    case "clock": return <Clock hour={m.hour} minute={m.minute} />;
    case "fraction-bar": return <FractionBar parts={m.parts} shaded={m.shaded} />;
    case "fraction-circle": return <FractionCircle parts={m.parts} shaded={m.shaded} />;
    case "shape": return <Shape shape={m.shape} />;
    case "base-ten": return <BaseTen hundreds={m.hundreds ?? 0} tens={m.tens} ones={m.ones} />;
    case "array": return <DotArray rows={m.rows} cols={m.cols} />;
    case "grid-rect": return <GridRect width={m.width} height={m.height} />;
    case "prism": return <Prism l={m.length} w={m.width} h={m.height} />;
    case "coordinate": return <Coordinate size={m.size} points={m.points} />;
    case "objects": return <Objects emoji={m.emoji} count={m.count} />;
    case "scene": return <Scene name={m.scene} />;
  }
}

export function Clock({ hour, minute, size = 220 }: { hour: number; minute: number; size?: number }) {
  const hourAngle = ((hour % 12) + minute / 60) * 30;
  const minAngle = minute * 6;
  return (
    <svg viewBox="0 0 220 220" width="100%" style={{ maxWidth: size }} className="mx-auto block" aria-hidden="true">
      <circle cx="110" cy="110" r="100" fill="#fff" stroke={INK} strokeWidth="6" />
      {Array.from({ length: 60 }, (_, i) => {
        const a = (i * 6 * Math.PI) / 180;
        const big = i % 5 === 0;
        const r1 = big ? 84 : 89, r2 = 95;
        return <line key={i} x1={110 + r1 * Math.sin(a)} y1={110 - r1 * Math.cos(a)} x2={110 + r2 * Math.sin(a)} y2={110 - r2 * Math.cos(a)} stroke={INK} strokeWidth={big ? 3 : 1.5} strokeLinecap="round" />;
      })}
      {Array.from({ length: 12 }, (_, i) => {
        const n = i + 1;
        const a = (n * 30 * Math.PI) / 180;
        return <text key={n} x={110 + 68 * Math.sin(a)} y={110 - 68 * Math.cos(a) + 8} textAnchor="middle" fontSize="22" fontWeight="700" fontFamily="Fredoka Variable, sans-serif" fill={INK}>{n}</text>;
      })}
      <line x1="110" y1="110" x2={110 + 48 * Math.sin((hourAngle * Math.PI) / 180)} y2={110 - 48 * Math.cos((hourAngle * Math.PI) / 180)} stroke={INK} strokeWidth="9" strokeLinecap="round" />
      <line x1="110" y1="110" x2={110 + 76 * Math.sin((minAngle * Math.PI) / 180)} y2={110 - 76 * Math.cos((minAngle * Math.PI) / 180)} stroke={GRAPE} strokeWidth="6" strokeLinecap="round" />
      <circle cx="110" cy="110" r="8" fill={SUN} stroke={INK} strokeWidth="3" />
    </svg>
  );
}

export function FractionBar({ parts, shaded, color = GRAPE }: { parts: number; shaded: number; color?: string }) {
  const w = 300 / parts;
  return (
    <svg viewBox="0 0 310 80" width="100%" aria-hidden="true">
      {Array.from({ length: parts }, (_, i) => (
        <rect key={i} x={5 + i * w} y="10" width={w} height="60" fill={i < shaded ? color : "#fff"} stroke={INK} strokeWidth="4" rx={i === 0 || i === parts - 1 ? 6 : 0} />
      ))}
    </svg>
  );
}

export function FractionCircle({ parts, shaded, pizza = false }: { parts: number; shaded: number; pizza?: boolean }) {
  const r = 90, cx = 100, cy = 100;
  const slice = (i: number) => {
    const a0 = (i / parts) * 2 * Math.PI - Math.PI / 2;
    const a1 = ((i + 1) / parts) * 2 * Math.PI - Math.PI / 2;
    const large = a1 - a0 > Math.PI ? 1 : 0;
    return parts === 1
      ? `M${cx - r},${cy} a${r},${r} 0 1,0 ${2 * r},0 a${r},${r} 0 1,0 ${-2 * r},0`
      : `M${cx},${cy} L${cx + r * Math.cos(a0)},${cy + r * Math.sin(a0)} A${r},${r} 0 ${large} 1 ${cx + r * Math.cos(a1)},${cy + r * Math.sin(a1)} Z`;
  };
  return (
    <svg viewBox="0 0 200 200" width="100%" style={{ maxWidth: 220 }} className="mx-auto block" aria-hidden="true">
      {pizza && <circle cx={cx} cy={cy} r={r + 6} fill="#E8A24A" stroke={INK} strokeWidth="4" />}
      {Array.from({ length: parts }, (_, i) => (
        <path key={i} d={slice(i)} fill={i < shaded ? (pizza ? "#FFD36B" : GRAPE) : pizza ? "#FFF1C2" : "#fff"} stroke={INK} strokeWidth="4" strokeLinejoin="round" />
      ))}
      {pizza && Array.from({ length: parts }, (_, i) => {
        if (i >= shaded) return null;
        const a = ((i + 0.5) / parts) * 2 * Math.PI - Math.PI / 2;
        return <circle key={`p${i}`} cx={cx + 52 * Math.cos(a)} cy={cy + 52 * Math.sin(a)} r="9" fill={CORAL} stroke={INK} strokeWidth="2.5" />;
      })}
    </svg>
  );
}

function Shape({ shape }: { shape: string }) {
  const poly = (n: number, r = 80, rot = -Math.PI / 2) =>
    Array.from({ length: n }, (_, i) => `${110 + r * Math.cos(rot + (i * 2 * Math.PI) / n)},${100 + r * Math.sin(rot + (i * 2 * Math.PI) / n)}`).join(" ");
  const common = { fill: SUN, stroke: INK, strokeWidth: 5, strokeLinejoin: "round" as const };
  let el: React.ReactNode;
  switch (shape) {
    case "triangle": el = <polygon points={poly(3, 88)} {...common} />; break;
    case "square": el = <rect x="40" y="30" width="140" height="140" rx="4" {...common} />; break;
    case "rectangle": el = <rect x="15" y="50" width="190" height="100" rx="4" {...common} />; break;
    case "circle": el = <circle cx="110" cy="100" r="80" {...common} />; break;
    case "pentagon": el = <polygon points={poly(5, 85)} {...common} />; break;
    case "hexagon": el = <polygon points={poly(6, 85, 0)} {...common} />; break;
    case "rhombus": el = <polygon points="110,15 185,100 110,185 35,100" {...common} />; break;
    case "trapezoid": el = <polygon points="60,50 160,50 205,155 15,155" {...common} />; break;
  }
  return <svg viewBox="0 0 220 200" width="100%" style={{ maxWidth: 220 }} className="mx-auto block" aria-hidden="true">{el}</svg>;
}

function BaseTen({ hundreds, tens, ones }: { hundreds: number; tens: number; ones: number }) {
  const u = 12;
  const flatW = u * 10 + 4;
  const items: React.ReactNode[] = [];
  let x = 6;
  for (let h = 0; h < hundreds; h++) {
    items.push(<g key={`h${h}`} transform={`translate(${x},6)`}><rect width={u * 10} height={u * 10} fill={GRAPE} stroke={INK} strokeWidth="3" rx="3" />{Array.from({ length: 9 }, (_, i) => <g key={i}><line x1={(i + 1) * u} y1="0" x2={(i + 1) * u} y2={u * 10} stroke={INK} strokeWidth="1" opacity=".5" /><line x1="0" y1={(i + 1) * u} x2={u * 10} y2={(i + 1) * u} stroke={INK} strokeWidth="1" opacity=".5" /></g>)}</g>);
    x += flatW + 6;
  }
  for (let t = 0; t < tens; t++) {
    items.push(<g key={`t${t}`} transform={`translate(${x},6)`}><rect width={u} height={u * 10} fill={SKY} stroke={INK} strokeWidth="3" rx="3" />{Array.from({ length: 9 }, (_, i) => <line key={i} x1="0" y1={(i + 1) * u} x2={u} y2={(i + 1) * u} stroke={INK} strokeWidth="1.2" opacity=".6" />)}</g>);
    x += u + 6;
  }
  const onesX = x + 4;
  for (let o = 0; o < ones; o++) {
    const col = Math.floor(o / 5), row = o % 5;
    items.push(<rect key={`o${o}`} x={onesX + col * (u + 6)} y={6 + (u * 10 - 5 * (u + 6)) + row * (u + 6)} width={u} height={u} fill={SUN} stroke={INK} strokeWidth="2.5" rx="2" />);
  }
  const width = onesX + Math.ceil(ones / 5) * (u + 6) + 6;
  return <svg viewBox={`0 0 ${Math.max(width, 60)} ${u * 10 + 12}`} width="100%" style={{ maxHeight: 180 }} aria-hidden="true">{items}</svg>;
}

function DotArray({ rows, cols }: { rows: number; cols: number }) {
  const gap = 30;
  return (
    <svg viewBox={`0 0 ${cols * gap + 10} ${rows * gap + 10}`} width="100%" style={{ maxHeight: 220 }} aria-hidden="true">
      {Array.from({ length: rows }, (_, r) => Array.from({ length: cols }, (_, c) => (
        <circle key={`${r}-${c}`} cx={20 + c * gap} cy={20 + r * gap} r="10" fill={r % 2 ? MINT : CORAL} stroke={INK} strokeWidth="2.5" />
      )))}
    </svg>
  );
}

function GridRect({ width, height }: { width: number; height: number }) {
  const u = 34;
  return (
    <svg viewBox={`0 0 ${width * u + 12} ${height * u + 12}`} width="100%" style={{ maxHeight: 220 }} aria-hidden="true">
      <rect x="6" y="6" width={width * u} height={height * u} fill={MINT} opacity=".35" />
      {Array.from({ length: width + 1 }, (_, i) => <line key={`v${i}`} x1={6 + i * u} y1="6" x2={6 + i * u} y2={6 + height * u} stroke={INK} strokeWidth={i === 0 || i === width ? 4 : 1.5} />)}
      {Array.from({ length: height + 1 }, (_, i) => <line key={`h${i}`} x1="6" y1={6 + i * u} x2={6 + width * u} y2={6 + i * u} stroke={INK} strokeWidth={i === 0 || i === height ? 4 : 1.5} />)}
    </svg>
  );
}

/** Cabinet-projection prism with unit-cube grid lines on its three visible faces. */
export function Prism({ l, w, h }: { l: number; w: number; h: number }) {
  const s = 30, dx = s * 0.55, dy = -s * 0.45;
  const ox = 10, oy = 10 - w * dy;
  const P = (x: number, y: number, z: number) => [ox + x * s + z * dx, oy + (h - y) * s + z * dy] as const;
  const pts = (arr: (readonly [number, number])[]) => arr.map((p) => p.join(",")).join(" ");
  const lines: React.ReactNode[] = [];
  for (let i = 0; i <= l; i++) lines.push(<line key={`f-v${i}`} x1={P(i, 0, 0)[0]} y1={P(i, 0, 0)[1]} x2={P(i, h, 0)[0]} y2={P(i, h, 0)[1]} stroke={INK} strokeWidth="1.5" />);
  for (let j = 0; j <= h; j++) lines.push(<line key={`f-h${j}`} x1={P(0, j, 0)[0]} y1={P(0, j, 0)[1]} x2={P(l, j, 0)[0]} y2={P(l, j, 0)[1]} stroke={INK} strokeWidth="1.5" />);
  for (let k = 0; k <= w; k++) {
    lines.push(<line key={`t-k${k}`} x1={P(0, h, k)[0]} y1={P(0, h, k)[1]} x2={P(l, h, k)[0]} y2={P(l, h, k)[1]} stroke={INK} strokeWidth="1.5" />);
    lines.push(<line key={`r-k${k}`} x1={P(l, 0, k)[0]} y1={P(l, 0, k)[1]} x2={P(l, h, k)[0]} y2={P(l, h, k)[1]} stroke={INK} strokeWidth="1.5" />);
  }
  for (let i = 0; i <= l; i++) lines.push(<line key={`t-i${i}`} x1={P(i, h, 0)[0]} y1={P(i, h, 0)[1]} x2={P(i, h, w)[0]} y2={P(i, h, w)[1]} stroke={INK} strokeWidth="1.5" />);
  for (let j = 0; j <= h; j++) lines.push(<line key={`r-j${j}`} x1={P(l, j, 0)[0]} y1={P(l, j, 0)[1]} x2={P(l, j, w)[0]} y2={P(l, j, w)[1]} stroke={INK} strokeWidth="1.5" />);
  const W = ox + l * s + w * dx + 10, H = oy + h * s + 10;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" style={{ maxHeight: 230 }} aria-hidden="true">
      <polygon points={pts([P(0, 0, 0), P(l, 0, 0), P(l, h, 0), P(0, h, 0)])} fill={SKY} opacity=".55" />
      <polygon points={pts([P(0, h, 0), P(l, h, 0), P(l, h, w), P(0, h, w)])} fill={SKY} opacity=".3" />
      <polygon points={pts([P(l, 0, 0), P(l, 0, w), P(l, h, w), P(l, h, 0)])} fill={SKY} opacity=".8" />
      {lines}
      <polygon points={pts([P(0, 0, 0), P(l, 0, 0), P(l, 0, w), P(l, h, w), P(0, h, w), P(0, h, 0)])} fill="none" stroke={INK} strokeWidth="4" strokeLinejoin="round" />
    </svg>
  );
}

export function Coordinate({ size, points, onPick, highlight }: { size: number; points: { label: string; x: number; y: number }[]; onPick?: (x: number, y: number) => void; highlight?: { x: number; y: number } }) {
  const u = 260 / size, o = 30;
  const X = (x: number) => o + x * u, Y = (y: number) => o + (size - y) * u;
  return (
    <svg viewBox={`0 0 ${o * 2 + 260} ${o * 2 + 260}`} width="100%" style={{ maxWidth: 340 }} className="mx-auto block touch-manipulation" aria-hidden={onPick ? undefined : true}>
      {Array.from({ length: size + 1 }, (_, i) => (
        <g key={i}>
          <line x1={X(i)} y1={Y(0)} x2={X(i)} y2={Y(size)} stroke={INK} strokeOpacity={i === 0 ? 1 : 0.18} strokeWidth={i === 0 ? 3 : 1.2} />
          <line x1={X(0)} y1={Y(i)} x2={X(size)} y2={Y(i)} stroke={INK} strokeOpacity={i === 0 ? 1 : 0.18} strokeWidth={i === 0 ? 3 : 1.2} />
          <text x={X(i)} y={Y(0) + 18} textAnchor="middle" fontSize="12" fontWeight="700" fill={INK}>{i}</text>
          {i > 0 && <text x={X(0) - 10} y={Y(i) + 4} textAnchor="end" fontSize="12" fontWeight="700" fill={INK}>{i}</text>}
        </g>
      ))}
      <text x={X(size) + 6} y={Y(0) + 4} fontSize="13" fontWeight="800" fill={GRAPE}>x</text>
      <text x={X(0) - 4} y={Y(size) - 8} fontSize="13" fontWeight="800" fill={GRAPE}>y</text>
      {onPick && Array.from({ length: (size + 1) * (size + 1) }, (_, k) => {
        const x = k % (size + 1), y = Math.floor(k / (size + 1));
        return <circle key={`h${k}`} cx={X(x)} cy={Y(y)} r={u / 2.2} fill="transparent" className="cursor-pointer" onClick={() => onPick(x, y)} />;
      })}
      {highlight && <circle cx={X(highlight.x)} cy={Y(highlight.y)} r="9" fill={SUN} stroke={INK} strokeWidth="3" pointerEvents="none" />}
      {points.map((p) => (
        <g key={p.label} pointerEvents="none">
          <circle cx={X(p.x)} cy={Y(p.y)} r="7" fill={CORAL} stroke={INK} strokeWidth="2.5" />
          <text x={X(p.x) + 9} y={Y(p.y) - 9} fontSize="17" fontWeight="800" fontFamily="Fredoka Variable, sans-serif" fill={INK}>{p.label}</text>
        </g>
      ))}
    </svg>
  );
}

function Objects({ emoji, count }: { emoji: string; count: number }) {
  return (
    <div aria-hidden="true" className="mx-auto grid w-fit grid-cols-5 gap-2 rounded-2xl border-2 border-paper-line bg-paper p-3 text-4xl leading-none sm:text-5xl">
      {Array.from({ length: count }, (_, i) => <span key={i} className="grid h-12 w-12 place-items-center sm:h-14 sm:w-14">{emoji}</span>)}
    </div>
  );
}

export function Scene({ name }: { name: SceneName }) {
  const S = (children: React.ReactNode, vb = "0 0 240 160") => <svg viewBox={vb} width="100%" style={{ maxHeight: 220 }} aria-hidden="true">{children}</svg>;
  switch (name) {
    case "desert":
      return S(<>
        <rect width="240" height="160" fill="#FFF1C2" />
        <circle cx="195" cy="38" r="20" fill={SUN} stroke={INK} strokeWidth="3" />
        <path d="M0 120c40-25 80-25 120 0s80 25 120 0v40H0Z" fill="#F5C77E" stroke={INK} strokeWidth="3" />
        <path d="M70 128V70a10 10 0 0 1 20 0v58M70 95H58a8 8 0 0 1-8-8V80M90 88h10a8 8 0 0 0 8-8v-8" fill="none" stroke={INK} strokeWidth="10" strokeLinecap="round" />
        <path d="M70 128V70a10 10 0 0 1 20 0v58M70 95H58a8 8 0 0 1-8-8V80M90 88h10a8 8 0 0 0 8-8v-8" fill="none" stroke={MINT} strokeWidth="5" strokeLinecap="round" />
      </>);
    case "arctic":
      return S(<>
        <rect width="240" height="160" fill="#DDF0FF" />
        <path d="M0 110 40 60l30 30 40-55 50 65 30-25 50 35v50H0Z" fill="#fff" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
        {[30, 90, 150, 200, 60, 180].map((x, i) => <circle key={i} cx={x} cy={20 + (i * 13) % 40} r="3" fill="#fff" stroke={INK} strokeWidth="1.5" />)}
        <rect y="130" width="240" height="30" fill="#EEF6FF" stroke={INK} strokeWidth="3" />
      </>);
    case "pond":
      return S(<>
        <rect width="240" height="160" fill="#DAF3D6" />
        <ellipse cx="120" cy="100" rx="100" ry="45" fill={SKY} stroke={INK} strokeWidth="3" />
        <path d="M90 100c10-8 20-8 30 0-10 8-20 8-30 0Zm30 0 10-7v14Z" fill={SUN} stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
        <path d="M150 115c8-6 16-6 24 0-8 6-16 6-24 0Zm24 0 8-6v12Z" fill={CORAL} stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
        <ellipse cx="60" cy="85" rx="14" ry="6" fill="#4CB944" stroke={INK} strokeWidth="2" />
      </>);
    case "magnet":
      return S(<>
        <path d="M60 30h40v60a20 20 0 0 0 40 0V30h40v60a60 60 0 0 1-120 0Z" fill={CORAL} stroke={INK} strokeWidth="4" strokeLinejoin="round" />
        <rect x="60" y="30" width="40" height="22" fill="#fff" stroke={INK} strokeWidth="4" />
        <rect x="140" y="30" width="40" height="22" fill="#fff" stroke={INK} strokeWidth="4" />
        <text x="80" y="47" textAnchor="middle" fontWeight="800" fontSize="16" fill={INK}>N</text>
        <text x="160" y="47" textAnchor="middle" fontWeight="800" fontSize="16" fill={INK}>S</text>
        {[0, 1, 2].map((i) => <path key={i} d={`M${86 + i * 28} 10h14a4 4 0 0 1 0 8h-14a4 4 0 0 1 0-8`} fill="none" stroke="#7480A0" strokeWidth="3" transform={`translate(-14,${-4 + (i % 2) * 4})`} />)}
      </>);
    case "push-pull":
      return S(<>
        <rect x="40" y="40" width="160" height="100" rx="6" fill={SUN} stroke={INK} strokeWidth="4" />
        <rect x="60" y="78" width="120" height="44" rx="4" fill="#FFE38A" stroke={INK} strokeWidth="3.5" />
        <rect x="105" y="92" width="30" height="10" rx="5" fill={INK} />
        <path d="M120 135v20" stroke={GRAPE} strokeWidth="6" strokeLinecap="round" />
        <path d="m110 145 10 12 10-12" fill="none" stroke={GRAPE} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
      </>);
    case "thermometer":
      return S(<>
        <rect x="100" y="12" width="40" height="110" rx="20" fill="#fff" stroke={INK} strokeWidth="4" />
        <circle cx="120" cy="130" r="22" fill={CORAL} stroke={INK} strokeWidth="4" />
        <rect x="112" y="55" width="16" height="78" fill={CORAL} />
        {[0, 1, 2, 3, 4].map((i) => <g key={i}><line x1="140" y1={30 + i * 20} x2="152" y2={30 + i * 20} stroke={INK} strokeWidth="3" /><text x="158" y={35 + i * 20} fontSize="13" fontWeight="700" fill={INK}>{100 - i * 20}°</text></g>)}
      </>);
    case "rain-gauge":
      return S(<>
        {[50, 80, 110, 140, 170, 200].map((x, i) => <path key={i} d={`M${x} ${15 + (i % 3) * 10}l-6 14a6 6 0 1 0 12 0Z`} fill={SKY} stroke={INK} strokeWidth="2" />)}
        <path d="M85 60h70l-10 10v80H95V70Z" fill="#fff" stroke={INK} strokeWidth="4" strokeLinejoin="round" />
        <rect x="97" y="110" width="46" height="38" fill={SKY} opacity=".7" />
        {[0, 1, 2, 3].map((i) => <line key={i} x1="95" y1={80 + i * 18} x2="108" y2={80 + i * 18} stroke={INK} strokeWidth="2.5" />)}
      </>);
    case "ramp":
      return S(<>
        <path d="M20 140h200M20 140 20 60l120 80" fill="#FFE38A" stroke={INK} strokeWidth="4" strokeLinejoin="round" />
        <circle cx="60" cy="78" r="14" fill={CORAL} stroke={INK} strokeWidth="4" />
        <path d="M150 125h60" stroke={GRAPE} strokeWidth="4" strokeDasharray="6 8" strokeLinecap="round" />
      </>);
    case "plant-life-cycle":
    case "frog-life-cycle": {
      const labels = name === "plant-life-cycle" ? ["🌰", "🌱", "🌼", "🍅"] : ["🥚", "🐟", "🐸", "🐸"];
      const pos = [[120, 32], [200, 90], [120, 140], [40, 90]];
      return S(<>
        <circle cx="120" cy="88" r="56" fill="none" stroke={INK} strokeWidth="3" strokeDasharray="8 8" />
        {pos.map(([x, y], i) => <g key={i}><circle cx={x} cy={y} r="22" fill="#fff" stroke={INK} strokeWidth="3" /><text x={x} y={y + 9} textAnchor="middle" fontSize={i === 2 && name === "frog-life-cycle" ? 16 : 24}>{labels[i]}</text></g>)}
      </>, "0 0 240 170");
    }
  }
}
