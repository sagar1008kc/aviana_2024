"use client";

import { Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { getSubject } from "@/content/catalog";
import { getSkill } from "@/content/skills";
import { loadBank, questionMap } from "@/content/banks";
import { getAttempt, listCertificates } from "@/lib/db";
import { correctAnswerText, responseText } from "@/lib/evaluate";
import { encouragement } from "@/lib/scoring";
import { recommendationsFor } from "@/lib/analysis";
import { modeLabel } from "@/lib/quest";
import { formatDuration } from "@/lib/timer";
import { isFormal } from "@/lib/types";
import { Quizzy } from "@/components/Brand";
import { Icon } from "@/components/Icon";
import { ErrorNote, Loading, ProgressBar, Ring, SubjectIcon, useAsync } from "@/components/ui";

const LABEL_STYLE = {
  strong: { text: "Strong", cls: "bg-mint-100 text-mint-700 border-mint-600", bar: "bg-mint-500" },
  developing: { text: "Developing", cls: "bg-sun-100 text-sun-700 border-sun-700", bar: "bg-sun-500" },
  "needs-practice": { text: "Needs practice", cls: "bg-coral-100 text-coral-700 border-coral-600", bar: "bg-coral-500" },
  "not-enough-evidence": { text: "Just a peek", cls: "bg-slate-100 text-slate-700 border-slate-500", bar: "bg-slate-500" },
} as const;

function Results() {
  const id = useSearchParams().get("id") ?? "";
  const { data, loading, error } = useAsync(async () => {
    const attempt = await getAttempt(id);
    if (!attempt) throw new Error("We couldn't find those results on this device.");
    const bank = await loadBank(attempt.subject, attempt.grade);
    const certs = await listCertificates();
    return { attempt, questions: bank ? questionMap(bank) : new Map(), certificate: certs.find((c) => c.attemptId === attempt.id) ?? certs.find((c) => c.subject === attempt.subject && c.grade === attempt.grade) };
  }, [id]);

  if (loading) return <Loading />;
  if (error || !data) return <ErrorNote error={error} />;
  const { attempt, questions, certificate } = data;
  const r = attempt.result;
  if (!r) return <div className="text-center"><p className="mb-4 text-lg">This challenge isn&apos;t finished yet.</p><Link className="btn btn-primary" href={`/quest/play/?id=${attempt.id}`}>Continue</Link></div>;

  const subject = getSubject(attempt.subject)!;
  const { plan, next } = recommendationsFor(attempt, r);
  const formal = isFormal(attempt.mode);

  return (
    <div className="mx-auto max-w-4xl space-y-8">
      <section className="card overflow-hidden">
        <div className={`relative flex flex-col items-center gap-6 p-6 sm:flex-row sm:p-8 ${r.levelCompleted ? "bg-mint-100" : "bg-grape-50"}`}>
          <Quizzy mood={r.levelCompleted ? "cheer" : "happy"} size={130} className="animate-float" />
          <div className="flex-1 text-center sm:text-left">
            <p className="eyebrow flex items-center justify-center gap-2 sm:justify-start"><SubjectIcon subject={subject} size={16} /> {modeLabel(attempt.mode)} · {subject.shortName} Level {attempt.level}</p>
            <h1 className="mt-2 text-balance text-3xl font-bold sm:text-4xl">{r.levelCompleted ? "Level complete!" : "Challenge finished!"}</h1>
            <p className="mt-2 text-lg">{encouragement(r)}</p>
            {r.endedBy === "time" && <p className="mt-2 text-sm font-bold text-ink-soft">Time ran out, so we submitted the answers you gave.</p>}
          </div>
          <Ring value={r.percentage / 100} size={140} color={r.levelCompleted ? "#0B8A6C" : "#6534D9"} label={`Score ${r.percentage} percent`}>
            <span className="font-display text-4xl font-bold">{Math.round(r.percentage)}%</span>
            <span className="-mt-1 text-sm font-bold text-ink-soft">{r.correct}/{r.total}</span>
          </Ring>
        </div>
        <dl className="grid grid-cols-2 divide-paper-line border-t-2 border-ink text-center sm:grid-cols-4 sm:divide-x-2">
          {[
            ["Correct", r.correct, "text-mint-700"],
            ["Incorrect", r.incorrect, "text-coral-700"],
            ["Unanswered", r.unanswered, "text-ink-soft"],
            ["Time taken", formatDuration(r.timeTakenMs), "text-ink"],
          ].map(([k, v, c]) => (
            <div key={String(k)} className="p-4"><dt className="text-sm font-bold text-ink-soft">{k}</dt><dd className={`font-display text-2xl font-bold ${c}`}>{v}</dd></div>
          ))}
        </dl>
      </section>

      {/* Completion status */}
      <section className="card-flat p-5 sm:p-6" aria-labelledby="status-h">
        <h2 id="status-h" className="mb-2 text-2xl font-bold">Level completion</h2>
        {r.levelCompleted ? (
          <div className="flex flex-wrap items-center gap-4">
            <span className="grid h-14 w-14 place-items-center rounded-full border-2 border-ink bg-sun-500"><Icon name="trophy" size={28} /></span>
            <p className="flex-1 text-lg">You scored {Math.round(r.percentage)}% (needed {Math.round(r.threshold * 100)}%) and showed understanding in every skill. You earned a certificate!</p>
            {certificate && <Link className="btn btn-sun" href={`/certificates/view/?id=${certificate.id}`}>View certificate</Link>}
          </div>
        ) : (
          <div>
            <p className="text-lg">{formal ? "Not complete yet — here's what will get you there:" : "This was a practice session, so it doesn't count toward completion."}</p>
            {formal && <ul className="mt-2 list-inside list-disc space-y-1 text-ink-soft">{r.completionReasons.map((x) => <li key={x}>{x}</li>)}</ul>}
          </div>
        )}
      </section>

      {/* Skills */}
      <section aria-labelledby="skills-h">
        <h2 id="skills-h" className="mb-3 text-2xl font-bold">Your skills</h2>
        {r.perSkill.length === 0 && <p className="card-flat p-4 text-ink-soft">Answer a few questions and your skills will show up here.</p>}
        <ul className="grid gap-3 sm:grid-cols-2">
          {[...r.perSkill].sort((a, b) => b.accuracy - a.accuracy).map((s) => {
            const st = LABEL_STYLE[s.label];
            return (
              <li key={s.skill} className="card-flat p-4">
                <div className="mb-2 flex items-start justify-between gap-2">
                  <div>
                    <p className="font-display text-lg font-semibold">{getSkill(s.skill)?.name ?? s.skill}</p>
                    <p className="text-xs font-bold text-ink-mute">{getSkill(s.skill)?.topic}</p>
                  </div>
                  <span className={`chip border-2 ${st.cls}`}>{st.text}</span>
                </div>
                <ProgressBar value={s.correct} max={s.total} label={`${getSkill(s.skill)?.name}: ${s.correct} of ${s.total}`} color={st.bar} />
                <p className="mt-1 text-sm text-ink-soft">{s.reason}</p>
              </li>
            );
          })}
        </ul>
        {r.perTopic.length > 1 && (
          <div className="mt-4 flex flex-wrap gap-2">
            {r.perTopic.map((t) => <span key={t.topic} className="chip">{t.topic}: {t.correct}/{t.total}</span>)}
          </div>
        )}
      </section>

      {/* Plan */}
      <section aria-labelledby="plan-h" className="card bg-sun-50 p-5 sm:p-6">
        <h2 id="plan-h" className="text-2xl font-bold">Your learning path</h2>
        {r.perSkill.length === 0 || r.correct + r.incorrect === 0 ? (
          <p className="mt-2 text-lg">Answer some questions next time and Quizzy will build a learning path just for you.</p>
        ) : plan.length === 0 ? (
          <p className="mt-2 text-lg">Every skill looks strong. Brilliant! Keep your brain buzzing in the Brain Gym, or try another subject.</p>
        ) : (
          <ol className="mt-4 space-y-4">
            {plan.map((p) => (
              <li key={p.skill} className="rounded-2xl border-2 border-ink/15 bg-white p-4">
                <p className="mb-3 font-display text-lg font-semibold"><span className="mr-2 inline-grid h-8 w-8 place-items-center rounded-full bg-grape-500 text-white">{p.priority}</span>{p.skillName}</p>
                <div className="flex flex-wrap gap-2">
                  {p.steps.map((s, i) => (
                    <Link key={s.kind} href={s.href} className={`btn btn-sm ${i === 0 ? "btn-primary" : "btn-ghost"}`}>
                      <Icon name={s.kind === "lesson" ? "learn" : s.kind === "practice" ? "refresh" : "target"} size={18} /> {s.label}
                    </Link>
                  ))}
                </div>
              </li>
            ))}
          </ol>
        )}
        <div className="mt-5 flex flex-col items-start gap-3 rounded-2xl border-2 border-dashed border-ink/30 p-4 sm:flex-row sm:items-center">
          <p className="flex-1"><strong>Next: {next.label}.</strong> {next.reason}</p>
          <Link className="btn btn-sun btn-sm" href={next.href}>{next.label} <Icon name="arrowRight" size={18} /></Link>
        </div>
      </section>

      {/* Review */}
      <section aria-labelledby="review-h">
        <h2 id="review-h" className="mb-3 text-2xl font-bold">Answers &amp; explanations</h2>
        <ol className="space-y-2">
          {attempt.questionIds.map((qid, i) => {
            const q = questions.get(qid);
            if (!q) return null;
            const outcome = r.outcomes[qid];
            return (
              <li key={qid}>
                <details className="group rounded-2xl border-2 border-ink/15 bg-white open:border-ink">
                  <summary className="flex cursor-pointer list-none items-center gap-3 p-3">
                    <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-full border-2 border-ink ${outcome === "correct" ? "bg-mint-500" : outcome === "incorrect" ? "bg-coral-100" : "bg-white"}`} aria-label={outcome}>
                      {outcome === "correct" ? <Icon name="check" size={18} /> : outcome === "incorrect" ? <Icon name="x" size={18} /> : <span className="font-bold">–</span>}
                    </span>
                    <span className="flex-1 text-sm font-bold sm:text-base"><span className="text-ink-mute">Q{i + 1}.</span> {q.prompt}</span>
                    <Icon name="chevronDown" className="transition group-open:rotate-180" />
                  </summary>
                  <div className="space-y-1 border-t-2 border-paper-line p-4">
                    {q.passage && <p className="text-sm text-ink-soft">{q.passage}</p>}
                    <p><strong>Your answer:</strong> {responseText(q, attempt.responses[qid])}</p>
                    <p><strong>Correct answer:</strong> {correctAnswerText(q)}</p>
                    <p className="rounded-xl bg-paper p-3">{q.explanation}</p>
                  </div>
                </details>
              </li>
            );
          })}
        </ol>
      </section>

      <div className="flex flex-wrap justify-center gap-3">
        <Link href="/learn/" className="btn btn-primary">Go to my Learning Lab</Link>
        <Link href={`/quest/?subject=${attempt.subject}`} className="btn btn-ghost">Back to Quizzy Quest</Link>
      </div>
    </div>
  );
}

export default function Page() {
  return <Suspense fallback={<Loading />}><Results /></Suspense>;
}
