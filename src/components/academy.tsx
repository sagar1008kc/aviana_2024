"use client";

import { useEffect, useMemo, useState } from "react";
import { CHARACTERS, type CharacterId } from "@/content/powers";
import type { Tier } from "@/lib/powers";
import { Icon } from "./Icon";

export type Face = "happy" | "sad" | "mad" | "wow" | "think";

/** Original character portraits (head & shoulders) that change expression. */
export function Avatar({ who, face = "happy", size = 64 }: { who: CharacterId; face?: Face; size?: number }) {
  const c = CHARACTERS[who];
  if (c.hairStyle === "none") {
    return (
      <span className="grid shrink-0 place-items-center rounded-full border-2 border-ink bg-sun-100" style={{ width: size, height: size }} aria-hidden="true">
        <Icon name="book" size={size * 0.5} />
      </span>
    );
  }
  const hair = c.hair;
  const mouth = {
    happy: <path d="M40 60c4 5 16 5 20 0" stroke="#1D1640" strokeWidth="3" fill="none" strokeLinecap="round" />,
    sad: <path d="M41 64c4-5 14-5 18 0" stroke="#1D1640" strokeWidth="3" fill="none" strokeLinecap="round" />,
    mad: <path d="M41 62h18" stroke="#1D1640" strokeWidth="3" strokeLinecap="round" />,
    wow: <ellipse cx="50" cy="62" rx="5" ry="6" fill="#1D1640" />,
    think: <path d="M43 62c3-2 9 2 14-1" stroke="#1D1640" strokeWidth="3" fill="none" strokeLinecap="round" />,
  }[face];
  const brows = face === "mad" ? <><path d="M33 39l10 4M67 39l-10 4" stroke="#1D1640" strokeWidth="3" strokeLinecap="round" /></>
    : face === "sad" ? <><path d="M34 43l9-3M66 43l-9-3" stroke="#1D1640" strokeWidth="3" strokeLinecap="round" /></> : null;
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" aria-hidden="true" className="shrink-0">
      <circle cx="50" cy="50" r="48" fill="#FFF8EE" stroke="#1D1640" strokeWidth="3" />
      <clipPath id={`clip-${who}`}><circle cx="50" cy="50" r="46.5" /></clipPath>
      <g clipPath={`url(#clip-${who})`}>
        {c.hairStyle === "long" && <path d="M22 50c0-24 12-34 28-34s28 10 28 34v40H22Z" fill={hair} />}
        <path d="M18 100c2-16 14-24 32-24s30 8 32 24Z" fill={c.shirt} stroke="#1D1640" strokeWidth="3" />
        <rect x="44" y="64" width="12" height="14" fill={c.skin} />
        <ellipse cx="50" cy="48" rx="22" ry="24" fill={c.skin} stroke="#1D1640" strokeWidth="3" />
        {c.hairStyle === "long" && <path d="M28 44c2-14 10-22 22-22s20 8 22 22c-8-6-16-9-22-9s-14 3-22 9Z" fill={hair} />}
        {c.hairStyle === "short" && <path d="M28 44c0-16 10-23 22-23s22 7 22 23c-6-7-14-10-22-10s-16 3-22 10Z" fill={hair} />}
        {c.hairStyle === "curly" && <path d="M27 44c-3-14 6-24 14-23 3-5 15-5 18 0 8-1 17 9 14 23-4-6-13-9-23-9s-19 3-23 9Z" fill={hair} />}
        {c.hairStyle === "spiky" && <path d="M28 42l2-14 6 6 4-11 6 8 5-11 5 11 6-8 4 11 6-6 2 14c-6-5-14-7-22-7s-16 2-24 7Z" fill={hair} />}
        {c.hairStyle === "puffs" && <><circle cx="26" cy="26" r="11" fill={hair} /><circle cx="74" cy="26" r="11" fill={hair} /><path d="M28 42c0-14 10-20 22-20s22 6 22 20c-6-6-14-8-22-8s-16 2-22 8Z" fill={hair} /></>}
        {c.hairStyle === "bun" && <><circle cx="50" cy="16" r="9" fill={hair} /><path d="M28 44c0-16 10-22 22-22s22 6 22 22c-6-7-14-10-22-10s-16 3-22 10Z" fill={hair} /></>}
        {c.hairStyle === "bald" && <path d="M28 46c-2-6 0-12 3-14M72 46c2-6 0-12-3-14" stroke={hair} strokeWidth="5" strokeLinecap="round" />}
        {brows}
        <circle cx="41" cy="48" r="3.4" fill="#1D1640" />
        <circle cx="59" cy="48" r="3.4" fill="#1D1640" />
        {c.glasses && <><circle cx="41" cy="48" r="7" fill="none" stroke="#1D1640" strokeWidth="2.5" /><circle cx="59" cy="48" r="7" fill="none" stroke="#1D1640" strokeWidth="2.5" /><path d="M48 48h4" stroke="#1D1640" strokeWidth="2.5" /></>}
        <ellipse cx="34" cy="57" rx="4" ry="2.5" fill="#FF6B57" opacity=".45" />
        <ellipse cx="66" cy="57" rx="4" ry="2.5" fill="#FF6B57" opacity=".45" />
        {mouth}
      </g>
    </svg>
  );
}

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
