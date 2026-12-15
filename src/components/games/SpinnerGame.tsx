"use client";

import { useEffect, useRef, useState } from "react";
import { Banner, Confetti, Scoreboard, useCelebrate } from "./kit";

const EMOJIS = ["🍒", "🍋", "🍉", "💎", "⭐", "🍀", "🍇", "🍎", "🥝", "🍍"];
const rand = () => Math.floor(Math.random() * EMOJIS.length);

/** 3 diamonds 1000 · 3 of a kind 200 · a pair with a diamond 100 · any pair 50 · otherwise 0. */
export function spinPoints(row: string[]): number {
  const [l, m, r] = row;
  const hasDiamond = row.includes("💎");
  if (l === m && m === r) return l === "💎" ? 1000 : 200;
  if (l === m || m === r || l === r) return hasDiamond ? 100 : 50;
  return 0;
}

export default function SpinnerGame() {
  const [row, setRow] = useState<number[]>([0, 1, 2]);
  const rowRef = useRef(row);
  const [spinning, setSpinning] = useState(false);
  const [points, setPoints] = useState<number | null>(null);
  const [total, setTotal] = useState(0);
  const [history, setHistory] = useState<{ result: string[]; points: number }[]>([]);
  const celebrate = useCelebrate(points && points >= 200 ? history.length : null);

  useEffect(() => {
    if (!spinning) return;
    const id = setInterval(() => { const n = [rand(), rand(), rand()]; rowRef.current = n; setRow(n); }, 90);
    return () => clearInterval(id);
  }, [spinning]);

  const start = () => { setSpinning(true); setPoints(null); };
  const stop = () => {
    setSpinning(false);
    const result = rowRef.current.map((i) => EMOJIS[i]);
    const p = spinPoints(result);
    setPoints(p);
    setTotal((t) => t + p);
    setHistory((h) => [{ result, points: p }, ...h].slice(0, 10));
  };

  return (
    <div className="mx-auto flex max-w-md flex-col items-center gap-4">
      <Scoreboard items={[{ label: "This spin", value: points ?? "–", tone: "bg-sun-50" }, { label: "Total", value: total, tone: "bg-mint-50" }]} />
      <p className="text-center font-display text-lg font-semibold">Spin, then stop. Try to land on 💎 diamonds!</p>
      <div className="flex gap-2 rounded-blob border-2 border-ink bg-grape-600 p-3 shadow-pop" aria-label={spinning ? "Spinning" : `Result: ${row.map((i) => EMOJIS[i]).join(" ")}`} role="img">
        {row.map((i, k) => (
          <span key={k} className={`grid h-24 w-20 place-items-center rounded-2xl border-2 border-ink bg-white text-6xl sm:h-28 sm:w-24 ${!spinning && points !== null && points > 0 ? "bg-sun-50" : ""}`} aria-hidden="true">{EMOJIS[i]}</span>
        ))}
      </div>
      <div className="flex gap-4">
        <button type="button" onClick={start} disabled={spinning} className="grid h-20 w-20 place-items-center rounded-full border-2 border-ink bg-coral-600 font-display text-xl font-bold text-white shadow-pop active:translate-y-[3px] active:shadow-none disabled:opacity-50">Spin</button>
        <button type="button" onClick={stop} disabled={!spinning} className="grid h-20 w-20 place-items-center rounded-full border-2 border-ink bg-mint-500 font-display text-xl font-bold text-ink shadow-pop active:translate-y-[3px] active:shadow-none disabled:opacity-50">Stop</button>
      </div>
      {points !== null && <Banner tone={points > 0 ? "win" : "info"}>{points >= 1000 ? "THREE DIAMONDS! +1000 💎" : points > 0 ? `+${points} points!` : "No match this time. Spin again!"}</Banner>}
      <details className="w-full rounded-2xl border-2 border-paper-line bg-white p-3">
        <summary className="cursor-pointer font-display text-lg font-semibold">How points work</summary>
        <ul className="mt-2 space-y-1 text-ink-soft">
          <li>💎💎💎 Three diamonds: 1000</li><li>Three the same: 200</li><li>A pair with a 💎: 100</li><li>Any pair: 50</li>
        </ul>
      </details>
      {history.length > 0 && (
        <div className="w-full">
          <h3 className="mb-1 text-center font-display text-lg font-semibold">Last {history.length} spin{history.length === 1 ? "" : "s"}</h3>
          <ol className="max-h-56 divide-y-2 divide-paper-line overflow-y-auto rounded-2xl border-2 border-paper-line bg-white">
            {history.map((h, i) => <li key={history.length - i} className="flex justify-between px-4 py-2"><span className="text-xl">{h.result.join(" ")}</span><span className="font-bold">{h.points} pts</span></li>)}
          </ol>
        </div>
      )}
      <Confetti show={celebrate} />
    </div>
  );
}
