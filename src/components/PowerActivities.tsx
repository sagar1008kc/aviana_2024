"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { PowerActivity } from "@/content/powers";
import { Icon } from "./Icon";

type Done = (data?: Record<string, unknown>) => void;
interface Props { activity: PowerActivity; saved?: Record<string, unknown>; onDone: Done }

export function PowerActivityView({ activity, saved, onDone }: Props) {
  switch (activity.kind) {
    case "body-map": return <BodyMap feelings={activity.feelings} onDone={onDone} />;
    case "breathe": return <Breathe rounds={activity.rounds} turtle={activity.style === "turtle"} onDone={onDone} />;
    case "sort": return <Sort prompt={activity.prompt} groups={activity.groups} onDone={onDone} />;
    case "swap": return <Swap prompt={activity.prompt} items={activity.items} onDone={onDone} />;
    case "star-checklist": return <Stars prompt={activity.prompt} items={activity.items} goal={activity.goal} saved={saved} onDone={onDone} />;
    case "i-feel": return <IFeel {...activity} onDone={onDone} />;
    case "phone-practice": return <PhonePractice onDone={onDone} />;
    case "calm-toolbox": return <CalmToolbox worry={activity.worry} tools={activity.tools} onDone={onDone} />;
    case "goal-ladder": return <GoalLadder examples={activity.examples} saved={saved} onDone={onDone} />;
    case "wait-game": return <WaitGame seconds={activity.seconds} onDone={onDone} />;
    case "match": return <Match prompt={activity.prompt} pairs={activity.pairs} onDone={onDone} />;
    case "jars": return <Jars {...activity} onDone={onDone} />;
    case "budget": return <Budget {...activity} onDone={onDone} />;
  }
}

const chip = (on: boolean) => `min-h-11 rounded-2xl border-2 px-3 py-2 text-base font-extrabold transition ${on ? "border-ink bg-grape-500 text-white shadow-pop-sm" : "border-ink/20 bg-white hover:border-ink"}`;
const Win = ({ children }: { children: React.ReactNode }) => <p className="rounded-2xl border-2 border-mint-600 bg-mint-50 p-3 font-display text-lg font-semibold text-mint-700 animate-pop" role="status">{children}</p>;

// ── Feelings body map ─────────────────────────────────────────────────
const ZONES = [
  { id: "head", label: "Head", clue: "busy thoughts or a headache", shape: <path d="M76 30a26 26 0 0 1 48 0Z" /> },
  { id: "cheeks", label: "Face", clue: "hot cheeks or tears", shape: <ellipse cx="100" cy="52" rx="24" ry="14" /> },
  { id: "heart", label: "Chest", clue: "a fast heart or a tight chest", shape: <rect x="74" y="88" width="52" height="38" rx="12" /> },
  { id: "tummy", label: "Tummy", clue: "butterflies or a knot", shape: <rect x="74" y="130" width="52" height="34" rx="12" /> },
  { id: "hands", label: "Hands", clue: "sweaty or tight fists", shape: <><circle cx="34" cy="166" r="15" /><circle cx="166" cy="166" r="15" /></> },
  { id: "legs", label: "Legs", clue: "wiggly, shaky or heavy legs", shape: <rect x="70" y="176" width="60" height="58" rx="12" /> },
];

function BodyMap({ feelings, onDone }: { feelings: string[]; onDone: Done }) {
  const [zones, setZones] = useState<string[]>([]);
  const [feeling, setFeeling] = useState("");
  const [done, setDone] = useState(false);
  const toggle = (id: string) => setZones((z) => (z.includes(id) ? z.filter((x) => x !== id) : [...z, id]));
  const skin = "#FFD9C2", ink = "#1D1640";
  return (
    <div className="grid gap-5 sm:grid-cols-2">
      <div>
        <p className="mb-2 font-display text-lg font-semibold">1. Tap where you feel it</p>
        <svg viewBox="0 0 200 240" className="mx-auto w-full max-w-[240px]" aria-hidden="true">
          <g fill={skin} stroke={ink} strokeWidth="3.5" strokeLinejoin="round">
            <rect x="52" y="92" width="22" height="70" rx="11" transform="rotate(18 63 92)" />
            <rect x="126" y="92" width="22" height="70" rx="11" transform="rotate(-18 137 92)" />
            <circle cx="34" cy="166" r="12" /><circle cx="166" cy="166" r="12" />
            <rect x="72" y="166" width="24" height="68" rx="12" /><rect x="104" y="166" width="24" height="68" rx="12" />
            <rect x="66" y="82" width="68" height="92" rx="26" fill="#8358F0" />
            <circle cx="100" cy="44" r="32" />
          </g>
          <path d="M70 34c4-20 18-28 30-28s26 8 30 28c-10-8-20-12-30-12s-20 4-30 12Z" fill="#2B1B14" />
          <circle cx="89" cy="46" r="3.5" fill={ink} /><circle cx="111" cy="46" r="3.5" fill={ink} />
          <path d="M91 60c5 4 13 4 18 0" stroke={ink} strokeWidth="3" fill="none" strokeLinecap="round" />
          {ZONES.map((z) => (
            <g key={z.id} onClick={() => toggle(z.id)} className="cursor-pointer" fill={zones.includes(z.id) ? "rgba(255,196,61,.75)" : "rgba(255,255,255,.01)"} stroke={zones.includes(z.id) ? "#B57A00" : "rgba(29,22,64,.35)"} strokeWidth="2.5" strokeDasharray={zones.includes(z.id) ? undefined : "5 4"}>
              {z.shape}
            </g>
          ))}
        </svg>
        <div className="mt-3 flex flex-wrap justify-center gap-2" role="group" aria-label="Body parts">
          {ZONES.map((z) => <button key={z.id} type="button" aria-pressed={zones.includes(z.id)} className={chip(zones.includes(z.id))} onClick={() => toggle(z.id)}>{z.label}</button>)}
        </div>
        <ul className="mt-2 space-y-1 text-sm font-bold text-ink-soft" aria-live="polite">
          {ZONES.filter((z) => zones.includes(z.id)).map((z) => <li key={z.id}>✔ {z.label}: {z.clue}</li>)}
        </ul>
      </div>
      <div className="space-y-4">
        <p className="font-display text-lg font-semibold">2. Name the feeling</p>
        <div className="flex flex-wrap gap-2">{feelings.map((f) => <button key={f} type="button" aria-pressed={feeling === f} className={chip(feeling === f)} onClick={() => setFeeling(f)}>{f}</button>)}</div>
        {zones.length > 0 && feeling && (
          <p className="rounded-2xl bg-sun-100 p-4 font-display text-xl font-semibold">“I feel <span className="text-grape-700">{feeling}</span>. I notice it in my {ZONES.filter((z) => zones.includes(z.id)).map((z) => z.label.toLowerCase()).join(" and ")}.”</p>
        )}
        {done ? <Win>Detective work! Naming a feeling helps your brain calm down.</Win> : (
          <button className="btn btn-primary" disabled={!zones.length || !feeling} onClick={() => { setDone(true); onDone(); }}>That&apos;s my feeling!</button>
        )}
      </div>
    </div>
  );
}

// ── Breathing ─────────────────────────────────────────────────────────
function Breathe({ rounds, turtle, onDone }: { rounds: number; turtle: boolean; onDone: Done }) {
  const [step, setStep] = useState(turtle ? 0 : 1);
  const [phase, setPhase] = useState<"idle" | "in" | "out">("idle");
  const [count, setCount] = useState(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);
  const breathe = () => {
    setPhase("in");
    timer.current = setTimeout(() => {
      setPhase("out");
      timer.current = setTimeout(() => {
        setPhase("idle");
        setCount((c) => { const n = c + 1; if (n >= rounds) onDone(); return n; });
      }, 4000);
    }, 4000);
  };
  const steps = ["🛑 STOP. Freeze like a statue.", "🐢 Go into your shell. Take 3 slow breaths.", "🤝 Come out and fix it with calm words."];
  return (
    <div className="space-y-5">
      {turtle && (
        <ol className="grid gap-2 sm:grid-cols-3">
          {steps.map((s, i) => (
            <li key={s}><button type="button" onClick={() => setStep(Math.max(step, i + 1))} className={`h-full w-full rounded-2xl border-2 p-3 text-left font-bold ${step > i ? "border-mint-600 bg-mint-50" : step === i ? "border-ink bg-white shadow-pop-sm" : "border-ink/10 bg-white/60 text-ink-mute"}`} disabled={i > step}>
              <span className="mr-1 font-display">{i + 1}.</span>{s}{step === i && <span className="mt-1 block text-xs text-grape-600">Tap when you&apos;ve done it</span>}
            </button></li>
          ))}
        </ol>
      )}
      {step >= 1 && (
        <div className="flex flex-col items-center gap-3">
          <div className="relative grid h-56 w-56 place-items-center">
            <div className={`absolute rounded-full bg-sky-200 transition-all ease-in-out ${phase === "in" ? "h-56 w-56 duration-[4000ms]" : "h-24 w-24 duration-[4000ms]"}`} aria-hidden="true" />
            <div className="relative text-center font-display text-2xl font-semibold" aria-live="polite">
              {phase === "in" ? <>🌸<br />Smell the flower…</> : phase === "out" ? <>🕯️<br />Blow out the candle…</> : count >= rounds ? <>😌<br />So calm!</> : <>Ready?</>}
            </div>
          </div>
          <p className="font-bold text-ink-soft">Breaths: {Math.min(count, rounds)} of {rounds}</p>
          {count >= rounds ? <Win>You did it! Your body is calmer now. Practice this when you&apos;re calm so it&apos;s ready when you&apos;re mad.</Win> : (
            <button className="btn btn-primary" onClick={breathe} disabled={phase !== "idle"}>{phase === "idle" ? (count ? "Next breath" : "Start breathing") : "Breathing…"}</button>
          )}
        </div>
      )}
    </div>
  );
}

// ── Sort ──────────────────────────────────────────────────────────────
function Sort({ prompt, groups, onDone }: { prompt: string; groups: { label: string; items: string[] }[]; onDone: Done }) {
  const items = useMemo(() => groups.flatMap((g) => g.items).map((x, i) => ({ x, k: (i * 7919 + 13) % 101 })).sort((a, b) => a.k - b.k).map((o) => o.x), [groups]);
  const answer = (item: string) => groups.find((g) => g.items.includes(item))!.label;
  const [placed, setPlaced] = useState<Record<string, string>>({});
  const [wrong, setWrong] = useState<string | null>(null);
  const left = items.filter((i) => !placed[i]);
  const current = left[0];
  const pick = (label: string) => {
    if (!current) return;
    if (label === answer(current)) {
      const next = { ...placed, [current]: label };
      setPlaced(next);
      setWrong(null);
      if (Object.keys(next).length === items.length) onDone();
    } else setWrong(current);
  };
  return (
    <div className="space-y-4">
      <p className="font-display text-lg font-semibold">{prompt}</p>
      {current ? (
        <div className="flex flex-col items-center gap-4 rounded-blob border-2 border-ink bg-white p-5 text-center">
          <p className="text-sm font-extrabold text-ink-mute">Card {items.length - left.length + 1} of {items.length}</p>
          <p key={current} className={`font-display text-2xl font-semibold ${wrong === current ? "animate-wiggle text-coral-700" : "animate-pop"}`}>{current}</p>
          <div className="flex flex-wrap justify-center gap-2">
            {groups.map((g) => <button key={g.label} className="btn btn-ghost" onClick={() => pick(g.label)}>{g.label}</button>)}
          </div>
          {wrong === current && <p className="font-bold text-coral-700" role="status">Hmm, think again!</p>}
        </div>
      ) : <Win>All sorted! Brilliant thinking.</Win>}
      <div className="grid gap-3 sm:grid-cols-2">
        {groups.map((g) => (
          <div key={g.label} className="rounded-2xl border-2 border-dashed border-ink/25 bg-paper p-3">
            <p className="mb-2 font-display font-semibold">{g.label}</p>
            <ul className="flex flex-wrap gap-1.5">{items.filter((i) => placed[i] === g.label).map((i) => <li key={i} className="chip animate-pop border-ink/30">{i}</li>)}</ul>
          </div>
        ))}
      </div>
    </div>
  );
}

// ── Swap ──────────────────────────────────────────────────────────────
function Swap({ prompt, items, onDone }: { prompt: string; items: { from: string; options: string[]; best: string; why: string }[]; onDone: Done }) {
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const it = items[i];
  const opts = useMemo(() => [...it.options].sort((a, b) => ((a.length * 31 + i) % 7) - ((b.length * 31 + i) % 7)), [it, i]);
  const right = picked === it.best;
  const finished = i >= items.length - 1 && right;
  return (
    <div className="space-y-4">
      <p className="font-display text-lg font-semibold">{prompt}</p>
      <p className="text-sm font-extrabold text-ink-mute">{i + 1} of {items.length}</p>
      <div className="rounded-2xl border-2 border-coral-600 bg-coral-50 p-4 font-display text-2xl font-semibold line-through decoration-coral-500/60 decoration-4">{it.from}</div>
      <div className="grid gap-2">
        {opts.map((o) => {
          const state = picked === o ? (o === it.best ? "border-mint-600 bg-mint-100" : "border-coral-600 bg-coral-100 animate-wiggle") : "border-ink/20 bg-white hover:border-ink";
          return <button key={o} type="button" disabled={right} onClick={() => setPicked(o)} className={`min-h-14 rounded-2xl border-[3px] px-4 text-left text-lg font-bold ${state}`}>{o}</button>;
        })}
      </div>
      {picked && !right && <p className="font-bold text-coral-700" role="status">Try another one — which would feel kindest to hear?</p>}
      {right && (finished ? <Win>✨ {it.why} All swapped!</Win> : (
        <div className="flex flex-wrap items-center gap-3" role="status"><p className="flex-1 font-bold text-mint-700">✨ {it.why}</p><button className="btn btn-primary btn-sm" autoFocus onClick={() => { setI(i + 1); setPicked(null); }}>Next</button></div>
      ))}
      <DoneOnce when={finished} onDone={onDone} />
    </div>
  );
}

function DoneOnce({ when, onDone, data }: { when: boolean; onDone: Done; data?: Record<string, unknown> }) {
  const fired = useRef(false);
  useEffect(() => { if (when && !fired.current) { fired.current = true; onDone(data); } }, [when, onDone, data]);
  return null;
}

// ── Kindness stars ────────────────────────────────────────────────────
function Stars({ prompt, items, goal, saved, onDone }: { prompt: string; items: string[]; goal: number; saved?: Record<string, unknown>; onDone: Done }) {
  const [on, setOn] = useState<string[]>(Array.isArray(saved?.stars) ? (saved!.stars as string[]) : []);
  const [claimed, setClaimed] = useState(false);
  return (
    <div className="space-y-4">
      <p className="font-display text-lg font-semibold">{prompt}</p>
      <ul className="grid grid-cols-1 gap-2 sm:grid-cols-3">
        {items.map((it) => {
          const lit = on.includes(it);
          return (
            <li key={it}><button type="button" aria-pressed={lit} onClick={() => setOn(lit ? on.filter((x) => x !== it) : [...on, it])} className={`flex h-full w-full items-center gap-2 rounded-2xl border-2 p-3 text-left font-bold ${lit ? "border-ink bg-sun-100 shadow-pop-sm" : "border-ink/15 bg-white"}`}>
              <span className={`text-3xl ${lit ? "animate-pop" : "grayscale opacity-40"}`} aria-hidden="true">⭐</span>{it}
            </button></li>
          );
        })}
      </ul>
      <p className="font-bold text-ink-soft">{on.length} star{on.length === 1 ? "" : "s"} · do {goal} to finish training (stars are saved, so you can come back during the week)</p>
      {claimed ? <Win>Kindness Hero in action! Keep collecting stars.</Win> : (
        <div className="flex flex-wrap gap-2">
          <button className="btn btn-primary" disabled={on.length < goal} onClick={() => { setClaimed(true); onDone({ stars: on }); }}>I did {Math.max(on.length, goal)} kind things!</button>
          <button className="btn btn-ghost" onClick={() => onDone({ stars: on, partial: true })} disabled={on.length >= goal}>Save my stars for later</button>
        </div>
      )}
    </div>
  );
}

// ── I feel message ────────────────────────────────────────────────────
function IFeel({ prompt, feelings, whens, wishes, onDone }: { prompt: string; feelings: string[]; whens: string[]; wishes: string[]; onDone: Done }) {
  const [f, setF] = useState(""), [w, setW] = useState(""), [x, setX] = useState("");
  const [done, setDone] = useState(false);
  const Row = ({ label, opts, val, set }: { label: string; opts: string[]; val: string; set: (s: string) => void }) => (
    <div><p className="mb-1 font-display font-semibold">{label}</p><div className="flex flex-wrap gap-2">{opts.map((o) => <button key={o} type="button" aria-pressed={val === o} className={chip(val === o)} onClick={() => set(o)}>{o}</button>)}</div></div>
  );
  return (
    <div className="space-y-4">
      <p className="font-display text-lg font-semibold">{prompt}</p>
      <Row label="I feel…" opts={feelings} val={f} set={setF} />
      <Row label="when…" opts={whens} val={w} set={setW} />
      <Row label="I wish…" opts={wishes} val={x} set={setX} />
      <p className="rounded-2xl border-2 border-ink bg-sun-100 p-4 font-display text-xl font-semibold" aria-live="polite">“I feel <u>{f || "___"}</u> when <u>{w || "___"}</u>. I wish <u>{x || "___"}</u>.”</p>
      {done ? <Win>No blaming, just feelings and wishes — that&apos;s how friends fix things!</Win> : <button className="btn btn-primary" disabled={!f || !w || !x} onClick={() => { setDone(true); onDone(); }}>Say it out loud, then tap here</button>}
    </div>
  );
}

// ── Safety: helpers + phone number practice (never saved) ─────────────
const HELPERS = [
  { t: "Store worker with a name badge", ok: true }, { t: "Police officer", ok: true }, { t: "A mom with kids", ok: true },
  { t: "Someone offering candy", ok: false }, { t: "Someone asking you to their car", ok: false }, { t: "A stranger asking for help finding a puppy", ok: false },
];
function PhonePractice({ onDone }: { onDone: Done }) {
  const [picked, setPicked] = useState<Record<string, boolean>>({});
  const [digits, setDigits] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const helpersDone = HELPERS.every((h) => picked[h.t] === h.ok);
  const fmt = digits.replace(/^(\d{0,3})(\d{0,3})(\d{0,4}).*/, (_, a, b, c) => [a && `(${a}`, a.length === 3 ? ") " : "", b, b.length === 3 ? "-" : "", c].join(""));
  return (
    <div className="space-y-6">
      <section>
        <p className="mb-2 font-display text-lg font-semibold">1. You&apos;re lost. Who is a SAFE helper? Tap ✅ or ❌ for each.</p>
        <ul className="grid gap-2 sm:grid-cols-2">
          {HELPERS.map((h) => (
            <li key={h.t} className={`flex items-center gap-2 rounded-2xl border-2 p-2 pl-3 ${picked[h.t] === undefined ? "border-ink/15 bg-white" : picked[h.t] === h.ok ? "border-mint-600 bg-mint-50" : "border-coral-600 bg-coral-50"}`}>
              <span className="flex-1 font-bold">{h.t}</span>
              <button type="button" aria-label={`${h.t}: safe`} aria-pressed={picked[h.t] === true} className="btn btn-ghost btn-sm !min-w-11 !px-2" onClick={() => setPicked({ ...picked, [h.t]: true })}>✅</button>
              <button type="button" aria-label={`${h.t}: not safe`} aria-pressed={picked[h.t] === false} className="btn btn-ghost btn-sm !min-w-11 !px-2" onClick={() => setPicked({ ...picked, [h.t]: false })}>❌</button>
            </li>
          ))}
        </ul>
        {Object.keys(picked).length === HELPERS.length && !helpersDone && <p className="mt-2 font-bold text-coral-700" role="status">Check the red ones again. Safe grown-ups don&apos;t ask kids for help or offer treats.</p>}
        {helpersDone && <p className="mt-2 font-bold text-mint-700" role="status">✨ Safety Star thinking!</p>}
      </section>
      <section>
        <p className="mb-1 font-display text-lg font-semibold">2. Can you type your grown-up&apos;s phone number from memory?</p>
        <p className="mb-2 text-sm font-bold text-ink-soft">🔒 We never save this. It disappears when you leave. Practice until you know it by heart!</p>
        <output className="mb-2 block min-h-14 rounded-2xl border-2 border-ink bg-white p-3 text-center font-display text-3xl font-semibold tracking-wider" aria-live="polite">{fmt || "—"}</output>
        <div className="mx-auto grid max-w-xs grid-cols-3 gap-2">
          {["1", "2", "3", "4", "5", "6", "7", "8", "9", "⌫", "0", "C"].map((k) => (
            <button key={k} type="button" className="btn btn-ghost !min-h-14 text-2xl" aria-label={k === "⌫" ? "Delete" : k === "C" ? "Clear" : k}
              onClick={() => setDigits((d) => (k === "⌫" ? d.slice(0, -1) : k === "C" ? "" : (d + k).slice(0, 10)))}>{k}</button>
          ))}
        </div>
        {digits.length === 10 && !confirmed && <button className="btn btn-sun mt-3 w-full" onClick={() => setConfirmed(true)}>My grown-up checked it — it&apos;s right!</button>}
        {digits.length > 0 && digits.length < 10 && <p className="mt-2 text-center text-sm font-bold text-ink-soft">{10 - digits.length} more digits</p>}
      </section>
      <DoneOnce when={helpersDone && confirmed} onDone={onDone} />
      {helpersDone && confirmed && <Win>Safety Star! Remember: NO, GO, TELL — and 911 for emergencies.</Win>}
    </div>
  );
}

// ── Worry shrinker ────────────────────────────────────────────────────
function CalmToolbox({ worry, tools, onDone }: { worry: string; tools: { label: string; emoji: string }[]; onDone: Done }) {
  const [used, setUsed] = useState<string[]>([]);
  const size = Math.max(30, 100 - used.length * 18);
  return (
    <div className="grid items-center gap-5 sm:grid-cols-2">
      <div className="flex flex-col items-center gap-2">
        <div className="grid h-56 w-56 place-items-center">
          <svg viewBox="0 0 200 140" style={{ width: `${size}%` }} className="transition-all duration-700" aria-label={`Worry cloud, ${size}% size`} role="img">
            <path d="M50 120c-25 0-40-16-40-36s16-34 36-34c6-24 26-40 54-40 30 0 50 20 52 46 20 2 38 16 38 34 0 18-16 30-36 30Z" fill={used.length >= 3 ? "#DDF0FF" : "#C9CFDF"} stroke="#1D1640" strokeWidth="4" />
            <text x="100" y="86" textAnchor="middle" fontSize="34">{used.length >= 3 ? "😌" : "😟"}</text>
          </svg>
        </div>
        <p className="text-center font-bold text-ink-soft">{worry}</p>
      </div>
      <div className="space-y-3">
        <p className="font-display text-lg font-semibold">Tap tools to shrink the worry cloud</p>
        <div className="grid gap-2">
          {tools.map((t) => (
            <button key={t.label} type="button" aria-pressed={used.includes(t.label)} onClick={() => setUsed((u) => (u.includes(t.label) ? u : [...u, t.label]))} className={`flex min-h-12 items-center gap-3 rounded-2xl border-2 px-3 text-left font-bold ${used.includes(t.label) ? "border-mint-600 bg-mint-50" : "border-ink/15 bg-white hover:border-ink"}`}>
              <span className="text-2xl" aria-hidden="true">{t.emoji}</span>{t.label}
            </button>
          ))}
        </div>
        <DoneOnce when={used.length >= 3} onDone={onDone} />
        {used.length >= 3 && <Win>The worry got smaller! Your safe people and calm tools are powerful.</Win>}
      </div>
    </div>
  );
}

// ── Goal ladder ───────────────────────────────────────────────────────
function GoalLadder({ examples, saved, onDone }: { examples: string[]; saved?: Record<string, unknown>; onDone: Done }) {
  const [goal, setGoal] = useState(String(saved?.goal ?? ""));
  const [steps, setSteps] = useState<string[]>(Array.isArray(saved?.steps) ? (saved!.steps as string[]) : ["", "", ""]);
  const [done, setDone] = useState(false);
  const ready = goal.trim() && steps.every((s) => s.trim());
  return (
    <div className="space-y-4">
      <label className="block"><span className="mb-1 block font-display text-lg font-semibold">🏁 My goal</span>
        <input className="field" maxLength={60} value={goal} onChange={(e) => setGoal(e.target.value)} placeholder="Something I want to learn or do" />
      </label>
      <div className="flex flex-wrap gap-2">{examples.map((ex) => <button key={ex} type="button" className="chip hover:border-ink" onClick={() => setGoal(ex)}>{ex}</button>)}</div>
      <ol className="flex flex-col-reverse gap-2" aria-label="Ladder steps, from bottom to top">
        {steps.map((s, i) => (
          <li key={i} className="flex items-center gap-3">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border-2 border-ink bg-sun-500 font-display font-bold">{i + 1}</span>
            <input className="field" maxLength={60} aria-label={`Step ${i + 1}`} value={s} onChange={(e) => setSteps(steps.map((x, j) => (j === i ? e.target.value : x)))} placeholder={["First tiny step", "Next step", "Almost there"][i]} />
          </li>
        ))}
      </ol>
      {done ? <Win>Your ladder is built! Climb one step at a time — that&apos;s what leaders do.</Win> : <button className="btn btn-primary" disabled={!ready} onClick={() => { setDone(true); onDone({ goal, steps }); }}>Build my ladder</button>}
    </div>
  );
}

// ── Waiting game ──────────────────────────────────────────────────────
function WaitGame({ seconds, onDone }: { seconds: number; onDone: Done }) {
  const [state, setState] = useState<"ready" | "waiting" | "won" | "early">("ready");
  const [left, setLeft] = useState(seconds);
  const [trick, setTrick] = useState<"none" | "look" | "sing" | "hands">("none");
  const [pops, setPops] = useState(0);
  useEffect(() => {
    if (state !== "waiting") return;
    const t = setInterval(() => setLeft((l) => { if (l <= 1) { clearInterval(t); setState("won"); return 0; } return l - 1; }), 1000);
    return () => clearInterval(t);
  }, [state]);
  const finished = state === "won" || state === "early";
  return (
    <div className="flex flex-col items-center gap-4 text-center">
      <p className="font-display text-lg font-semibold">Eat 1 cookie now… or wait {seconds} seconds for 2!</p>
      <button type="button" disabled={state !== "waiting"} onClick={() => setState("early")} className={`grid h-40 w-40 place-items-center rounded-full border-4 border-ink bg-sun-100 text-7xl transition ${trick === "look" && state === "waiting" ? "blur-md" : ""}`} aria-label="The cookie. Tap to eat it now">
        {state === "won" ? "🍪🍪" : "🍪"}
      </button>
      {state === "ready" && <button className="btn btn-primary" onClick={() => setState("waiting")}>Start waiting</button>}
      {state === "waiting" && (
        <>
          <p className="font-display text-4xl font-bold tabular-nums" aria-live="polite">{left}</p>
          <p className="font-bold text-ink-soft">Use a wizard trick:</p>
          <div className="flex flex-wrap justify-center gap-2">
            <button className={chip(trick === "look")} onClick={() => setTrick("look")}>🙈 Look away</button>
            <button className={chip(trick === "sing")} onClick={() => setTrick("sing")}>🎵 Sing a song</button>
            <button className={chip(trick === "hands")} onClick={() => setTrick("hands")}>🫧 Busy hands</button>
          </div>
          {trick === "sing" && <p className="animate-pulse font-display text-xl">♪ Twinkle, twinkle, little star… ♪</p>}
          {trick === "hands" && <button className="btn btn-ghost" onClick={() => setPops((p) => p + 1)}>🫧 Pop a bubble ({pops})</button>}
        </>
      )}
      {state === "won" && <Win>🧙 You waited — TWO cookies! Waiting is a muscle, and yours just got stronger.</Win>}
      {state === "early" && (
        <div className="space-y-2" role="status">
          <p className="rounded-2xl bg-sun-100 p-3 font-bold">One cookie — that&apos;s okay! Waiting is hard. Want to try again with a wizard trick?</p>
          <button className="btn btn-sun btn-sm" onClick={() => { setState("ready"); setLeft(seconds); setTrick("none"); }}>Try again</button>
        </div>
      )}
      <DoneOnce when={finished} onDone={onDone} />
    </div>
  );
}

// ── Team matcher ──────────────────────────────────────────────────────
function Match({ prompt, pairs, onDone }: { prompt: string; pairs: { who: string; strength: string; job: string }[]; onDone: Done }) {
  const jobs = useMemo(() => [...pairs.map((p) => p.job)].reverse(), [pairs]);
  const [sel, setSel] = useState<Record<string, string>>({});
  const [checked, setChecked] = useState(false);
  const allRight = pairs.every((p) => sel[p.who] === p.job);
  return (
    <div className="space-y-4">
      <p className="font-display text-lg font-semibold">{prompt}</p>
      <ul className="space-y-3">
        {pairs.map((p) => (
          <li key={p.who} className={`rounded-2xl border-2 p-3 ${checked ? (sel[p.who] === p.job ? "border-mint-600 bg-mint-50" : "border-coral-600 bg-coral-50") : "border-ink/15 bg-white"}`}>
            <p className="font-bold"><span className="font-display text-lg">{p.who}</span> <span className="text-ink-soft">— {p.strength}</span></p>
            <div className="mt-2 flex flex-wrap gap-2" role="radiogroup" aria-label={`Job for ${p.who}`}>
              {jobs.map((j) => <button key={j} role="radio" aria-checked={sel[p.who] === j} className={chip(sel[p.who] === j)} onClick={() => { setChecked(false); setSel({ ...sel, [p.who]: j }); }}>{j}</button>)}
            </div>
          </li>
        ))}
      </ul>
      {!allRight || !checked ? <button className="btn btn-primary" disabled={Object.keys(sel).length < pairs.length} onClick={() => setChecked(true)}>Check my team</button> : <Win>Dream team! Everyone has a job that fits their strength.</Win>}
      {checked && !allRight && <p className="font-bold text-coral-700" role="status">Look at each strength again and swap the red ones.</p>}
      <DoneOnce when={checked && allRight} onDone={onDone} />
    </div>
  );
}

// ── Save / Spend / Share jars ─────────────────────────────────────────
function Jars({ allowance, goalName, goalCost, onDone }: { allowance: number; goalName: string; goalCost: number; onDone: Done }) {
  const [jars, setJars] = useState({ save: 0, spend: 0, share: 0 });
  const [planned, setPlanned] = useState(false);
  const total = jars.save + jars.spend + jars.share;
  const left = allowance - total;
  const weeks = jars.save > 0 ? Math.ceil(goalCost / jars.save) : null;
  const JAR = [
    { id: "save", label: "SAVE", emoji: "🐷", color: "bg-sky-200", note: "for big goals" },
    { id: "spend", label: "SPEND", emoji: "🛍️", color: "bg-sun-200", note: "for now" },
    { id: "share", label: "SHARE", emoji: "💝", color: "bg-berry-200", note: "to help others" },
  ] as const;
  return (
    <div className="space-y-4">
      <p className="font-display text-lg font-semibold">You earned ${allowance}! Split it into your jars. Goal: {goalName} for ${goalCost}.</p>
      <p className="text-center font-display text-2xl font-bold" aria-live="polite">{left > 0 ? `$${left} left to place` : left === 0 ? "All money placed!" : ""}</p>
      <div className="grid grid-cols-3 gap-2">
        {JAR.map((j) => (
          <div key={j.id} className="flex flex-col items-center gap-2">
            <div className="relative flex h-36 w-full max-w-28 flex-col justify-end overflow-hidden rounded-b-3xl rounded-t-xl border-4 border-ink bg-white">
              <div className={`${j.color} transition-all duration-500`} style={{ height: `${(jars[j.id] / allowance) * 100}%` }} />
              <span className="absolute inset-x-0 top-2 text-center text-3xl" aria-hidden="true">{j.emoji}</span>
              <span className="absolute inset-x-0 bottom-2 text-center font-display text-2xl font-bold">${jars[j.id]}</span>
            </div>
            <p className="font-display font-bold">{j.label}</p>
            <p className="-mt-2 text-xs font-bold text-ink-mute">{j.note}</p>
            <div className="flex gap-1">
              <button className="btn btn-ghost btn-sm !min-w-11 !px-2" aria-label={`Take $1 from ${j.label}`} disabled={jars[j.id] === 0 || planned} onClick={() => setJars({ ...jars, [j.id]: jars[j.id] - 1 })}>−</button>
              <button className="btn btn-ghost btn-sm !min-w-11 !px-2" aria-label={`Add $1 to ${j.label}`} disabled={left <= 0 || planned} onClick={() => setJars({ ...jars, [j.id]: jars[j.id] + 1 })}>+</button>
            </div>
          </div>
        ))}
      </div>
      {weeks !== null && <p className="rounded-2xl bg-sky-50 p-3 text-center font-bold" aria-live="polite">Saving ${jars.save} each time, you&apos;ll reach ${goalCost} in <strong>{weeks} {weeks === 1 ? "week" : "weeks"}</strong>.{jars.save < 5 ? " Save a bit more to get there faster!" : ""}</p>}
      {planned ? <Win>Superstar plan!{jars.share > 0 ? " And sharing helps others too 💝" : " Next time, try putting $1 in SHARE."}</Win> : (
        <button className="btn btn-primary w-full" disabled={left !== 0 || jars.save === 0} onClick={() => { setPlanned(true); onDone({ ...jars }); }}>{left !== 0 ? "Place all your money first" : jars.save === 0 ? "Put something in SAVE" : "Lock in my plan"}</button>
      )}
    </div>
  );
}

// ── Picnic budget ─────────────────────────────────────────────────────
function Budget({ budget, prompt, items, onDone }: { budget: number; prompt: string; items: { name: string; emoji: string; price: number; need: boolean }[]; mustHave: number; onDone: Done }) {
  const [cart, setCart] = useState<string[]>([]);
  const [paid, setPaid] = useState(false);
  const total = items.filter((i) => cart.includes(i.name)).reduce((s, i) => s + i.price, 0);
  const left = budget - total;
  const needsIn = items.filter((i) => i.need).every((i) => cart.includes(i.name));
  const toggle = (n: string) => setCart((c) => (c.includes(n) ? c.filter((x) => x !== n) : [...c, n]));
  return (
    <div className="space-y-4">
      <p className="font-display text-lg font-semibold">{prompt}</p>
      <div className="flex items-center justify-between rounded-2xl border-2 border-ink bg-white p-3 font-display text-xl font-semibold" aria-live="polite">
        <span>Spent: ${total}</span><span className={left < 0 ? "text-coral-700" : "text-mint-700"}>{left < 0 ? `Over by $${-left}!` : `Left: $${left}`}</span>
      </div>
      <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {items.map((it) => {
          const inCart = cart.includes(it.name);
          return (
            <li key={it.name}><button type="button" aria-pressed={inCart} disabled={paid} onClick={() => toggle(it.name)} className={`flex h-full w-full flex-col items-center gap-1 rounded-2xl border-2 p-3 ${inCart ? "border-ink bg-mint-100 shadow-pop-sm" : "border-ink/15 bg-white hover:border-ink"}`}>
              <span className="text-4xl" aria-hidden="true">{it.emoji}</span><span className="font-bold">{it.name}</span><span className="font-display text-lg font-semibold">${it.price}</span>
              {inCart && <span className="text-xs font-extrabold text-mint-700">In basket ✓</span>}
            </button></li>
          );
        })}
      </ul>
      {!needsIn && cart.length > 0 && <p className="font-bold text-sun-700" role="status">Hmm — what does a picnic NEED before treats?</p>}
      {paid ? <Win>Smart Shopper! Needs first, and you stayed on budget with ${left} left.</Win> : (
        <button className="btn btn-primary w-full" disabled={left < 0 || !needsIn} onClick={() => { setPaid(true); onDone({ cart, left }); }}>
          <Icon name="check" /> {left < 0 ? "Too much — take something out" : !needsIn ? "Add the needs first" : "Check out"}
        </button>
      )}
    </div>
  );
}
