"use client";

import { useState } from "react";

interface Unit { id: string; name: string; toBase: (v: number) => number; fromBase: (v: number) => number }
const linear = (id: string, name: string, factor: number): Unit => ({ id, name, toBase: (v) => v * factor, fromBase: (v) => v / factor });

export const CATEGORIES: { id: string; name: string; emoji: string; units: Unit[] }[] = [
  { id: "length", name: "Length", emoji: "📏", units: [
    linear("mm", "millimeters", 0.001), linear("cm", "centimeters", 0.01), linear("m", "meters", 1), linear("km", "kilometers", 1000),
    linear("in", "inches", 0.0254), linear("ft", "feet", 0.3048), linear("yd", "yards", 0.9144), linear("mi", "miles", 1609.344),
  ] },
  { id: "weight", name: "Weight", emoji: "⚖️", units: [
    linear("g", "grams", 1), linear("kg", "kilograms", 1000), linear("oz", "ounces", 28.349523125), linear("lb", "pounds", 453.59237),
  ] },
  { id: "temperature", name: "Temperature", emoji: "🌡️", units: [
    { id: "c", name: "°C (Celsius)", toBase: (v) => v, fromBase: (v) => v },
    { id: "f", name: "°F (Fahrenheit)", toBase: (v) => ((v - 32) * 5) / 9, fromBase: (v) => (v * 9) / 5 + 32 },
    { id: "k", name: "K (Kelvin)", toBase: (v) => v - 273.15, fromBase: (v) => v + 273.15 },
  ] },
  { id: "volume", name: "Volume", emoji: "🥛", units: [
    linear("ml", "milliliters", 1), linear("l", "liters", 1000), linear("tsp", "teaspoons (US)", 4.92892159375), linear("tbsp", "tablespoons (US)", 14.78676478125),
    linear("cup", "cups (US)", 236.5882365), linear("gal", "gallons (US)", 3785.411784),
  ] },
  { id: "time", name: "Time", emoji: "⏰", units: [
    linear("s", "seconds", 1), linear("min", "minutes", 60), linear("h", "hours", 3600), linear("d", "days", 86400), linear("wk", "weeks", 604800),
  ] },
];

export function convert(value: number, categoryId: string, from: string, to: string): number {
  const cat = CATEGORIES.find((c) => c.id === categoryId)!;
  const a = cat.units.find((u) => u.id === from)!, b = cat.units.find((u) => u.id === to)!;
  return b.fromBase(a.toBase(value));
}

const nice = (v: number) => (Number.isFinite(v) ? Number(v.toPrecision(6)).toLocaleString(undefined, { maximumFractionDigits: 4 }) : "–");

export default function Converter() {
  const [cat, setCat] = useState(CATEGORIES[0]);
  const [from, setFrom] = useState("cm");
  const [to, setTo] = useState("in");
  const [value, setValue] = useState("10");
  const num = Number(value);
  const result = value.trim() !== "" && Number.isFinite(num) ? convert(num, cat.id, from, to) : NaN;
  const nameOf = (id: string) => cat.units.find((u) => u.id === id)?.name ?? id;

  const pickCat = (c: (typeof CATEGORIES)[number]) => { setCat(c); setFrom(c.units[0].id); setTo(c.units[1].id); };

  return (
    <div className="mx-auto max-w-md space-y-4">
      <div className="flex flex-wrap justify-center gap-2" role="group" aria-label="What to convert">
        {CATEGORIES.map((c) => (
          <button key={c.id} type="button" aria-pressed={cat.id === c.id} onClick={() => pickCat(c)}
            className={`min-h-11 rounded-full border-2 px-3 font-display font-semibold ${cat.id === c.id ? "border-ink bg-mint-100" : "border-ink/15 bg-white"}`}>
            <span aria-hidden="true">{c.emoji}</span> {c.name}
          </button>
        ))}
      </div>
      <div className="card-flat space-y-3 p-4">
        <label className="block"><span className="mb-1 block font-bold">Number</span>
          <input className="field text-2xl" inputMode="decimal" value={value} onChange={(e) => setValue(e.target.value)} />
        </label>
        <div className="grid grid-cols-[1fr_auto_1fr] items-end gap-2">
          <label className="block"><span className="mb-1 block font-bold">From</span>
            <select className="field" value={from} onChange={(e) => setFrom(e.target.value)}>{cat.units.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}</select>
          </label>
          <button type="button" className="mb-1 grid h-11 w-11 place-items-center rounded-full border-2 border-ink bg-white text-xl" aria-label="Swap units" onClick={() => { setFrom(to); setTo(from); }}>⇄</button>
          <label className="block"><span className="mb-1 block font-bold">To</span>
            <select className="field" value={to} onChange={(e) => setTo(e.target.value)}>{cat.units.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}</select>
          </label>
        </div>
      </div>
      <p role="status" aria-live="polite" className="rounded-blob border-2 border-ink bg-sky-50 p-4 text-center font-display text-2xl font-bold">
        {Number.isFinite(result) ? <>{nice(num)} {nameOf(from)} = <span className="text-sky-700">{nice(result)}</span> {nameOf(to)}</> : "Type a number to convert"}
      </p>
    </div>
  );
}
