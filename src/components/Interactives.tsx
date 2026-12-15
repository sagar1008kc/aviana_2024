"use client";

import { useMemo, useState } from "react";
import type { LessonInteractive } from "@/content/types";
import { Clock, Coordinate, FractionBar, FractionCircle, Prism } from "./MediaView";
import { Icon } from "./Icon";

function Stepper({ label, value, min, max, step = 1, onChange }: { label: string; value: number; min: number; max: number; step?: number; onChange: (n: number) => void }) {
  return (
    <div className="flex items-center gap-2">
      <span className="min-w-20 text-sm font-extrabold text-ink-soft">{label}</span>
      <button type="button" className="btn btn-ghost btn-sm !min-w-11 !px-2" onClick={() => onChange(Math.max(min, value - step))} disabled={value <= min} aria-label={`Decrease ${label}`}>−</button>
      <output className="min-w-12 text-center font-display text-2xl font-semibold" aria-live="polite" aria-label={label}>{value}</output>
      <button type="button" className="btn btn-ghost btn-sm !min-w-11 !px-2" onClick={() => onChange(Math.min(max, value + step))} disabled={value >= max} aria-label={`Increase ${label}`}>+</button>
    </div>
  );
}

const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);

export function LessonInteractiveView({ spec }: { spec: LessonInteractive }) {
  switch (spec.kind) {
    case "fraction-builder": return <FractionBuilder maxParts={spec.maxParts} />;
    case "number-line": return <NumberLine min={spec.min} max={spec.max} step={spec.step} />;
    case "array-builder": return <ArrayBuilder maxRows={spec.maxRows} maxCols={spec.maxCols} />;
    case "place-value": return <PlaceValue max={spec.max} />;
    case "clock-setter": return <ClockSetter />;
    case "area-builder": return <AreaBuilder max={spec.max} />;
    case "coordinate-explorer": return <CoordinateExplorer size={spec.size} />;
    case "volume-builder": return <VolumeBuilder max={spec.max} />;
    case "decimal-slider": return <DecimalSlider />;
    case "sort-cards": return <SortCards prompt={spec.prompt} groups={spec.groups} />;
  }
}

function FractionBuilder({ maxParts }: { maxParts: number }) {
  const [parts, setParts] = useState(Math.min(4, maxParts));
  const [shaded, setShaded] = useState(1);
  const s = Math.min(shaded, parts);
  const g = gcd(s, parts);
  return (
    <div className="grid items-center gap-5 sm:grid-cols-2">
      <div className="space-y-3">
        <Stepper label="Equal parts" value={parts} min={1} max={maxParts} onChange={(n) => { setParts(n); setShaded((x) => Math.min(x, n)); }} />
        <Stepper label="Shaded" value={s} min={0} max={parts} onChange={setShaded} />
        <p className="font-display text-3xl font-semibold" aria-live="polite">
          <span className="text-grape-600">{s}</span>/<span className="text-coral-600">{parts}</span>
          {g > 1 && s > 0 && <span className="ml-3 text-xl text-ink-soft">= {s / g}/{parts / g}</span>}
        </p>
        <p className="text-sm text-ink-soft">The bottom number counts all the equal parts. The top counts the shaded parts.</p>
      </div>
      <div className="space-y-3">
        <FractionCircle parts={parts} shaded={s} pizza />
        <FractionBar parts={parts} shaded={s} />
      </div>
    </div>
  );
}

function NumberLine({ min, max, step }: { min: number; max: number; step: number }) {
  const [value, setValue] = useState(Math.round((min + max) / 2 / step) * step);
  const [hops, setHops] = useState<number[]>([]);
  const ticks = useMemo(() => { const out: number[] = []; for (let v = min; v <= max; v += step) out.push(v); return out; }, [min, max, step]);
  const X = (v: number) => 20 + ((v - min) / (max - min)) * 560;
  const jump = (d: number) => {
    const nv = Math.max(min, Math.min(max, value + d));
    if (nv !== value) { setHops((h) => [...h.slice(-4), value]); setValue(nv); }
  };
  const jumps = step === 1 ? [1, 2, 5, 10] : [step, step * 5];
  return (
    <div className="space-y-4">
      <svg viewBox="0 0 600 90" width="100%" aria-hidden="true">
        <line x1="20" y1="60" x2="580" y2="60" stroke="#1D1640" strokeWidth="4" strokeLinecap="round" />
        {ticks.map((t) => <g key={t}><line x1={X(t)} y1="52" x2={X(t)} y2="68" stroke="#1D1640" strokeWidth="2.5" /><text x={X(t)} y="86" textAnchor="middle" fontSize="13" fontWeight="700" fill="#1D1640">{t}</text></g>)}
        {hops.map((h, i) => { const to = i === hops.length - 1 ? value : hops[i + 1]; const mid = (X(h) + X(to)) / 2; return <path key={i} d={`M${X(h)} 52 Q${mid} ${10} ${X(to)} 52`} fill="none" stroke="#FFC43D" strokeWidth="3" strokeDasharray="5 5" />; })}
        <circle cx={X(value)} cy="60" r="12" fill="#8358F0" stroke="#1D1640" strokeWidth="3" className="transition-all duration-300" />
      </svg>
      <p className="text-center font-display text-3xl font-semibold" aria-live="polite">You are at {value}</p>
      <div className="flex flex-wrap justify-center gap-2">
        {jumps.map((j) => <button key={`m${j}`} className="btn btn-ghost btn-sm" onClick={() => jump(-j)}>− {j}</button>)}
        {jumps.map((j) => <button key={`p${j}`} className="btn btn-sun btn-sm" onClick={() => jump(j)}>+ {j}</button>)}
      </div>
    </div>
  );
}

function ArrayBuilder({ maxRows, maxCols }: { maxRows: number; maxCols: number }) {
  const [rows, setRows] = useState(3);
  const [cols, setCols] = useState(4);
  return (
    <div className="grid items-center gap-5 sm:grid-cols-2">
      <div className="space-y-3">
        <Stepper label="Rows" value={rows} min={1} max={maxRows} onChange={setRows} />
        <Stepper label="In each row" value={cols} min={1} max={maxCols} onChange={setCols} />
        <p className="font-display text-3xl font-semibold" aria-live="polite">{rows} × {cols} = {rows * cols}</p>
        <p className="text-ink-soft">Division fact: {rows * cols} ÷ {rows} = {cols}</p>
      </div>
      <div className="grid justify-center gap-1.5" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1.75rem))` }} aria-hidden="true">
        {Array.from({ length: rows * cols }, (_, i) => <span key={i} className={`h-7 w-7 rounded-full border-2 border-ink ${Math.floor(i / cols) % 2 ? "bg-mint-500" : "bg-coral-500"}`} />)}
      </div>
    </div>
  );
}

function PlaceValue({ max }: { max: number }) {
  const [n, setN] = useState(Math.min(36, max));
  const h = Math.floor(n / 100), t = Math.floor((n % 100) / 10), o = n % 10;
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-4">
        <Stepper label="Number" value={n} min={0} max={max} onChange={setN} />
        <div className="flex gap-2">
          {max >= 100 && <button className="btn btn-ghost btn-sm" onClick={() => setN(Math.min(max, n + 100))}>+100</button>}
          <button className="btn btn-ghost btn-sm" onClick={() => setN(Math.min(max, n + 10))}>+10</button>
          <button className="btn btn-ghost btn-sm" onClick={() => setN(Math.max(0, n - 10))}>−10</button>
        </div>
      </div>
      <div className="grid grid-cols-3 gap-2 text-center">
        {max >= 100 && <div className="rounded-2xl bg-grape-100 p-3"><p className="text-sm font-bold">Hundreds</p><p className="font-display text-4xl font-bold">{h}</p></div>}
        <div className="rounded-2xl bg-sky-100 p-3"><p className="text-sm font-bold">Tens</p><p className="font-display text-4xl font-bold">{t}</p></div>
        <div className="rounded-2xl bg-sun-100 p-3"><p className="text-sm font-bold">Ones</p><p className="font-display text-4xl font-bold">{o}</p></div>
      </div>
      <p className="text-center font-display text-2xl font-semibold" aria-live="polite">{[h && `${h * 100}`, t && `${t * 10}`, `${o}`].filter(Boolean).join(" + ")} = {n}</p>
    </div>
  );
}

function ClockSetter() {
  const [h, setH] = useState(3);
  const [m, setM] = useState(30);
  const words = m === 0 ? `${h} o'clock` : m === 30 ? `half past ${h}` : m === 15 ? `quarter past ${h}` : m === 45 ? `quarter to ${(h % 12) + 1}` : `${m} minutes past ${h}`;
  return (
    <div className="grid items-center gap-5 sm:grid-cols-2">
      <Clock hour={h} minute={m} />
      <div className="space-y-3">
        <Stepper label="Hour" value={h} min={1} max={12} onChange={setH} />
        <Stepper label="Minutes" value={m} min={0} max={55} step={5} onChange={setM} />
        <p className="font-display text-4xl font-semibold" aria-live="polite">{h}:{String(m).padStart(2, "0")}</p>
        <p className="text-lg text-ink-soft">That&apos;s {words}.</p>
      </div>
    </div>
  );
}

function AreaBuilder({ max }: { max: number }) {
  const [w, setW] = useState(4);
  const [h, setH] = useState(3);
  return (
    <div className="grid items-center gap-5 sm:grid-cols-2">
      <div className="space-y-3">
        <Stepper label="Length" value={w} min={1} max={max} onChange={setW} />
        <Stepper label="Width" value={h} min={1} max={max} onChange={setH} />
        <p className="font-display text-2xl font-semibold" aria-live="polite">Area: {w} × {h} = <span className="text-mint-700">{w * h} square units</span></p>
        <p className="font-display text-2xl font-semibold">Perimeter: <span className="text-grape-600">{2 * (w + h)} units</span></p>
      </div>
      <div className="grid justify-center" style={{ gridTemplateColumns: `repeat(${w}, minmax(0, 1.9rem))` }} aria-hidden="true">
        {Array.from({ length: w * h }, (_, i) => <span key={i} className="h-[1.9rem] w-[1.9rem] border border-ink/40 bg-mint-200" />)}
      </div>
    </div>
  );
}

function CoordinateExplorer({ size }: { size: number }) {
  const [p, setP] = useState<{ x: number; y: number } | null>(null);
  const [gx, setGx] = useState(2);
  const [gy, setGy] = useState(3);
  return (
    <div className="grid items-center gap-5 sm:grid-cols-2">
      <Coordinate size={size} points={[{ label: "★", x: gx, y: gy }]} onPick={(x, y) => setP({ x, y })} highlight={p ?? undefined} />
      <div className="space-y-3">
        <p className="text-lg">Tap the grid, or move the star:</p>
        <Stepper label="x (over)" value={gx} min={0} max={size} onChange={setGx} />
        <Stepper label="y (up)" value={gy} min={0} max={size} onChange={setGy} />
        <p className="font-display text-2xl font-semibold" aria-live="polite">Star: ({gx}, {gy})</p>
        {p && <p className="font-display text-2xl font-semibold text-sun-700">You tapped ({p.x}, {p.y}){p.x === gx && p.y === gy ? " — you found the star! ⭐" : ""}</p>}
      </div>
    </div>
  );
}

function VolumeBuilder({ max }: { max: number }) {
  const [l, setL] = useState(3), [w, setW] = useState(2), [h, setH] = useState(2);
  return (
    <div className="grid items-center gap-5 sm:grid-cols-2">
      <Prism l={l} w={w} h={h} />
      <div className="space-y-3">
        <Stepper label="Length" value={l} min={1} max={max} onChange={setL} />
        <Stepper label="Width" value={w} min={1} max={max} onChange={setW} />
        <Stepper label="Height" value={h} min={1} max={max} onChange={setH} />
        <p className="font-display text-2xl font-semibold" aria-live="polite">{l} × {w} × {h} = <span className="text-sky-700">{l * w * h} cubic units</span></p>
      </div>
    </div>
  );
}

function DecimalSlider() {
  const [cents, setCents] = useState(347);
  const v = cents / 100;
  const digits = v.toFixed(2).split("");
  return (
    <div className="space-y-4">
      <label className="block">
        <span className="text-sm font-extrabold text-ink-soft">Slide to choose a decimal</span>
        <input type="range" min={0} max={999} value={cents} onChange={(e) => setCents(Number(e.target.value))} className="mt-2 w-full accent-grape-600" aria-valuetext={v.toFixed(2)} />
      </label>
      <p className="text-center font-display text-5xl font-semibold" aria-live="polite">{v.toFixed(2)}</p>
      <div className="grid grid-cols-3 gap-2 text-center">
        <div className="rounded-2xl bg-grape-100 p-3"><p className="text-sm font-bold">Ones</p><p className="font-display text-3xl font-bold">{digits[0]}</p></div>
        <div className="rounded-2xl bg-sky-100 p-3"><p className="text-sm font-bold">Tenths</p><p className="font-display text-3xl font-bold">{digits[2]}</p></div>
        <div className="rounded-2xl bg-sun-100 p-3"><p className="text-sm font-bold">Hundredths</p><p className="font-display text-3xl font-bold">{digits[3]}</p></div>
      </div>
      <p className="text-center text-lg">× 10 = <strong>{(v * 10).toFixed(1)}</strong> · ÷ 10 = <strong>{(v / 10).toFixed(3)}</strong></p>
    </div>
  );
}

function SortCards({ prompt, groups }: { prompt: string; groups: { label: string; items: string[] }[] }) {
  const all = useMemo(() => {
    const items = groups.flatMap((g) => g.items);
    // Deterministic interleave so the answer isn't in reading order.
    return items.map((x, i) => ({ x, k: (i * 7919) % 101 })).sort((a, b) => a.k - b.k).map((o) => o.x);
  }, [groups]);
  const [placed, setPlaced] = useState<Record<string, string>>({});
  const [checked, setChecked] = useState(false);
  const correctGroup = (item: string) => groups.find((g) => g.items.includes(item))!.label;
  const score = all.filter((i) => placed[i] === correctGroup(i)).length;
  return (
    <div className="space-y-4">
      <p className="font-display text-xl font-semibold">{prompt}</p>
      <ul className="space-y-2">
        {all.map((item) => {
          const ok = checked && placed[item] === correctGroup(item);
          const bad = checked && placed[item] !== correctGroup(item);
          return (
            <li key={item} className={`flex flex-wrap items-center gap-2 rounded-2xl border-2 bg-white p-2 pl-3 ${ok ? "border-mint-600 bg-mint-50" : bad ? "border-coral-600 bg-coral-50" : "border-ink/15"}`}>
              <span className="flex-1 font-bold">{item}</span>
              <div role="group" aria-label={`Sort "${item}"`} className="flex flex-wrap gap-1">
                {groups.map((g) => (
                  <button key={g.label} type="button" aria-pressed={placed[item] === g.label} onClick={() => { setChecked(false); setPlaced((p) => ({ ...p, [item]: g.label })); }}
                    className={`rounded-xl border-2 px-3 py-2 text-sm font-extrabold ${placed[item] === g.label ? "border-ink bg-grape-500 text-white" : "border-ink/20 bg-paper"}`}>{g.label}</button>
                ))}
              </div>
              {checked && bad && <span className="w-full text-sm font-bold text-coral-700">Try: {correctGroup(item)}</span>}
            </li>
          );
        })}
      </ul>
      <div className="flex items-center gap-3">
        <button className="btn btn-primary btn-sm" disabled={Object.keys(placed).length < all.length} onClick={() => setChecked(true)}>Check my sorting</button>
        {checked && <p className="font-bold" aria-live="polite">{score === all.length ? <span className="text-mint-700"><Icon name="sparkle" className="inline" /> All {score} correct!</span> : `${score} of ${all.length} correct — fix the red ones.`}</p>}
      </div>
    </div>
  );
}
