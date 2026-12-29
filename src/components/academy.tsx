"use client";

import { useEffect, useMemo, useState } from "react";
import type { Tier } from "@/lib/powers";
import { Icon } from "./Icon";

const TIER_FILL: Record<Tier, { ring: string; core: string; ribbon: string; label: string }> = {
  none: { ring: "#E6E8F0", core: "#F5F6FA", ribbon: "#CDD1E0", label: "Locked" },
  bronze: { ring: "#D98A4E", core: "#FBE3CF", ribbon: "#B8692F", label: "Bronze" },
  silver: { ring: "#A9B4C8", core: "#EEF2F8", ribbon: "#7F8BA3", label: "Silver" },
  gold: { ring: "#F5B921", core: "#FFF3C4", ribbon: "#D9960B", label: "Gold" },
};

/** Rosette badge in the style of the book's badge collection, filled by tier. */
export function BadgeRosette({ name, tier, size = 110, glow = false }: { name: string; tier: Tier; size?: number; glow?: boolean }) {
  const f = TIER_FILL[tier];
  const locked = tier === "none";
  const points = Array.from({ length: 28 }, (_, i) => {
    const a = (i / 28) * Math.PI * 2;
    const r = i % 2 ? 40 : 46;
    return `${60 + r * Math.cos(a)},${52 + r * Math.sin(a)}`;
  }).join(" ");
  return (
    <svg width={size} height={size * 1.15} viewBox="0 0 120 138" role="img" aria-label={`${name} badge: ${f.label}`} className={glow ? "drop-shadow-[0_0_18px_rgba(255,196,61,.9)]" : ""}>
      <path d="M38 80 26 132l18-10 10 14 10-46Z" fill={f.ribbon} stroke="#1D1640" strokeWidth="3" strokeLinejoin="round" />
      <path d="M82 80l12 52-18-10-10 14-10-46Z" fill={f.ribbon} stroke="#1D1640" strokeWidth="3" strokeLinejoin="round" />
      <polygon points={points} fill={f.ring} stroke="#1D1640" strokeWidth="3" strokeLinejoin="round" />
      <circle cx="60" cy="52" r="32" fill={f.core} stroke="#1D1640" strokeWidth="2.5" strokeDasharray={locked ? "5 5" : undefined} />
      <path d="m60 30 5 10 11 1.6-8 7.8 2 11-10-5.3-10 5.3 2-11-8-7.8 11-1.6Z" fill={locked ? "#fff" : "#FFC43D"} stroke="#1D1640" strokeWidth="2.5" strokeLinejoin="round" />
      <text x="60" y="76" textAnchor="middle" fontFamily="Fredoka Variable, sans-serif" fontWeight="700" fontSize="9.5" fill="#1D1640" textLength={Math.min(name.length * 6, 54)} lengthAdjust="spacingAndGlyphs">{name.toUpperCase()}</text>
      {locked && <g transform="translate(78 4)"><circle cx="12" cy="12" r="12" fill="#fff" stroke="#1D1640" strokeWidth="2.5" /><path d="M7 12h10v8H7zM9 12V9a3 3 0 0 1 6 0v3" fill="none" stroke="#1D1640" strokeWidth="2" /></g>}
    </svg>
  );
}

export function TierStars({ tier }: { tier: Tier }) {
  const n = { none: 0, bronze: 1, silver: 2, gold: 3 }[tier];
  return (
    <span className="inline-flex gap-0.5" aria-label={`${n} of 3 stars`} role="img">
      {[0, 1, 2].map((i) => <span key={i} aria-hidden="true" className={i < n ? "text-sun-500 drop-shadow-[0_1px_0_#1D1640]" : "text-ink/15"}>★</span>)}
    </span>
  );
}

/** A burst of CSS confetti; respects reduced motion via the global rule. */
export function Confetti({ count = 60 }: { count?: number }) {
  const pieces = useMemo(() => Array.from({ length: count }, (_, i) => ({
    left: Math.random() * 100, delay: Math.random() * 0.6, dur: 1.6 + Math.random() * 1.4, rot: Math.random() * 360,
    color: ["#FF6B57", "#FFC43D", "#1FC9A0", "#3AA8F5", "#8358F0", "#E2459A"][i % 6], w: 6 + Math.random() * 6,
  })), [count]);
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-50 overflow-hidden">
      <style>{`@keyframes avy-fall{0%{transform:translateY(-10vh) rotate(0)}100%{transform:translateY(110vh) rotate(720deg)}}`}</style>
      {pieces.map((p, i) => (
        <span key={i} style={{ left: `${p.left}%`, width: p.w, height: p.w * 1.6, background: p.color, animation: `avy-fall ${p.dur}s ${p.delay}s ease-in forwards`, transform: `rotate(${p.rot}deg)` }} className="absolute -top-4 rounded-sm" />
      ))}
    </div>
  );
}

/**
 * "Read to me" for early readers. Uses only on-device voices so no text leaves
 * the device; hides itself if none are available.
 */
export function useReadAloud() {
  const [voice, setVoice] = useState<SpeechSynthesisVoice | null>(null);
  const [speaking, setSpeaking] = useState(false);
  useEffect(() => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    const pick = () => {
      const local = window.speechSynthesis.getVoices().filter((v) => v.localService && v.lang.toLowerCase().startsWith("en"));
      setVoice(local.find((v) => v.lang === "en-US") ?? local[0] ?? null);
    };
    pick();
    window.speechSynthesis.addEventListener("voiceschanged", pick);
    return () => { window.speechSynthesis.removeEventListener("voiceschanged", pick); window.speechSynthesis.cancel(); };
  }, []);
  const speak = (text: string) => {
    if (!voice) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.voice = voice;
    u.rate = 0.92;
    u.pitch = 1.05;
    u.onend = () => setSpeaking(false);
    u.onerror = () => setSpeaking(false);
    setSpeaking(true);
    window.speechSynthesis.speak(u);
  };
  const stop = () => { window.speechSynthesis?.cancel(); setSpeaking(false); };
  return { available: !!voice, speak, stop, speaking };
}

export function ReadButton({ text, read }: { text: string; read: ReturnType<typeof useReadAloud> }) {
  if (!read.available) return null;
  return (
    <button type="button" onClick={() => (read.speaking ? read.stop() : read.speak(text))} className="inline-flex min-h-11 items-center gap-1 rounded-full border-2 border-ink/20 bg-white px-3 text-sm font-extrabold text-ink-soft hover:border-ink" aria-label={read.speaking ? "Stop reading" : "Read this to me"}>
      <span aria-hidden="true">{read.speaking ? "⏹" : "🔊"}</span> {read.speaking ? "Stop" : "Read to me"}
    </button>
  );
}
