"use client";

import { useEffect, useRef, useState } from "react";

const PRESETS = [1, 5, 10, 15, 25];

export const fmt = (ms: number, tenths = false) => {
  const total = Math.max(0, ms);
  const m = Math.floor(total / 60000), s = Math.floor((total % 60000) / 1000), t = Math.floor((total % 1000) / 100);
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}${tenths ? `.${t}` : ""}`;
};

/** A short, gentle chime made with the Web Audio API (no sound files). */
function chime() {
  try {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new Ctx();
    [660, 880, 990].forEach((f, i) => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.frequency.value = f; o.type = "sine";
      const t = ctx.currentTime + i * 0.25;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.25, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.6);
      o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + 0.65);
    });
  } catch { /* sound is optional */ }
}

function Countdown() {
  const [total, setTotal] = useState(5 * 60000);
  const [left, setLeft] = useState(5 * 60000);
  const [running, setRunning] = useState(false);
  const [done, setDone] = useState(false);
  const endAt = useRef(0);

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => {
      const l = endAt.current - Date.now();
      if (l <= 0) { setLeft(0); setRunning(false); setDone(true); chime(); return; }
      setLeft(l);
    }, 200);
    return () => clearInterval(id);
  }, [running]);

  const set = (min: number) => { const ms = Math.round(min * 60000); setTotal(ms); setLeft(ms); setRunning(false); setDone(false); };
  const start = () => { if (left <= 0) return; endAt.current = Date.now() + left; setRunning(true); setDone(false); };
  const pct = total ? left / total : 0;
  const R = 88, C = 2 * Math.PI * R;

  return (
    <div className="flex flex-col items-center gap-4">
      <div className="relative grid place-items-center">
        <svg width="220" height="220" viewBox="0 0 220 220" aria-hidden="true">
          <circle cx="110" cy="110" r={R} fill="none" stroke="#D9EEFF" strokeWidth="16" />
          <circle cx="110" cy="110" r={R} fill="none" stroke={done ? "#1FC9A0" : "#3AA8F5"} strokeWidth="16" strokeLinecap="round"
            strokeDasharray={C} strokeDashoffset={C * (1 - pct)} transform="rotate(-90 110 110)" style={{ transition: "stroke-dashoffset .2s linear" }} />
        </svg>
        <p className="absolute font-display text-5xl font-bold tabular-nums" role="timer" aria-live="off" aria-label={`Time left ${fmt(left)}`}>{fmt(left)}</p>
      </div>
      {done && <p role="status" className="animate-pop rounded-2xl border-2 border-mint-600 bg-mint-50 px-4 py-2 font-display text-xl font-semibold text-mint-700">Time&apos;s up! ⏰</p>}
      <div className="flex flex-wrap justify-center gap-2" role="group" aria-label="Quick times">
        {PRESETS.map((m) => (
          <button key={m} type="button" onClick={() => set(m)} className={`min-h-11 rounded-full border-2 px-4 font-display font-semibold ${total === m * 60000 ? "border-ink bg-sky-200" : "border-ink/15 bg-white"}`}>{m} min</button>
        ))}
      </div>
      <label className="flex items-center gap-2 font-bold">
        Or type minutes:
        <input type="number" min={1} max={180} inputMode="numeric" className="field w-24 text-center" defaultValue={5}
          onChange={(e) => { const v = Number(e.target.value); if (v >= 1 && v <= 180) set(v); }} />
      </label>
      <div className="flex gap-2">
        {running
          ? <button type="button" className="btn btn-primary" onClick={() => setRunning(false)}>Pause</button>
          : <button type="button" className="btn btn-primary" onClick={start} disabled={left <= 0}>{left < total && left > 0 ? "Resume" : "Start"}</button>}
        <button type="button" className="btn btn-ghost" onClick={() => set(total / 60000)}>Reset</button>
      </div>
    </div>
  );
}

function Stopwatch() {
  const [elapsed, setElapsed] = useState(0);
  const [running, setRunning] = useState(false);
  const [laps, setLaps] = useState<number[]>([]);
  const startAt = useRef(0);

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => setElapsed(Date.now() - startAt.current), 100);
    return () => clearInterval(id);
  }, [running]);

  const start = () => { startAt.current = Date.now() - elapsed; setRunning(true); };
  const stop = () => { setElapsed(Date.now() - startAt.current); setRunning(false); };

  return (
    <div className="flex flex-col items-center gap-4">
      <p className="font-display text-6xl font-bold tabular-nums" role="timer" aria-live="off">{fmt(elapsed, true)}</p>
      <div className="flex gap-2">
        {running
          ? <button type="button" className="btn btn-primary" onClick={stop}>Stop</button>
          : <button type="button" className="btn btn-primary" onClick={start}>{elapsed ? "Resume" : "Start"}</button>}
        {running
          ? <button type="button" className="btn btn-ghost" onClick={() => setLaps((l) => [elapsed, ...l])}>Lap</button>
          : <button type="button" className="btn btn-ghost" onClick={() => { setElapsed(0); setLaps([]); }} disabled={!elapsed}>Reset</button>}
      </div>
      {laps.length > 0 && (
        <ol className="w-full max-w-xs divide-y-2 divide-paper-line rounded-2xl border-2 border-paper-line bg-white">
          {laps.map((l, i) => <li key={laps.length - i} className="flex justify-between px-4 py-2"><span className="font-bold">Lap {laps.length - i}</span><span className="tabular-nums">{fmt(l, true)}</span></li>)}
        </ol>
      )}
    </div>
  );
}

export default function Timer() {
  const [tab, setTab] = useState<"timer" | "stopwatch">("timer");
  return (
    <div className="mx-auto max-w-md space-y-5">
      <div role="tablist" aria-label="Timer or stopwatch" className="mx-auto flex w-fit gap-1 rounded-full border-2 border-ink bg-white p-1">
        {(["timer", "stopwatch"] as const).map((t) => (
          <button key={t} type="button" role="tab" aria-selected={tab === t} onClick={() => setTab(t)}
            className={`min-h-11 rounded-full px-5 font-display text-lg font-semibold capitalize ${tab === t ? "bg-sky-200 text-sky-700" : ""}`}>{t}</button>
        ))}
      </div>
      <div role="tabpanel">{tab === "timer" ? <Countdown /> : <Stopwatch />}</div>
    </div>
  );
}
