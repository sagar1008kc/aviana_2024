"use client";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { castOf, getPower, getRealm, type CharacterId, type Power } from "@/content/powers";
import { track } from "@/lib/analytics";
import { getPowerProgress, putPowerProgress } from "@/lib/db";
import { bossScore, emptyProgress, reviewAvailable, tierOf, whatsNext, type PowerProgress, type Tier } from "@/lib/powers";
import { PowerActivityView } from "@/components/PowerActivities";
import { BadgeCelebration, ChoiceRunner } from "@/components/PowerChallenge";
import { Avatar, BadgeRosette, ReadButton, TierStars, useReadAloud } from "@/components/academy";
import { Quizzy } from "@/components/Brand";
import { Icon } from "@/components/Icon";
import { ErrorNote, Loading } from "@/components/ui";

const STEPS = [
  { id: "scene", label: "Scene", icon: "play" },
  { id: "cards", label: "Power cards", icon: "sparkle" },
  { id: "train", label: "Train", icon: "brain" },
  { id: "boss", label: "Boss", icon: "trophy" },
  { id: "mission", label: "Mission", icon: "target" },
] as const;
type StepId = (typeof STEPS)[number]["id"];

const RANK: Record<Tier, number> = { none: 0, bronze: 1, silver: 2, gold: 3 };

function Journey() {
  const id = useSearchParams().get("id") ?? "";
  const power = getPower(id);
  const [prog, setProg] = useState<PowerProgress | null>(null);
  const [step, setStep] = useState<StepId>("scene");
  const [grownUpOk, setGrownUpOk] = useState(false);
  const [celebrate, setCelebrate] = useState<Exclude<Tier, "none"> | null>(null);
  const [error, setError] = useState<string | null>(null);
  const stepRef = useRef<HTMLElement>(null);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    stepRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [step]);

  useEffect(() => {
    if (!power) return;
    getPowerProgress(power.id).then((p) => {
      const pr = p ?? emptyProgress(power.id);
      setProg(pr);
      setStep(!pr.sceneDone ? "scene" : !pr.cardsDone ? "cards" : !pr.activityDone ? "train" : pr.bossPassedAt === undefined ? "boss" : "mission");
    }, (e) => setError(String(e)));
  }, [power]);

  const save = useCallback(async (patch: Partial<PowerProgress>) => {
    if (!prog) return;
    const before = tierOf(prog);
    const next = { ...prog, ...patch };
    setProg(next);
    await putPowerProgress(next);
    const after = tierOf(next);
    if (RANK[after] > RANK[before] && after !== "none") { setCelebrate(after); track("power_badge", { power: next.id, badge: after }); }
  }, [prog]);

  if (!power) return <ErrorNote error={new Error("We couldn't find that power.")} />;
  if (error) return <ErrorNote error={new Error(error)} />;
  if (!prog) return <Loading />;

  const realm = getRealm(power.realm);
  const tier = tierOf(prog);
  const { hero, mentor } = castOf(power);
  const done: Record<StepId, boolean> = { scene: prog.sceneDone, cards: prog.cardsDone, train: prog.activityDone, boss: prog.bossPassedAt !== undefined, mission: prog.missionDoneAt !== undefined };

  if (power.withGrownUp && !grownUpOk && !prog.sceneDone) {
    return (
      <div className="mx-auto flex max-w-lg flex-col items-center gap-4 py-10 text-center">
        <Quizzy mood="calm" size={120} />
        <h1 className="text-3xl font-bold">{power.title}</h1>
        <p className="text-lg text-ink-soft">This power is best to do <strong>with a grown-up</strong> you trust. Is a grown-up with you right now?</p>
        <div className="flex flex-wrap justify-center gap-2">
          <button className="btn btn-primary" onClick={() => setGrownUpOk(true)}>Yes, a grown-up is here</button>
          <Link className="btn btn-ghost" href="/powers/">Not now</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      {celebrate && <BadgeCelebration badge={power.badge} tier={celebrate} onClose={() => setCelebrate(null)} />}
      <Link href="/powers/" className="inline-flex min-h-11 items-center gap-1 font-bold text-ink-soft hover:text-ink"><Icon name="arrowLeft" size={18} /> Superpower Academy</Link>

      <header className="card flex items-center gap-4 p-4 sm:p-5">
        <BadgeRosette name={power.badge} tier={tier} size={80} />
        <div className="min-w-0 flex-1">
          <p className="eyebrow">{realm.name}{power.chapter ? ` · Book chapter ${power.chapter}` : ""}</p>
          <h1 className="text-2xl font-bold sm:text-3xl">{power.title}</h1>
          <p className="text-sm font-bold text-ink-soft"><TierStars tier={tier} /> {whatsNext(prog)}</p>
        </div>
      </header>

      <nav aria-label="Power steps" className="grid grid-cols-5 gap-1.5">
        {STEPS.map((s, i) => {
          const unlocked = i === 0 || done[STEPS[i - 1].id] || done[s.id];
          return (
            <button key={s.id} type="button" disabled={!unlocked} onClick={() => setStep(s.id)} aria-current={step === s.id ? "step" : undefined}
              className={`flex min-h-16 flex-col items-center justify-center gap-0.5 rounded-2xl border-2 px-1 text-xs font-extrabold sm:text-sm ${step === s.id ? "border-ink bg-grape-500 text-white shadow-pop-sm" : done[s.id] ? "border-mint-600 bg-mint-50 text-mint-700" : unlocked ? "border-ink/20 bg-white" : "border-ink/10 bg-white/50 text-ink-mute"}`}>
              <Icon name={done[s.id] && step !== s.id ? "check" : unlocked ? s.icon : "lock"} size={20} />{s.label}
            </button>
          );
        })}
      </nav>

      <section ref={stepRef} className="card scroll-mt-24 p-4 sm:p-6" aria-live="polite">
        {step === "scene" && <Scene power={power} hero={hero} mentor={mentor} onDone={async () => { await save({ sceneDone: true }); setStep("cards"); }} />}
        {step === "cards" && <Cards power={power} onDone={async () => { await save({ cardsDone: true }); setStep("train"); }} />}
        {step === "train" && (
          <div className="space-y-4">
            <h2 className="text-2xl font-bold">Training time!</h2>
            <PowerActivityView activity={power.activity} saved={prog.activityData} onDone={(data) => {
              if (data?.partial) { void save({ activityData: data }); return; }
              void save({ activityDone: true, activityData: data ?? prog.activityData });
            }} />
            {prog.activityDone && <button className="btn btn-sun w-full" onClick={() => setStep("boss")}>On to the Boss Challenge <Icon name="arrowRight" /></button>}
          </div>
        )}
        {step === "boss" && <Boss power={power} hero={hero} mentor={mentor} best={prog.bossBest} onResult={async (score, passed) => {
          await save({ bossBest: Math.max(prog.bossBest, score), ...(passed && prog.bossPassedAt === undefined ? { bossPassedAt: Date.now() } : {}) });
        }} onNext={() => setStep("mission")} />}
        {step === "mission" && <Mission power={power} prog={prog} save={save} />}
      </section>
    </div>
  );
}

function Scene({ power, hero, mentor, onDone }: { power: Power; hero: CharacterId; mentor: CharacterId; onDone: () => void }) {
  const [playing, setPlaying] = useState(false);
  const read = useReadAloud();
  const setup = power.story.slice(0, 2);
  return (
    <div className="space-y-4">
      <div className="rounded-2xl bg-paper p-4">
        <p className="font-display text-sm font-semibold uppercase tracking-wide text-grape-600">The big question</p>
        <p className="font-display text-2xl font-semibold">{power.bigQuestion}</p>
      </div>
      {!playing ? (
        <>
          <div className="space-y-3">
            {setup.map((p, i) => (
              <div key={i} className={`flex items-end gap-3 ${p.who !== "narrator" && i % 2 ? "flex-row-reverse text-right" : ""}`}>
                <Avatar who={p.who} face={i === 0 ? "think" : "happy"} size={56} />
                <div className="max-w-[80%] rounded-2xl border-2 border-ink bg-white p-3">
                  {p.scene && <p className="text-sm font-extrabold text-ink-mute">{p.scene}</p>}
                  <p className="text-lg font-bold">{p.text}</p>
                </div>
              </div>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <ReadButton read={read} text={setup.map((p) => `${p.scene ?? ""} ${p.text}`).join(" ")} />
            <button className="btn btn-primary flex-1" onClick={() => setPlaying(true)}>You decide! <Icon name="arrowRight" /></button>
          </div>
        </>
      ) : (
        <ChoiceRunner questions={power.check.slice(0, 2)} hero={hero} mentor={mentor} shuffle={false} label={(i, n) => `Scene choice ${i + 1} of ${n}`} onFinish={onDone} />
      )}
    </div>
  );
}

function Cards({ power, onDone }: { power: Power; onDone: () => void }) {
  const [flipped, setFlipped] = useState<number[]>([]);
  const all = flipped.length === power.learned.length;
  return (
    <div className="space-y-4">
      <h2 className="text-2xl font-bold">Collect your power cards</h2>
      <p className="text-ink-soft">Tap each card to reveal a power tip.</p>
      <div className="grid gap-3 sm:grid-cols-3">
        {power.learned.map((t, i) => {
          const open = flipped.includes(i);
          return (
            <button key={i} type="button" aria-pressed={open} onClick={() => setFlipped((f) => (f.includes(i) ? f : [...f, i]))}
              className={`flex min-h-40 flex-col items-center justify-center gap-2 rounded-blob border-2 border-ink p-4 text-center shadow-pop transition ${open ? "bg-white animate-pop" : "bg-grape-500 text-white hover:-translate-y-1"}`}>
              {open ? <><span className="font-display text-sm font-semibold text-grape-600">POWER TIP {i + 1}</span><span className="text-lg font-bold">{t}</span></>
                : <><span className="text-5xl" aria-hidden="true">✨</span><span className="font-display text-xl font-semibold">Card {i + 1}</span><span className="text-sm">Tap to reveal</span></>}
            </button>
          );
        })}
      </div>
      {all && <button className="btn btn-primary w-full animate-pop" onClick={onDone}>Got all 3 cards! Start training <Icon name="arrowRight" /></button>}
    </div>
  );
}

function Boss({ power, hero, mentor, best, onResult, onNext }: { power: Power; hero: CharacterId; mentor: CharacterId; best: number; onResult: (score: number, passed: boolean) => Promise<void>; onNext: () => void }) {
  const [run, setRun] = useState(0);
  const [state, setState] = useState<"intro" | "play" | "done">("intro");
  const [result, setResult] = useState<ReturnType<typeof bossScore> | null>(null);
  if (state === "intro") {
    return (
      <div className="flex flex-col items-center gap-3 text-center">
        <span className="text-6xl" aria-hidden="true">🐉</span>
        <h2 className="text-3xl font-bold">Boss Challenge</h2>
        <p className="max-w-md text-lg text-ink-soft">4 tricky situations, all mixed up. Get <strong>3 right on your first try</strong> to earn silver! You can always fix wrong answers to learn.</p>
        {best > 0 && <p className="chip">Best so far: {best} of 4</p>}
        <button className="btn btn-primary" onClick={() => setState("play")}>Face the boss!</button>
      </div>
    );
  }
  if (state === "play") {
    return <ChoiceRunner key={run} questions={power.check} hero={hero} mentor={mentor} label={(i, n) => `Boss round ${i + 1} of ${n}`} onFinish={async (ft) => { const r = bossScore(ft); setResult(r); setState("done"); await onResult(r.score, r.passed); }} />;
  }
  return (
    <div className="flex flex-col items-center gap-3 text-center" role="status">
      <p className="text-5xl" aria-label={`${result!.stars} of 3 stars`}>{"⭐".repeat(result!.stars)}{"☆".repeat(3 - result!.stars)}</p>
      <h2 className="text-3xl font-bold">{result!.passed ? "You beat the boss!" : "So close!"}</h2>
      <p className="text-lg text-ink-soft">{result!.score} of 4 right on the first try. {result!.passed ? "Next: your real-life mission." : "Try again — you learned the answers, so you're even stronger now."}</p>
      <div className="flex flex-wrap justify-center gap-2">
        {!result!.passed && <button className="btn btn-primary" onClick={() => { setRun(run + 1); setState("play"); }}>Rematch!</button>}
        {result!.passed && <button className="btn btn-primary" onClick={onNext}>Go to my mission <Icon name="arrowRight" /></button>}
        {result!.passed && result!.score < 4 && <button className="btn btn-ghost" onClick={() => { setRun(run + 1); setState("play"); }}>Go for 3 stars</button>}
      </div>
    </div>
  );
}

function Mission({ power, prog, save }: { power: Power; prog: PowerProgress; save: (p: Partial<PowerProgress>) => Promise<void> }) {
  const [confirm, setConfirm] = useState(false);
  const silver = prog.bossPassedAt !== undefined;
  return (
    <div className="space-y-5">
      <h2 className="text-2xl font-bold">I can…</h2>
      <ul className="space-y-2">
        {power.iCan.map((t, i) => {
          const on = prog.iCan.includes(i);
          return (
            <li key={t}><label className={`flex min-h-12 cursor-pointer items-center gap-3 rounded-2xl border-2 p-3 font-bold has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-sky-500 ${on ? "border-mint-600 bg-mint-50" : "border-ink/15 bg-white"}`}>
              <input type="checkbox" className="h-6 w-6 accent-mint-600" checked={on} onChange={() => void save({ iCan: on ? prog.iCan.filter((x) => x !== i) : [...prog.iCan, i] })} />{t}
            </label></li>
          );
        })}
      </ul>

      <div className="rounded-blob border-2 border-ink bg-sun-50 p-5">
        <p className="eyebrow text-sun-700">Real-life mission</p>
        <h3 className="text-2xl font-bold">🎯 {power.mission.title}</h3>
        <p className="mt-1 text-lg">{power.mission.text}</p>
        {prog.missionDoneAt !== undefined ? (
          <p className="mt-3 font-bold text-mint-700">✓ Mission complete on {new Date(prog.missionDoneAt).toLocaleDateString()}!</p>
        ) : confirm ? (
          <div className="mt-3 space-y-2 rounded-2xl bg-white p-3">
            <p className="font-bold">Grown-up: did you see your child do this mission?</p>
            <div className="flex flex-wrap gap-2">
              <button className="btn btn-primary btn-sm" onClick={() => { void save({ missionDoneAt: Date.now() }); setConfirm(false); }}>Yes, I saw it!</button>
              <button className="btn btn-ghost btn-sm" onClick={() => setConfirm(false)}>Not yet</button>
            </div>
          </div>
        ) : (
          <button className="btn btn-sun mt-3" onClick={() => setConfirm(true)}>I did my mission!</button>
        )}
      </div>

      {silver && prog.reviewPassedAt === undefined && (
        reviewAvailable(prog)
          ? <Link href={`/powers/review/?id=${power.id}`} className="btn btn-primary w-full">⚡ Power-Up review is ready — go for gold!</Link>
          : <p className="rounded-2xl bg-sky-50 p-3 font-bold text-sky-700">⏰ Come back tomorrow for your Power-Up review. Remembering it on another day is what makes a skill stick!</p>
      )}

      <details className="rounded-2xl border-2 border-ink/15 bg-white p-4">
        <summary className="cursor-pointer font-display text-lg font-semibold">For grown-ups: what the research says</summary>
        <p className="mt-2 text-ink-soft">{power.grownUps.text}</p>
        <p className="mt-2 text-sm text-ink-mute">Sources: {power.grownUps.sources.join(" · ")}</p>
      </details>
      <Link href="/powers/" className="btn btn-ghost w-full">Back to all powers</Link>
    </div>
  );
}

export default function Page() {
  return <Suspense fallback={<Loading />}><Journey /></Suspense>;
}
