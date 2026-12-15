"use client";

import { useState } from "react";

/**
 * Safe arithmetic: numbers, + − × ÷, parentheses and unary minus.
 * A tiny recursive-descent parser instead of eval(). Returns null for anything invalid.
 */
export function calculate(expr: string): number | null {
  const src = expr.replace(/×/g, "*").replace(/÷/g, "/").replace(/−/g, "-").replace(/\s+/g, "");
  let i = 0;
  const peek = () => src[i];
  const number = (): number | null => {
    const m = /^\d*\.?\d+|^\d+\./.exec(src.slice(i));
    if (!m) return null;
    i += m[0].length;
    return parseFloat(m[0]);
  };
  const factor = (): number | null => {
    if (peek() === "-") { i++; const f = factor(); return f === null ? null : -f; }
    if (peek() === "+") { i++; return factor(); }
    if (peek() === "(") { i++; const v = sum(); if (v === null || peek() !== ")") return null; i++; return v; }
    return number();
  };
  const product = (): number | null => {
    let v = factor();
    while (v !== null && (peek() === "*" || peek() === "/")) {
      const op = src[i++]; const r = factor();
      if (r === null) return null;
      v = op === "*" ? v * r : v / r;
    }
    return v;
  };
  const sum = (): number | null => {
    let v = product();
    while (v !== null && (peek() === "+" || peek() === "-")) {
      const op = src[i++]; const r = product();
      if (r === null) return null;
      v = op === "+" ? v + r : v - r;
    }
    return v;
  };
  if (!src) return null;
  const v = sum();
  if (v === null || i !== src.length || !Number.isFinite(v)) return null;
  return Math.round(v * 1e10) / 1e10;
}

const KEYS = ["7", "8", "9", "÷", "4", "5", "6", "×", "1", "2", "3", "−", "0", ".", "=", "+"];

export default function Calculator() {
  const [input, setInput] = useState("");
  const [result, setResult] = useState("");

  const press = (k: string) => {
    if (k === "=") { const v = calculate(input); setResult(v === null ? "Oops, check the sum" : String(v)); return; }
    setInput((s) => s + k);
  };

  return (
    <div className="mx-auto w-full max-w-xs">
      <div className="mb-3 rounded-2xl border-2 border-ink bg-ink p-4 text-right text-white">
        <output className="block min-h-7 break-all text-xl text-white/80" aria-label="Sum">{input || "0"}</output>
        <output className="block min-h-10 break-all font-display text-4xl font-bold" aria-live="polite" aria-label="Answer">{result}</output>
      </div>
      <div className="grid grid-cols-4 gap-2">
        {KEYS.map((k) => (
          <button key={k} type="button" onClick={() => press(k)} aria-label={k === "÷" ? "divide" : k === "×" ? "times" : k === "−" ? "minus" : k === "=" ? "equals" : k === "." ? "point" : k}
            className={`min-h-14 rounded-2xl border-2 border-ink font-display text-2xl font-bold shadow-pop-sm active:translate-y-[2px] active:shadow-none ${k === "=" ? "bg-sun-500" : /[÷×−+]/.test(k) ? "bg-grape-100" : "bg-white"}`}>{k}</button>
        ))}
        <button type="button" onClick={() => setInput((s) => s.slice(0, -1))} className="col-span-2 min-h-12 rounded-2xl border-2 border-ink bg-white font-display text-lg font-semibold shadow-pop-sm">⌫ Back</button>
        <button type="button" onClick={() => { setInput(""); setResult(""); }} className="col-span-2 min-h-12 rounded-2xl border-2 border-ink bg-coral-700 font-display text-lg font-semibold text-white shadow-pop-sm">Clear</button>
      </div>
    </div>
  );
}
