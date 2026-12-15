"use client";

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { getLevel, getSubject } from "@/content/catalog";
import { loadBank, questionMap } from "@/content/banks";
import type { Question, QuestionBank } from "@/content/types";
import { getAttempt, getProfile, putAttempt } from "@/lib/db";
import { evaluate, isAnswered, correctAnswerText } from "@/lib/evaluate";
import { startAttempt, submitAttempt, modeLabel, QuestError } from "@/lib/quest";
import { formatClock, isExpired, pause, remainingMs, resume } from "@/lib/timer";
import { isFormal, isInstantFeedback, type Attempt, type Response } from "@/lib/types";
import { QuestionView } from "@/components/QuestionView";
import { Quizzy } from "@/components/Brand";
import { Icon } from "@/components/Icon";
import { Dialog, ErrorNote, Loading, ProgressBar, useNow } from "@/components/ui";

type Phase = "question" | "review" | "section-break";

function Play() {
  const params = useSearchParams();
  const router = useRouter();
  const id = params.get("id");
  const newMode = params.get("new");
  const [attempt, setAttempt] = useState<Attempt | null>(null);
  const [bank, setBank] = useState<QuestionBank | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [phase, setPhase] = useState<Phase>("question");
  const [navOpen, setNavOpen] = useState(false);
  const [confirmSubmit, setConfirmSubmit] = useState(false);
  const [exitOpen, setExitOpen] = useState(false);
  const [timeUp, setTimeUp] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [hintsAllowed, setHintsAllowed] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [announce, setAnnounce] = useState("");
  const sectionsSeen = useRef(new Set<number>());
  const started = useRef(false);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const latest = useRef<Attempt | null>(null);
  const warned = useRef(new Set<number>());
  const now = useNow(1000);

  // ── Create a new attempt, then switch the URL to its id (refresh-safe). ──
  useEffect(() => {
    if (!newMode || id || started.current) return;
    started.current = true;
    const subject = params.get("subject") ?? "";
    const grade = Number(params.get("grade") ?? 0);
    const skills = (params.get("skills") ?? "").split(",").filter(Boolean);
    startAttempt({ mode: newMode as Attempt["mode"], subject, grade, skills })
      .then((a) => router.replace(`/quest/play/?id=${a.id}`))
      .catch((e) => setError(e instanceof QuestError ? e.message : String(e?.message ?? e)));
  }, [newMode, id, params, router]);

  // ── Load an existing attempt. ──
  useEffect(() => {
    if (!id) return;
    let alive = true;
    (async () => {
      const a = await getAttempt(id);
      if (!a) throw new QuestError("We couldn't find that challenge on this device.");
      if (a.status === "submitted") { router.replace(`/quest/results/?id=${a.id}`); return; }
      const [b, profile] = await Promise.all([loadBank(a.subject, a.grade), getProfile()]);
      if (!b) throw new QuestError("The questions for this challenge are missing.");
      if (!alive) return;
      setHintsAllowed(profile.showHints);
      latest.current = a;
      setBank(b);
      setAttempt(a);
      // Time ran out while the learner was away: submit what was saved.
      if (isFormal(a.mode) && isExpired(a, Date.now())) {
        setTimeUp(true);
        const { attempt: done } = await submitAttempt(a, b, "time");
        latest.current = done;
        setAttempt(done);
      }
    })().catch((e) => alive && setError(e instanceof Error ? e.message : String(e)));
    return () => { alive = false; };
  }, [id, router]);

  const questions = useMemo(() => (bank ? questionMap(bank) : new Map<string, Question>()), [bank]);
  const formal = attempt ? isFormal(attempt.mode) : false;
  const instant = attempt ? isInstantFeedback(attempt.mode) || attempt.mode === "skill-check" : false;
  const level = attempt ? getLevel(attempt.grade) : undefined;

  // ── Autosave (debounced) + flush when the page is hidden or closed. ──
  const flush = useCallback(() => {
    if (saveTimer.current) { clearTimeout(saveTimer.current); saveTimer.current = null; }
    if (latest.current && latest.current.status === "in-progress") void putAttempt(latest.current);
  }, []);
  const update = useCallback((fn: (a: Attempt) => Attempt, immediate = false) => {
    setAttempt((prev) => {
      if (!prev) return prev;
      const next = fn(prev);
      latest.current = next;
      if (saveTimer.current) clearTimeout(saveTimer.current);
      if (immediate) void putAttempt(next);
      else saveTimer.current = setTimeout(() => void putAttempt(next), 250);
      return next;
    });
  }, []);
  useEffect(() => {
    const onHide = () => { if (document.visibilityState === "hidden") flush(); };
    window.addEventListener("pagehide", flush);
    document.addEventListener("visibilitychange", onHide);
    return () => { window.removeEventListener("pagehide", flush); document.removeEventListener("visibilitychange", onHide); flush(); };
  }, [flush]);

  // Warn before closing the tab mid-challenge (answers are saved, but the clock keeps running).
  useEffect(() => {
    if (!formal || attempt?.status !== "in-progress") return;
    const h = (e: BeforeUnloadEvent) => { e.preventDefault(); };
    window.addEventListener("beforeunload", h);
    return () => window.removeEventListener("beforeunload", h);
  }, [formal, attempt?.status]);

  const doSubmit = useCallback(async (endedBy: "learner" | "time") => {
    const a = latest.current;
    if (!a || !bank || a.status === "submitted") return;
    setSubmitting(true);
    flush();
    const { attempt: done } = await submitAttempt(a, bank, endedBy);
    latest.current = done;
    setAttempt(done);
    if (endedBy === "time") setTimeUp(true);
    else router.push(`/quest/results/?id=${done.id}`);
  }, [bank, flush, router]);

  // ── Timer: recomputed from timestamps every tick. ──
  const remaining = attempt && formal ? remainingMs(attempt, now) : null;
  useEffect(() => {
    if (!attempt || !formal || attempt.status !== "in-progress" || attempt.pausedAt !== null || remaining === null) return;
    if (remaining <= 0) { void doSubmit("time"); return; }
    for (const mins of [10, 5, 1]) {
      if (remaining <= mins * 60_000 && !warned.current.has(mins) && attempt.timeLimitMs! > mins * 60_000 * 2) {
        warned.current.add(mins);
        setAnnounce(`${mins} minute${mins > 1 ? "s" : ""} left. You're doing great — keep going at your own pace.`);
      }
    }
  }, [remaining, attempt, formal, doSubmit]);

  if (error) {
    return (
      <div className="mx-auto flex max-w-lg flex-col items-center gap-4 px-4 py-16 text-center">
        <Quizzy mood="think" size={120} />
        <h1 className="text-3xl font-bold">Hmm, we can&apos;t start that</h1>
        <p className="text-lg text-ink-soft">{error}</p>
        <Link href="/quest/" className="btn btn-primary">Back to Quizzy Quest</Link>
      </div>
    );
  }
  if (!attempt || !bank) return <Loading label="Getting your questions ready…" />;

  const subject = getSubject(attempt.subject)!;
  const total = attempt.questionIds.length;
  const idx = Math.min(attempt.currentIndex, total - 1);
  const qid = attempt.questionIds[idx];
  const q = questions.get(qid)!;
  const response = attempt.responses[qid];
  const checked = !!attempt.checked[qid];
  const answeredCount = attempt.questionIds.filter((x) => isAnswered(attempt.responses[x])).length;
  const unanswered = total - answeredCount;
  const paused = attempt.pausedAt !== null;
  const sectionSize = level?.sectionSize ?? 10;

  if (timeUp && attempt.status === "submitted") {
    return (
      <div className="mx-auto flex max-w-lg flex-col items-center gap-4 px-4 py-16 text-center" role="alert">
        <Quizzy mood="calm" size={130} />
        <h1 className="text-3xl font-bold">Time&apos;s up — and that&apos;s okay!</h1>
        <p className="text-lg text-ink-soft">We saved and submitted {answeredCount === 1 ? "the 1 answer" : `all ${answeredCount} answers`} you gave. Let&apos;s see what you discovered.</p>
        <Link href={`/quest/results/?id=${attempt.id}`} className="btn btn-primary">See my results</Link>
      </div>
    );
  }

  const setResponse = (r: Response) => update((a) => ({ ...a, responses: { ...a.responses, [qid]: r } }));
  const goTo = (i: number) => {
    setShowHint(false);
    setPhase("question");
    update((a) => ({ ...a, currentIndex: Math.max(0, Math.min(total - 1, i)) }), true);
    window.scrollTo({ top: 0 });
  };
  const next = () => {
    if (idx === total - 1) {
      if (formal) { setPhase("review"); flush(); return; }
      void doSubmit("learner");
      return;
    }
    const nextIdx = idx + 1;
    if (formal && nextIdx % sectionSize === 0 && !sectionsSeen.current.has(nextIdx)) {
      sectionsSeen.current.add(nextIdx);
      update((a) => ({ ...a, currentIndex: nextIdx }), true);
      setPhase("section-break");
      return;
    }
    goTo(nextIdx);
  };
  const toggleFlag = () => update((a) => ({ ...a, flagged: a.flagged.includes(qid) ? a.flagged.filter((x) => x !== qid) : [...a.flagged, qid] }), true);
  const takeBreak = () => { update((a) => pause(a, Date.now()), true); setExitOpen(false); };
  const endBreak = () => { update((a) => resume(a, Date.now()), true); setPhase("question"); };
  const check = () => {
    update((a) => ({ ...a, checked: { ...a.checked, [qid]: true } }), true);
    setAnnounce(evaluate(q, response) ? "Correct!" : `Not quite. The answer is ${correctAnswerText(q)}.`);
  };
  const useHint = () => { setShowHint(true); update((a) => ({ ...a, hintsUsed: { ...a.hintsUsed, [qid]: true } }), true); };

  const lowTime = remaining !== null && remaining <= 5 * 60_000;
  const correctNow = checked ? evaluate(q, response) : false;

  return (
    <div className="min-h-dvh bg-paper">
      <p className="sr-only" aria-live="polite" role="status">{announce}</p>
      {/* Focused top bar */}
      <header className="sticky top-0 z-20 border-b-2 border-ink bg-white">
        <div className="mx-auto flex max-w-3xl items-center gap-3 px-3 py-2">
          <button className="btn btn-ghost btn-sm" onClick={() => (formal ? setExitOpen(true) : (flush(), router.push(`/quest/briefing/?subject=${attempt.subject}&grade=${attempt.grade}`)))} aria-label="Exit challenge">
            <Icon name="x" size={20} /><span className="hidden sm:inline">Exit</span>
          </button>
          <div className="min-w-0 flex-1 leading-tight">
            <p className="truncate font-display text-base font-semibold">{modeLabel(attempt.mode)}</p>
            <p className="truncate text-xs font-bold text-ink-soft">{subject.shortName} · Level {attempt.level}</p>
          </div>
          {formal && remaining !== null ? (
            <div className={`flex items-center gap-1.5 rounded-xl border-2 px-3 py-1.5 font-display text-lg font-semibold tabular-nums ${lowTime ? "border-coral-600 bg-coral-100 text-coral-700" : "border-ink bg-paper"}`} aria-label={`Time remaining ${formatClock(remaining)}`} role="timer">
              <Icon name="clock" size={18} />{formatClock(remaining)}
            </div>
          ) : (
            <span className="chip bg-mint-100 text-mint-700">Untimed</span>
          )}
          {formal && <button className="btn btn-ghost btn-sm" onClick={takeBreak} aria-label="Take a break (pauses the timer)"><Icon name="pause" size={20} /></button>}
        </div>
        <div className="mx-auto flex max-w-3xl items-center gap-3 px-3 pb-2">
          <button onClick={() => setNavOpen(true)} className="inline-flex min-h-11 items-center whitespace-nowrap rounded-lg px-1 text-sm font-extrabold text-grape-700 underline decoration-2 underline-offset-2" aria-haspopup="dialog">
            Question {idx + 1} of {total}
          </button>
          <ProgressBar value={answeredCount} max={total} label={`${answeredCount} of ${total} answered`} className="!h-3" />
        </div>
      </header>

      <div className="mx-auto max-w-3xl px-4 pb-40 pt-6">
        {paused ? (
          <BreakScreen onResume={endBreak} young={(attempt.grade ?? 1) <= 3} />
        ) : phase === "section-break" ? (
          <section className="card mx-auto flex max-w-lg flex-col items-center gap-4 p-8 text-center animate-pop">
            <Quizzy mood="cheer" size={120} />
            <h2 className="text-3xl font-bold">Section {Math.round(idx / sectionSize)} complete!</h2>
            <p className="text-lg text-ink-soft">You&apos;ve reached question {idx + 1} of {total}. Want to stretch, get a drink of water, or keep the streak rolling?</p>
            <div className="flex flex-wrap justify-center gap-3">
              <button className="btn btn-sun" onClick={takeBreak}><Icon name="cup" /> Take a break</button>
              <button className="btn btn-primary" onClick={() => setPhase("question")}>Keep going <Icon name="arrowRight" /></button>
            </div>
          </section>
        ) : phase === "review" ? (
          <ReviewScreen attempt={attempt} questions={questions} onGo={goTo} onSubmit={() => setConfirmSubmit(true)} />
        ) : (
          <article key={qid} className="animate-rise" aria-label={`Question ${idx + 1} of ${total}`}>
            <QuestionView question={q} response={response} onChange={setResponse} optionOrder={attempt.optionOrder[qid]} itemOrder={attempt.itemOrder[qid]} number={idx + 1} locked={checked} reveal={checked} />

            {instant && !checked && hintsAllowed && (
              <div className="mt-5">
                {showHint || attempt.hintsUsed[qid] ? (
                  <p className="flex gap-2 rounded-2xl bg-sun-100 p-4 font-bold"><Icon name="lightbulb" className="shrink-0 text-sun-700" /> {q.hint}</p>
                ) : (
                  <button className="link inline-flex items-center gap-1" onClick={useHint}><Icon name="lightbulb" size={18} /> Need a hint?</button>
                )}
              </div>
            )}

            {checked && (
              <div className={`mt-5 rounded-blob border-2 p-5 animate-pop ${correctNow ? "border-mint-600 bg-mint-50" : "border-sun-700 bg-sun-50"}`} role="status">
                <p className="flex items-center gap-2 font-display text-2xl font-semibold">
                  {correctNow ? <><Icon name="sparkle" className="text-mint-700" /> Brilliant!</> : <><Icon name="lightbulb" className="text-sun-700" /> Good try — here&apos;s the idea</>}
                </p>
                {!correctNow && <p className="mt-1 font-bold">Answer: {correctAnswerText(q)}</p>}
                <p className="mt-2 text-lg">{q.explanation}</p>
              </div>
            )}
          </article>
        )}
      </div>

      {/* Bottom action bar */}
      {!paused && phase === "question" && (
        <nav className="pb-safe fixed inset-x-0 bottom-0 z-20 border-t-2 border-ink bg-white" aria-label="Question navigation">
          <div className="mx-auto flex max-w-3xl items-center gap-2 px-3 py-3">
            <button className="btn btn-ghost btn-sm" onClick={() => goTo(idx - 1)} disabled={idx === 0} aria-label="Previous question"><Icon name="arrowLeft" /></button>
            {formal && (
              <button className={`btn btn-sm ${attempt.flagged.includes(qid) ? "btn-sun" : "btn-ghost"}`} onClick={toggleFlag} aria-pressed={attempt.flagged.includes(qid)} aria-label={attempt.flagged.includes(qid) ? "Flagged" : "Flag"}>
                <Icon name="flag" size={18} /><span className="hidden sm:inline">{attempt.flagged.includes(qid) ? "Flagged" : "Flag"}</span>
              </button>
            )}
            <div className="flex-1" />
            {instant && !checked ? (
              <>
                <button className="btn btn-ghost btn-sm" onClick={next}>Skip</button>
                <button className="btn btn-primary" onClick={check} disabled={!isAnswered(response)}>Check answer</button>
              </>
            ) : (
              <button className="btn btn-primary" onClick={next} disabled={submitting}>
                {idx === total - 1 ? (formal ? "Review answers" : "Finish") : formal && !isAnswered(response) ? "Skip for now" : "Next"} <Icon name="arrowRight" />
              </button>
            )}
          </div>
        </nav>
      )}

      <Dialog open={navOpen} onClose={() => setNavOpen(false)} title="Jump to a question" labelledBy="nav-title">
        <div className="mb-3 flex flex-wrap gap-3 text-sm font-bold">
          <span className="flex items-center gap-1"><span className="h-4 w-4 rounded bg-grape-500" /> Answered</span>
          <span className="flex items-center gap-1"><span className="h-4 w-4 rounded border-2 border-ink bg-white" /> Not yet</span>
          <span className="flex items-center gap-1"><span className="h-4 w-4 rounded bg-sun-500" /> Flagged</span>
        </div>
        <ol className="grid grid-cols-6 gap-2 sm:grid-cols-7">
          {attempt.questionIds.map((x, i) => {
            const ans = isAnswered(attempt.responses[x]);
            const flag = attempt.flagged.includes(x);
            return (
              <li key={x}>
                <button onClick={() => { setNavOpen(false); goTo(i); }} aria-label={`Question ${i + 1}: ${ans ? "answered" : "not answered"}${flag ? ", flagged" : ""}`} aria-current={i === idx ? "step" : undefined}
                  className={`grid h-11 w-full place-items-center rounded-xl border-2 font-display font-semibold ${flag ? "border-ink bg-sun-500" : ans ? "border-ink bg-grape-500 text-white" : "border-ink/30 bg-white"} ${i === idx ? "ring-4 ring-sky-500" : ""}`}>{i + 1}</button>
              </li>
            );
          })}
        </ol>
        <div className="mt-5 flex justify-end gap-2">
          {formal && <button className="btn btn-sun btn-sm" onClick={() => { setNavOpen(false); setPhase("review"); }}>Review &amp; submit</button>}
          <button className="btn btn-ghost btn-sm" onClick={() => setNavOpen(false)}>Close</button>
        </div>
      </Dialog>

      <Dialog open={confirmSubmit} onClose={() => setConfirmSubmit(false)} title="Ready to submit?" labelledBy="submit-title">
        <p className="text-lg">You answered <strong>{answeredCount} of {total}</strong> questions.</p>
        {unanswered > 0 && <p className="mt-2 rounded-2xl bg-sun-100 p-3 font-bold">{unanswered} question{unanswered > 1 ? "s are" : " is"} still unanswered. You can go back, or submit now.</p>}
        <p className="mt-2 text-ink-soft">After you submit, you&apos;ll see your results and explanations. You can&apos;t change answers afterwards.</p>
        <div className="mt-5 flex flex-wrap justify-end gap-2">
          <button className="btn btn-ghost" onClick={() => setConfirmSubmit(false)}>Go back</button>
          <button className="btn btn-primary" onClick={() => { setConfirmSubmit(false); void doSubmit("learner"); }} disabled={submitting}>Yes, submit</button>
        </div>
      </Dialog>

      <Dialog open={exitOpen} onClose={() => setExitOpen(false)} title="Need to stop?" labelledBy="exit-title">
        <p className="text-lg">Your answers are saved. If you leave, <strong>the timer keeps running</strong>. Taking a break pauses it instead.</p>
        <div className="mt-5 flex flex-wrap justify-end gap-2">
          <button className="btn btn-ghost" onClick={() => setExitOpen(false)}>Keep playing</button>
          <button className="btn btn-sun" onClick={takeBreak}><Icon name="pause" /> Take a break</button>
          <button className="btn btn-danger" onClick={() => { flush(); router.push("/quest/"); }}>Leave for now</button>
        </div>
      </Dialog>
    </div>
  );
}

function BreakScreen({ onResume, young }: { onResume: () => void; young: boolean }) {
  return (
    <section className="card mx-auto flex max-w-lg flex-col items-center gap-4 p-8 text-center animate-pop" aria-labelledby="break-h">
      <Quizzy mood="calm" size={120} />
      <h2 id="break-h" className="text-3xl font-bold">Break time — the clock is paused</h2>
      <p className="text-lg text-ink-soft">{young ? "Wiggle your fingers, stretch up high like a tree, and take three big balloon breaths." : "Stand up, stretch, and rest your eyes by looking at something far away for 20 seconds."}</p>
      <p className="text-sm font-bold text-ink-mute">Questions are hidden during breaks.</p>
      <button className="btn btn-primary" onClick={onResume} autoFocus><Icon name="play" /> I&apos;m ready — continue</button>
    </section>
  );
}

function ReviewScreen({ attempt, questions, onGo, onSubmit }: { attempt: Attempt; questions: Map<string, Question>; onGo: (i: number) => void; onSubmit: () => void }) {
  const items = attempt.questionIds.map((id, i) => ({ i, id, q: questions.get(id)!, answered: isAnswered(attempt.responses[id]), flagged: attempt.flagged.includes(id) }));
  const unanswered = items.filter((x) => !x.answered);
  const flagged = items.filter((x) => x.flagged);
  return (
    <section aria-labelledby="review-h" className="space-y-5">
      <div className="flex items-center gap-4">
        <Quizzy mood="think" size={84} />
        <div>
          <h2 id="review-h" className="text-3xl font-bold">Review your answers</h2>
          <p className="text-ink-soft">Tap any question to check it again before you submit.</p>
        </div>
      </div>
      {unanswered.length > 0 && (
        <div className="rounded-blob border-2 border-sun-700 bg-sun-50 p-4">
          <p className="font-bold">Not answered yet ({unanswered.length}):</p>
          <div className="mt-2 flex flex-wrap gap-2">{unanswered.map((x) => <button key={x.id} className="btn btn-ghost btn-sm" onClick={() => onGo(x.i)}>Q{x.i + 1}</button>)}</div>
        </div>
      )}
      {flagged.length > 0 && (
        <div className="rounded-blob border-2 border-ink/20 bg-white p-4">
          <p className="font-bold">Flagged to double-check ({flagged.length}):</p>
          <div className="mt-2 flex flex-wrap gap-2">{flagged.map((x) => <button key={x.id} className="btn btn-sun btn-sm" onClick={() => onGo(x.i)}><Icon name="flag" size={16} />Q{x.i + 1}</button>)}</div>
        </div>
      )}
      <ol className="grid gap-2 sm:grid-cols-2">
        {items.map((x) => (
          <li key={x.id}>
            <button onClick={() => onGo(x.i)} className="flex w-full items-center gap-3 rounded-2xl border-2 border-ink/15 bg-white p-3 text-left hover:border-ink">
              <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-full font-display font-semibold ${x.answered ? "bg-grape-500 text-white" : "border-2 border-ink/30"}`}>{x.i + 1}</span>
              <span className="line-clamp-2 flex-1 text-sm font-bold">{x.q.prompt}</span>
              {x.flagged && <Icon name="flag" size={16} className="text-sun-700" />}
            </button>
          </li>
        ))}
      </ol>
      <div className="sticky bottom-4 flex justify-center">
        <button className="btn btn-primary shadow-soft" onClick={onSubmit}>Submit challenge <Icon name="check" /></button>
      </div>
    </section>
  );
}

export default function Page() {
  return <Suspense fallback={<Loading />}><Play /></Suspense>;
}
