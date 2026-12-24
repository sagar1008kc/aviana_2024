"use client";

import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { GYM_ACTIVITIES, IMAGINE_PROMPTS, MEMORY_TILES, logicRounds, oddRounds, patternRounds, wordRounds, type MCRound } from "@/content/brain-gym";
import { track } from "@/lib/analytics";
import { addBrainGymResult, getProfile, listBrainGymResults } from "@/lib/db";
import { localDateKey } from "@/lib/dates";
import { randomId } from "@/lib/random";
import { Quizzy } from "@/components/Brand";
import { Icon } from "@/components/Icon";
import { Loading, PageTitle, useAsync } from "@/components/ui";

type Finish = (score: number, total: number) => void;

function useSeed() {
  return useMemo(() => Math.floor(Math.random() * 2 ** 31), []);
}

function Done({ score, total, onAgain }: { score: number; total: number; onAgain: () => void }) {
  return (
    <div className="flex flex-col items-center gap-3 py-6 text-center animate-pop" role="status">
      <Quizzy mood="cheer" size={110} />
      <p className="font-display text-3xl font-bold">{score} / {total}</p>
      <p className="text-lg text-ink-soft">{score === total ? "Perfect workout! Your brain is buzzing." : score >= total / 2 ? "Strong thinking! Try again to beat it." : "Every workout makes your brain stronger."}</p>
      <div className="flex gap-2">
        <button className="btn btn-primary" onClick={onAgain}>Play again</button>
        <Link className="btn btn-ghost" href="/brain-gym/">More workouts</Link>
      </div>
    </div>
  );
}

function MCGame({ rounds, onFinish, big = false }: { rounds: MCRound[]; onFinish: Finish; big?: boolean }) {
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [score, setScore] = useState(0);
  const r = rounds[i];
  const choose = (o: string) => {
    if (picked) return;
    setPicked(o);
    if (o === r.answer) setScore((s) => s + 1);
  };
  const next = () => {
    if (i === rounds.length - 1) onFinish(score, rounds.length);
    else { setI(i + 1); setPicked(null); }
  };
  return (
    <div className="space-y-5">
      <p className="text-sm font-extrabold text-ink-soft">Round {i + 1} of {rounds.length} · Score {score}</p>
      <p className="font-display text-2xl font-semibold">{r.prompt}</p>
      {r.display && <p className={`rounded-2xl bg-paper p-4 text-center font-display font-semibold tracking-wide ${big ? "text-4xl" : "text-3xl"}`}>{r.display}</p>}
      <div className="grid grid-cols-2 gap-3">
        {r.options.map((o) => {
          const state = picked ? (o === r.answer ? "border-mint-600 bg-mint-100" : o === picked ? "border-coral-600 bg-coral-100" : "border-ink/15 bg-white opacity-70") : "border-ink/20 bg-white hover:border-grape-500";
          return <button key={o} onClick={() => choose(o)} disabled={!!picked} className={`min-h-16 rounded-2xl border-[3px] px-3 text-xl font-bold ${state}`}>{o}</button>;
        })}
      </div>
      {picked && (
        <div className="flex flex-wrap items-center gap-3 animate-pop" role="status">
          <p className="flex-1 font-bold">{picked === r.answer ? "✨ Yes! " : "Nice try! "}{r.explain}</p>
          <button className="btn btn-primary btn-sm" onClick={next} autoFocus>{i === rounds.length - 1 ? "Finish" : "Next"}</button>
        </div>
      )}
    </div>
  );
}

function MemoryGame({ seed, onFinish }: { seed: number; onFinish: Finish }) {
  const rand = useMemo(() => { let a = seed; return () => { a = (a * 1103515245 + 12345) & 0x7fffffff; return a / 0x7fffffff; }; }, [seed]);
  const [seq, setSeq] = useState<string[]>(() => Array.from({ length: 3 }, () => MEMORY_TILES[Math.floor(rand() * 4)].id));
  const [showing, setShowing] = useState(true);
  const [lit, setLit] = useState<string | null>(null);
  const [input, setInput] = useState<string[]>([]);
  const [best, setBest] = useState(0);
  const [round, setRound] = useState(1);
  const [msg, setMsg] = useState("Watch carefully…");
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const MAX_ROUNDS = 5;

  useEffect(() => {
    if (!showing) return;
    timers.current.forEach(clearTimeout);
    timers.current = [];
    seq.forEach((id, k) => {
      timers.current.push(setTimeout(() => setLit(id), 700 + k * 800));
      timers.current.push(setTimeout(() => setLit(null), 700 + k * 800 + 550));
    });
    timers.current.push(setTimeout(() => { setShowing(false); setMsg("Your turn! Tap the colors in order."); }, 700 + seq.length * 800));
    return () => timers.current.forEach(clearTimeout);
  }, [showing, seq]);

  const tap = (id: string) => {
    if (showing) return;
    const nextInput = [...input, id];
    setInput(nextInput);
    setLit(id);
    setTimeout(() => setLit(null), 200);
    const k = nextInput.length - 1;
    if (nextInput[k] !== seq[k]) {
      setMsg(`Oops! It was ${seq.map((s) => MEMORY_TILES.find((t) => t.id === s)!.label).join(", ")}.`);
      setTimeout(() => onFinish(best, MAX_ROUNDS), 1600);
      return;
    }
    if (nextInput.length === seq.length) {
      const newBest = best + 1;
      setBest(newBest);
      if (round === MAX_ROUNDS) { setMsg("Amazing memory!"); setTimeout(() => onFinish(newBest, MAX_ROUNDS), 900); return; }
      setMsg("Great! One more light this time…");
      setRound(round + 1);
      setInput([]);
      setTimeout(() => { setSeq((s) => [...s, MEMORY_TILES[Math.floor(rand() * 4)].id]); setShowing(true); setMsg("Watch carefully…"); }, 900);
    }
  };

  return (
    <div className="space-y-4">
      <p className="text-sm font-extrabold text-ink-soft">Round {round} of {MAX_ROUNDS} · {seq.length} lights</p>
      <p className="font-display text-2xl font-semibold" aria-live="polite">{msg}</p>
      <p className="sr-only" aria-live="assertive">{showing && lit ? MEMORY_TILES.find((t) => t.id === lit)?.label : ""}</p>
      <div className="mx-auto grid max-w-xs grid-cols-2 gap-3">
        {MEMORY_TILES.map((t) => (
          <button key={t.id} onClick={() => tap(t.id)} disabled={showing} aria-label={t.label}
            className={`aspect-square rounded-blob border-4 border-ink font-display text-xl font-bold text-ink transition ${t.cls} ${lit === t.id ? "scale-105 brightness-125 ring-8 ring-white" : "opacity-60"} ${showing ? "cursor-default" : ""}`}>
            {t.label}
          </button>
        ))}
      </div>
    </div>
  );
}

function OddGame({ seed, onFinish }: { seed: number; onFinish: Finish }) {
  const rounds = useMemo(() => oddRounds(seed), [seed]);
  const [i, setI] = useState(0);
  const [score, setScore] = useState(0);
  const [wrong, setWrong] = useState<number | null>(null);
  const r = rounds[i];
  const pick = (k: number) => {
    const hit = k === r.odd;
    const s = score + (hit && wrong === null ? 1 : 0);
    if (!hit) { setWrong(k); return; }
    setScore(s);
    setWrong(null);
    if (i === rounds.length - 1) onFinish(s, rounds.length); else setI(i + 1);
  };
  const cols = r.cells.length === 9 ? "grid-cols-3" : "grid-cols-4";
  return (
    <div className="space-y-4">
      <p className="text-sm font-extrabold text-ink-soft">Round {i + 1} of {rounds.length} · Score {score}</p>
      <p className="font-display text-2xl font-semibold">Tap the one that&apos;s different!</p>
      <div className={`mx-auto grid max-w-sm gap-2 ${cols}`}>
        {r.cells.map((c, k) => (
          <button key={k} onClick={() => pick(k)} aria-label={`Picture ${k + 1}: ${c}`} className={`grid aspect-square place-items-center rounded-2xl border-2 bg-white text-4xl ${wrong === k ? "animate-wiggle border-coral-600" : "border-ink/15 hover:border-ink"}`}>{c}</button>
        ))}
      </div>
      {wrong !== null && <p className="text-center font-bold text-coral-700" role="status">Not that one — look again!</p>}
    </div>
  );
}

function WordGame({ seed, grade, onFinish }: { seed: number; grade: number; onFinish: Finish }) {
  const rounds = useMemo(() => wordRounds(seed, grade), [seed, grade]);
  const [i, setI] = useState(0);
  const [used, setUsed] = useState<number[]>([]);
  const [score, setScore] = useState(0);
  const [result, setResult] = useState<"right" | "wrong" | null>(null);
  const r = rounds[i];
  const guess = used.map((k) => r.letters[k]).join("");
  const submit = () => {
    const ok = guess === r.word;
    setResult(ok ? "right" : "wrong");
    if (ok) setScore((s) => s + 1);
  };
  const next = () => {
    if (i === rounds.length - 1) onFinish(score, rounds.length);
    else { setI(i + 1); setUsed([]); setResult(null); }
  };
  return (
    <div className="space-y-4">
      <p className="text-sm font-extrabold text-ink-soft">Word {i + 1} of {rounds.length} · Score {score}</p>
      <p className="font-display text-2xl font-semibold">Clue: {r.clue}</p>
      <div className="flex min-h-16 flex-wrap justify-center gap-2 rounded-2xl border-2 border-dashed border-ink/30 bg-paper p-3" aria-live="polite" aria-label={`Your word: ${guess || "empty"}`}>
        {r.word.split("").map((_, k) => <span key={k} className="grid h-12 w-10 place-items-center rounded-xl border-2 border-ink bg-white font-display text-2xl font-bold">{guess[k] ?? ""}</span>)}
      </div>
      <div className="flex flex-wrap justify-center gap-2">
        {r.letters.map((l, k) => (
          <button key={k} disabled={used.includes(k) || !!result} onClick={() => setUsed([...used, k])} className="h-14 w-12 rounded-xl border-2 border-ink bg-sun-500 font-display text-2xl font-bold shadow-pop-sm disabled:opacity-30" aria-label={`Letter ${l}`}>{l}</button>
        ))}
      </div>
      {!result ? (
        <div className="flex justify-center gap-2">
          <button className="btn btn-ghost btn-sm" onClick={() => setUsed(used.slice(0, -1))} disabled={!used.length}><Icon name="arrowLeft" size={18} /> Undo</button>
          <button className="btn btn-primary btn-sm" onClick={submit} disabled={used.length !== r.word.length}>Check word</button>
        </div>
      ) : (
        <div className="flex flex-wrap items-center justify-center gap-3" role="status">
          <p className="font-bold">{result === "right" ? "✨ You built it!" : `The word was ${r.word}.`}</p>
          <button className="btn btn-primary btn-sm" onClick={next} autoFocus>{i === rounds.length - 1 ? "Finish" : "Next word"}</button>
        </div>
      )}
    </div>
  );
}

function Imagine({ onFinish }: { onFinish: Finish }) {
  const [k, setK] = useState(() => Math.floor(Math.random() * IMAGINE_PROMPTS.length));
  return (
    <div className="space-y-4 text-center">
      <Quizzy mood="think" size={100} className="mx-auto" />
      <p className="font-display text-3xl font-semibold text-balance">{IMAGINE_PROMPTS[k]}</p>
      <p className="text-ink-soft">There&apos;s no right answer — just your ideas! Draw or write it in your diary.</p>
      <div className="flex flex-wrap justify-center gap-2">
        <button className="btn btn-ghost" onClick={() => setK((k + 1) % IMAGINE_PROMPTS.length)}>Another idea</button>
        <Link className="btn btn-primary" href={`/diary/entry/?new=1&template=daily&prompt=${encodeURIComponent(IMAGINE_PROMPTS[k])}`} onClick={() => onFinish(1, 1)}>Open my diary</Link>
      </div>
    </div>
  );
}

function GymInner() {
  const params = useSearchParams();
  const router = useRouter();
  const play = params.get("play");
  const seed = useSeed();
  const [runKey, setRunKey] = useState(0);
  const [done, setDone] = useState<{ score: number; total: number } | null>(null);
  const started = useRef(Date.now());
  const { data, reload } = useAsync(async () => ({ results: await listBrainGymResults(), profile: await getProfile() }), []);
  const activity = GYM_ACTIVITIES.find((a) => a.id === play);

  useEffect(() => { setDone(null); started.current = Date.now(); }, [play, runKey]);

  const finish: Finish = async (score, total) => {
    if (!activity) { setDone({ score, total }); return; }
    // Save first, then show the score, so leaving straight after the last answer never loses the workout.
    try {
      await addBrainGymResult({ id: `gym_${randomId(10)}`, activity: activity.id, date: localDateKey(), score, total, durationMs: Date.now() - started.current, createdAt: Date.now() });
    } finally {
      setDone({ score, total });
    }
    track("brain_gym", { activity: activity.id, score, total, seconds: Math.round((Date.now() - started.current) / 1000) });
    reload();
  };

  if (!data) return <Loading />;
  const results = data.results;

  if (activity) {
    const s = seed + runKey * 7919;
    return (
      <div className="mx-auto max-w-2xl space-y-4">
        <button onClick={() => router.push("/brain-gym/")} className="inline-flex min-h-11 items-center gap-1 font-bold text-ink-soft hover:text-ink"><Icon name="arrowLeft" size={18} /> All workouts</button>
        <section className="card p-5 sm:p-7" aria-labelledby="game-h">
          <div className="mb-4 flex items-center gap-3">
            <span className={`grid h-12 w-12 place-items-center rounded-2xl border-2 border-ink ${activity.color} text-white`}><Icon name={activity.icon} /></span>
            <div><h1 id="game-h" className="text-3xl font-bold">{activity.name}</h1><p className="text-sm font-bold text-ink-soft">{activity.skill}</p></div>
          </div>
          {done && activity.id !== "imagine" ? <Done score={done.score} total={done.total} onAgain={() => setRunKey((k) => k + 1)} /> : (
            <div key={runKey}>
              {activity.id === "patterns" && <MCGame rounds={patternRounds(s)} onFinish={finish} big />}
              {activity.id === "logic" && <MCGame rounds={logicRounds(s)} onFinish={finish} />}
              {activity.id === "memory" && <MemoryGame seed={s} onFinish={finish} />}
              {activity.id === "odd-one" && <OddGame seed={s} onFinish={finish} />}
              {activity.id === "words" && <WordGame seed={s} grade={data.profile.homeGrade} onFinish={finish} />}
              {activity.id === "imagine" && <Imagine onFinish={finish} />}
            </div>
          )}
        </section>
      </div>
    );
  }

  const today = localDateKey();
  const todayCount = results.filter((r) => r.date === today).length;
  return (
    <div className="space-y-6">
      <PageTitle eyebrow="Brain Gym" title="Warm up your brain">Short, varied workouts for memory, logic, patterns, observation, words and creativity. A couple a day is plenty!</PageTitle>
      <p className="chip bg-white">{todayCount ? `${todayCount} workout${todayCount > 1 ? "s" : ""} today` : "No workouts yet today"}</p>
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {GYM_ACTIVITIES.map((a) => {
          const mine = results.filter((r) => r.activity === a.id && a.id !== "imagine");
          const best = mine.reduce((m, r) => Math.max(m, r.total ? r.score / r.total : 0), 0);
          return (
            <li key={a.id}>
              <Link href={`/brain-gym/?play=${a.id}`} className="card flex h-full flex-col gap-2 p-5 hover:bg-paper">
                <span className={`grid h-12 w-12 place-items-center rounded-2xl border-2 border-ink ${a.color} text-white`}><Icon name={a.icon} /></span>
                <h2 className="text-2xl font-bold">{a.name}</h2>
                <p className="flex-1 text-ink-soft">{a.description}</p>
                <p className="text-sm font-bold text-ink-mute">~{a.minutes} min{mine.length ? ` · best ${Math.round(best * 100)}%` : ""}</p>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export default function Page() {
  return <Suspense fallback={<Loading />}><GymInner /></Suspense>;
}
