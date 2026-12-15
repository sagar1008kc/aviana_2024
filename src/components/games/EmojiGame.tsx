"use client";

import { useEffect, useState } from "react";
import { Banner, Confetti, Scoreboard, shuffle, useCelebrate } from "./kit";

const EMOJIS = [
  { emoji: "😀", value: 0 }, { emoji: "🎉", value: 1 }, { emoji: "❤️", value: 2 }, { emoji: "👍", value: 3 },
  { emoji: "🚀", value: 4 }, { emoji: "🌟", value: 5 }, { emoji: "🐱", value: 6 }, { emoji: "🎵", value: 7 },
  { emoji: "🍀", value: 8 }, { emoji: "🔥", value: 9 }, { emoji: "💎", value: 10 },
];
const TAPS = 10;
const SECONDS = 30;

export default function EmojiGame() {
  const [shown, setShown] = useState(() => EMOJIS.slice(0, 6));
  const [active, setActive] = useState(false);
  const [score, setScore] = useState(0);
  const [taps, setTaps] = useState(0);
  const [timeLeft, setTimeLeft] = useState(SECONDS);
  const [best, setBest] = useState(0);
  const [last, setLast] = useState<{ emoji: string; value: number } | null>(null);
  const [history, setHistory] = useState<{ score: number; time: string }[]>([]);
  const [finished, setFinished] = useState(0);
  const celebrate = useCelebrate(finished && score > 0 && score >= best ? finished : null);

  const end = (final: number) => {
    setActive(false);
    setFinished((f) => f + 1);
    setBest((b) => Math.max(b, final));
    setHistory((h) => [{ score: final, time: new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }) }, ...h].slice(0, 3));
  };

  useEffect(() => {
    if (!active) return;
    if (timeLeft <= 0) { end(score); return; }
    const t = setTimeout(() => setTimeLeft((s) => s - 1), 1000);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, timeLeft]);

  const start = () => { setScore(0); setTaps(0); setTimeLeft(SECONDS); setLast(null); setShown(shuffle(EMOJIS).slice(0, 6)); setActive(true); };
  const tap = (e: { emoji: string; value: number }) => {
    if (!active) return;
    const s = score + e.value, n = taps + 1;
    setScore(s); setTaps(n); setLast(e); setShown(shuffle(EMOJIS).slice(0, 6));
    if (n >= TAPS) end(s);
  };

  return (
    <div className="mx-auto flex max-w-md flex-col items-center gap-4">
      <Scoreboard items={[{ label: "Score", value: score, tone: "bg-mint-50" }, { label: "Best", value: best, tone: "bg-sun-50" }, { label: "Time", value: `${timeLeft}s` }, { label: "Taps", value: `${taps}/${TAPS}` }]} />
      {!active && finished > 0 ? <Banner tone={score >= best && score > 0 ? "win" : "info"}>Game over! You scored {score}.{score >= best && score > 0 ? " New best! 🎉" : ""}</Banner>
        : <p className="text-center font-display text-lg font-semibold" aria-live="polite">{active ? (last ? `${last.emoji} was worth ${last.value}!` : "Tap an emoji! Each one hides 0–10 points.") : `You get ${TAPS} taps in ${SECONDS} seconds. Some emojis are worth more!`}</p>}
      <div className="grid w-full grid-cols-3 gap-3">
        {shown.map((e) => (
          <button key={e.emoji} type="button" onClick={() => tap(e)} disabled={!active} aria-label={`Tap ${e.emoji}`}
            className="grid aspect-square place-items-center rounded-2xl border-2 border-ink bg-white text-5xl shadow-pop-sm transition hover:bg-sun-50 active:translate-y-[2px] active:shadow-none disabled:opacity-60">
            <span aria-hidden="true">{e.emoji}</span>
          </button>
        ))}
      </div>
      {!active && <button type="button" className="btn btn-primary" onClick={start}>{finished ? "Play again" : "Start game"}</button>}
      {history.length > 0 && (
        <div className="w-full">
          <h3 className="mb-1 text-center font-display text-lg font-semibold">Last 3 games</h3>
          <ul className="divide-y-2 divide-paper-line rounded-2xl border-2 border-paper-line bg-white">
            {history.map((h, i) => <li key={i} className="flex justify-between px-4 py-2"><span className="font-bold">{h.score} points</span><span className="text-ink-mute">{h.time}</span></li>)}
          </ul>
        </div>
      )}
      <Confetti show={celebrate} />
    </div>
  );
}
