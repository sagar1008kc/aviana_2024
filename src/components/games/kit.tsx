"use client";

import { useEffect, useMemo, useState } from "react";

/** Fisher–Yates shuffle that returns a new array. */
export function shuffle<T>(items: readonly T[]): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export const pick = <T,>(items: readonly T[]): T => items[Math.floor(Math.random() * items.length)];

const COLORS = ["#8358F0", "#FFC43D", "#FF6B57", "#1FC9A0", "#3AA8F5", "#E2459A"];

/** Light, dependency-free confetti burst. Hidden from screen readers; skipped with reduced motion. */
export function Confetti({ show }: { show: boolean }) {
  const pieces = useMemo(
    () => Array.from({ length: 48 }, (_, i) => ({
      left: Math.random() * 100,
      delay: Math.random() * 0.6,
      dur: 1.6 + Math.random() * 1.2,
      color: COLORS[i % COLORS.length],
      size: 6 + Math.random() * 6,
      rot: Math.random() * 360,
    })),
    // new pieces for every burst
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [show],
  );
  if (!show) return null;
  return (
    <div className="confetti pointer-events-none fixed inset-0 z-50 overflow-hidden" aria-hidden="true">
      {pieces.map((p, i) => (
        <span key={i} className="absolute top-[-16px] block rounded-sm"
          style={{ left: `${p.left}%`, width: p.size, height: p.size * 1.6, background: p.color, transform: `rotate(${p.rot}deg)`, animation: `confetti-fall ${p.dur}s ${p.delay}s ease-in forwards` }} />
      ))}
    </div>
  );
}

/** Shows confetti for a moment whenever `trigger` changes to a truthy value. */
export function useCelebrate(trigger: unknown, ms = 2400) {
  const [show, setShow] = useState(false);
  useEffect(() => {
    if (!trigger) return;
    setShow(true);
    const t = setTimeout(() => setShow(false), ms);
    return () => clearTimeout(t);
  }, [trigger, ms]);
  return show;
}

/** A row of small score boxes. */
export function Scoreboard({ items }: { items: { label: string; value: React.ReactNode; tone?: string }[] }) {
  return (
    <dl className="flex flex-wrap justify-center gap-2">
      {items.map((it) => (
        <div key={it.label} className={`min-w-20 rounded-2xl border-2 border-ink/10 px-3 py-1.5 text-center ${it.tone ?? "bg-paper"}`}>
          <dt className="text-xs font-bold uppercase tracking-wide text-ink-mute">{it.label}</dt>
          <dd className="font-display text-2xl font-bold tabular-nums">{it.value}</dd>
        </div>
      ))}
    </dl>
  );
}

/** A big, friendly result message announced to screen readers. */
export function Banner({ tone, children }: { tone: "win" | "lose" | "info"; children: React.ReactNode }) {
  const cls = tone === "win" ? "border-mint-600 bg-mint-50 text-mint-700" : tone === "lose" ? "border-coral-500 bg-coral-50 text-coral-700" : "border-sky-500 bg-sky-50 text-sky-700";
  return <p role="status" aria-live="polite" className={`animate-pop rounded-2xl border-2 px-4 py-3 text-center font-display text-xl font-semibold ${cls}`}>{children}</p>;
}
