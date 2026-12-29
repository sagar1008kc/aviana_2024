"use client";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { formatSeconds, getPower, getRealm, POWERS, videoOf, type Power } from "@/content/powers";
import { timer, track } from "@/lib/analytics";
import { getPowerProgress, putPowerProgress } from "@/lib/db";
import { bossScore, emptyProgress, reviewAvailable, tierOf, whatsNext, type PowerProgress, type Tier } from "@/lib/powers";
import { BadgeCelebration, ChoiceRunner } from "@/components/PowerChallenge";
import { BadgeRosette, ReadButton, TierStars, useReadAloud } from "@/components/academy";
import { Quizzy } from "@/components/Brand";
import { Icon } from "@/components/Icon";
import { ErrorNote, Loading } from "@/components/ui";

const STEPS = [
  { id: "watch", label: "Watch", icon: "play" },
  { id: "check", label: "Quick check", icon: "trophy" },
  { id: "mission", label: "Mission", icon: "target" },
] as const;
type StepId = (typeof STEPS)[number]["id"];

const RANK: Record<Tier, number> = { none: 0, bronze: 1, silver: 2, gold: 3 };

function Journey() {
  const id = useSearchParams().get("id") ?? "";
  const power = getPower(id);
  const [prog, setProg] = useState<PowerProgress | null>(null);
  const [step, setStep] = useState<StepId>("watch");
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
      setStep(!(pr.sceneDone && pr.activityDone) ? "watch" : pr.bossPassedAt === undefined ? "check" : "mission");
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
  const done: Record<StepId, boolean> = { watch: prog.sceneDone && prog.activityDone, check: prog.bossPassedAt !== undefined, mission: prog.missionDoneAt !== undefined };
  const next = POWERS[(POWERS.findIndex((p) => p.id === power.id) + 1) % POWERS.length];

  if (power.withGrownUp && !grownUpOk && !done.watch) {
    return (
      <div className="mx-auto flex max-w-lg flex-col items-center gap-4 py-10 text-center">
        <Quizzy mood="calm" size={120} />
        <h1 className="text-3xl font-bold">{power.title}</h1>
        <p className="text-lg text-ink-soft">This video is best to watch <strong>with a grown-up</strong> you trust, so you can talk about it together. Is a grown-up with you right now?</p>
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

      <nav aria-label="Power steps" className="grid grid-cols-3 gap-1.5">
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
        {step === "watch" && <Watch power={power} watched={done.watch} onWatched={() => void save({ sceneDone: true, cardsDone: true, activityDone: true })} onNext={() => setStep("check")} />}
        {step === "check" && <Check power={power} best={prog.bossBest} onResult={async (score, passed) => {
          await save({ bossBest: Math.max(prog.bossBest, score), ...(passed && prog.bossPassedAt === undefined ? { bossPassedAt: Date.now() } : {}) });
        }} onNext={() => setStep("mission")} onRewatch={() => setStep("watch")} />}
        {step === "mission" && <Mission power={power} prog={prog} save={save} next={next} />}
      </section>
    </div>
  );
}

/** The power's cartoon. Watching it to the end (or nearly) earns bronze. */
function Watch({ power, watched, onWatched, onNext }: { power: Power; watched: boolean; onWatched: () => void; onNext: () => void }) {
  const v = videoOf(power.id);
  const ref = useRef<HTMLVideoElement>(null);
  const [done, setDone] = useState(watched);
  const stop = useRef<(() => void) | null>(null);
  const read = useReadAloud();
  useEffect(() => () => stop.current?.(), []);
  const finish = () => {
    if (done) return;
    setDone(true);
    track("power_video_done", { power: power.id });
    if (!watched) onWatched();
  };
  return (
    <div className="space-y-4">
      <div className="rounded-2xl bg-paper p-4">
        <p className="font-display text-sm font-semibold uppercase tracking-wide text-grape-600">The big question</p>
        <p className="font-display text-2xl font-semibold">{power.bigQuestion}</p>
      </div>
      <div className="overflow-hidden rounded-2xl border-2 border-ink bg-ink shadow-pop">
        <video ref={ref} key={power.id} className="aspect-video w-full" controls playsInline preload="metadata" poster={v.poster}
          aria-label={`Video: ${power.title}`}
          onPlay={() => { if (!stop.current) { track("power_video_play", { power: power.id }); stop.current = timer("power_video_time", { power: power.id }); } }}
          onPause={() => { stop.current?.(); stop.current = null; }}
          onTimeUpdate={(e) => { const el = e.currentTarget; if (el.duration && el.currentTime / el.duration >= 0.9) finish(); }}
          onEnded={() => { stop.current?.(); stop.current = null; finish(); }}>
          <source src={v.src} type="video/mp4" />
          <track kind="captions" src={v.captions} srcLang="en" label="English" default />
        </video>
      </div>
      <p className="flex flex-wrap items-center gap-2 text-sm font-bold text-ink-mute">
        <span className="chip"><Icon name="play" size={14} /> {formatSeconds(power.seconds)}</span>
        <span>Captions are on. Tap CC to turn them off.</span>
      </p>
      <div className="rounded-2xl border-2 border-ink/15 bg-white p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xl font-bold">Remember</h2>
          <ReadButton read={read} text={power.learned.join(" ")} />
        </div>
        <ol className="mt-2 space-y-2">
          {power.learned.map((t, i) => (
            <li key={t} className="flex items-start gap-3 text-lg font-bold">
              <span aria-hidden="true" className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-grape-500 font-display text-white">{i + 1}</span>{t}
            </li>
          ))}
        </ol>
      </div>
      {done
        ? <button className="btn btn-primary w-full animate-pop" onClick={onNext}>Quick check: 4 questions <Icon name="arrowRight" /></button>
        : <p className="rounded-2xl bg-sky-50 p-3 text-center font-bold text-sky-700">Watch to the end to unlock the quick check and your bronze badge.</p>}
    </div>
  );
}

function Check({ power, best, onResult, onNext, onRewatch }: { power: Power; best: number; onResult: (score: number, passed: boolean) => Promise<void>; onNext: () => void; onRewatch: () => void }) {
  const [run, setRun] = useState(0);
  const [state, setState] = useState<"intro" | "play" | "done">("intro");
  const [result, setResult] = useState<ReturnType<typeof bossScore> | null>(null);
  if (state === "intro") {
    return (
      <div className="flex flex-col items-center gap-3 text-center">
        <Quizzy mood="think" size={110} />
        <h2 className="text-3xl font-bold">Quick check</h2>
        <p className="max-w-md text-lg text-ink-soft">4 questions about the video. Get <strong>3 right on your first try</strong> to earn silver! If you pick a wrong one, you can try again and learn why.</p>
        {best > 0 && <p className="chip">Best so far: {best} of 4</p>}
        <button className="btn btn-primary" onClick={() => setState("play")}>I'm ready!</button>
      </div>
    );
  }
  if (state === "play") {
    return <ChoiceRunner key={run} questions={power.check} label={(i, n) => `Question ${i + 1} of ${n}`} onFinish={async (ft) => { const r = bossScore(ft); setResult(r); setState("done"); track("power_check", { power: power.id, score: r.score }); await onResult(r.score, r.passed); }} />;
  }
  return (
    <div className="flex flex-col items-center gap-3 text-center" role="status">
      <p className="text-5xl" aria-label={`${result!.stars} of 3 stars`}>{"⭐".repeat(result!.stars)}{"☆".repeat(3 - result!.stars)}</p>
      <h2 className="text-3xl font-bold">{result!.passed ? "Super learner!" : "So close!"}</h2>
      <p className="text-lg text-ink-soft">{result!.score} of 4 right on the first try. {result!.passed ? "Next: your real-life mission." : "Watch the video again, then have another go. You're getting stronger!"}</p>
      <div className="flex flex-wrap justify-center gap-2">
        {!result!.passed && <button className="btn btn-primary" onClick={() => { setRun(run + 1); setState("play"); }}>Try again</button>}
        {!result!.passed && <button className="btn btn-ghost" onClick={onRewatch}><Icon name="play" /> Watch again</button>}
        {result!.passed && <button className="btn btn-primary" onClick={onNext}>Go to my mission <Icon name="arrowRight" /></button>}
        {result!.passed && result!.score < 4 && <button className="btn btn-ghost" onClick={() => { setRun(run + 1); setState("play"); }}>Go for 3 stars</button>}
      </div>
    </div>
  );
}

function Mission({ power, prog, save, next }: { power: Power; prog: PowerProgress; save: (p: Partial<PowerProgress>) => Promise<void>; next: Power }) {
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
      <div className="grid gap-2 sm:grid-cols-2">
        <Link href={`/powers/play/?id=${next.id}`} className="btn btn-primary">Next video: {next.title} <Icon name="arrowRight" /></Link>
        <Link href="/powers/" className="btn btn-ghost">Back to all powers</Link>
      </div>
    </div>
  );
}

export default function Page() {
  return <Suspense fallback={<Loading />}><Journey /></Suspense>;
}
