"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { getSubject } from "@/content/catalog";
import { getSkill } from "@/content/skills";
import { getLesson } from "@/content/lessons";
import { loadBank } from "@/content/banks";
import type { Question } from "@/content/types";
import { masteryFor } from "@/lib/analysis";
import { loadEvidence } from "@/lib/progress-data";
import { evaluate, correctAnswerText } from "@/lib/evaluate";
import { mulberry32, shuffle } from "@/lib/random";
import type { Response } from "@/lib/types";
import { FractionCircle, MediaView } from "@/components/MediaView";
import { LessonInteractiveView } from "@/components/Interactives";
import { QuestionView } from "@/components/QuestionView";
import { MasteryChip } from "@/components/MasteryChip";
import { Icon } from "@/components/Icon";
import { ReadButton, useReadAloud } from "@/components/academy";
import { ErrorNote, Loading, SubjectIcon, useAsync } from "@/components/ui";

function Step({ n, title, children, tone = "bg-white", speak }: { n: number; title: string; children: React.ReactNode; tone?: string; speak?: { text: string; read: ReturnType<typeof useReadAloud> } }) {
  return (
    <section className={`card-flat p-5 sm:p-6 ${tone}`} aria-labelledby={`step-${n}`}>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 id={`step-${n}`} className="flex items-center gap-3 text-2xl font-bold">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full border-2 border-ink bg-sun-500 font-display text-lg">{n}</span>{title}
        </h2>
        {speak && <ReadButton text={`${title}. ${speak.text}`} read={speak.read} />}
      </div>
      {children}
    </section>
  );
}

function QuickPractice({ questions, order }: { questions: Question[]; order: Record<string, string[] | undefined> }) {
  const [i, setI] = useState(0);
  const [resp, setResp] = useState<Record<string, Response>>({});
  const [checked, setChecked] = useState<Record<string, boolean>>({});
  if (!questions.length) return <p className="text-ink-soft">Practice questions for this skill are coming soon.</p>;
  const q = questions[i];
  const done = checked[q.id];
  const right = done && evaluate(q, resp[q.id]);
  return (
    <div className="space-y-4">
      <p className="text-sm font-bold text-ink-soft">Try {questions.length} quick ones — these don&apos;t count, they&apos;re just for warming up.</p>
      <QuestionView question={q} response={resp[q.id]} onChange={(r) => setResp((p) => ({ ...p, [q.id]: r }))} locked={done} reveal={done} number={i + 1} optionOrder={order[q.id]} itemOrder={q.items} />
      {done && <p className={`rounded-2xl p-3 font-bold ${right ? "bg-mint-100" : "bg-sun-100"}`} role="status">{right ? "Yes! " : `The answer is ${correctAnswerText(q)}. `}{q.explanation}</p>}
      <div className="flex gap-2">
        {!done ? (
          <button className="btn btn-primary btn-sm" onClick={() => setChecked((c) => ({ ...c, [q.id]: true }))} disabled={!resp[q.id]}>Check</button>
        ) : i < questions.length - 1 ? (
          <button className="btn btn-primary btn-sm" onClick={() => setI(i + 1)}>Next <Icon name="arrowRight" size={18} /></button>
        ) : (
          <p className="font-display text-lg font-semibold text-mint-700">Warm-up done! Ready for the mini quiz?</p>
        )}
      </div>
    </div>
  );
}

function Lesson() {
  const id = useSearchParams().get("id") ?? "";
  const skill = getSkill(id);
  const lesson = getLesson(id);
  const read = useReadAloud();
  const { data, loading, error } = useAsync(async () => {
    if (!skill) return null;
    const [bank, ev] = await Promise.all([loadBank(skill.subject, skill.grade), loadEvidence()]);
    const pool = (bank?.questions ?? []).filter((q) => q.skill === id && q.status === "approved");
    // Warm-up: the easiest questions, varied each visit.
    const rng = mulberry32(Date.now() & 0xffffffff);
    const warm = [...shuffle(rng, pool.filter((q) => q.difficulty === 1)).slice(0, 2), ...shuffle(rng, pool.filter((q) => q.difficulty === 2)).slice(0, 1)];
    // Shuffle option order so the right answer isn't always first.
    const order = Object.fromEntries(warm.map((q) => [q.id, q.options ? shuffle(rng, q.options.map((o) => o.id)) : undefined]));
    return { warm, order, mastery: masteryFor(id, ev.evidence) };
  }, [id]);

  if (!skill || !lesson) return <ErrorNote error={new Error("We couldn't find that lesson.")} />;
  if (loading) return <Loading />;
  if (error || !data) return <ErrorNote error={error} />;
  const subject = getSubject(skill.subject)!;
  const base = `/quest/play/?subject=${skill.subject}&grade=${skill.grade}&skills=${skill.id}`;
  const v = lesson.illustratedExample.visual;

  return (
    <article className="mx-auto max-w-3xl space-y-5">
      <Link href="/learn/" className="inline-flex min-h-11 items-center gap-1 font-bold text-ink-soft hover:text-ink"><Icon name="arrowLeft" size={18} /> Learning Lab</Link>
      <header className="card flex flex-col gap-4 bg-grape-50 p-5 sm:flex-row sm:items-center sm:p-6">
        <SubjectIcon subject={subject} size={30} />
        <div className="flex-1">
          <p className="eyebrow">{subject.shortName} · Level {skill.grade} · {skill.topic}</p>
          <h1 className="text-3xl font-bold sm:text-4xl">{lesson.title}</h1>
          <p className="mt-1 text-ink-soft">{skill.objective}</p>
        </div>
        <div className="flex flex-col items-start gap-1 sm:items-end">
          <MasteryChip status={data.mastery.status} />
          <p className="max-w-56 text-xs text-ink-mute sm:text-right">{data.mastery.reason}</p>
        </div>
      </header>

      <Step n={1} title="What it means" speak={{ text: lesson.whatItMeans, read }}><p className="text-lg">{lesson.whatItMeans}</p></Step>
      <Step n={2} title="Why it matters" speak={{ text: lesson.whyItMatters, read }}><p className="text-lg">{lesson.whyItMatters}</p></Step>
      <Step n={3} title="The simple idea" speak={{ text: lesson.explanation.join(" "), read }}>
        <ul className="space-y-2 text-lg">{lesson.explanation.map((e) => <li key={e} className="flex gap-2"><Icon name="sparkle" className="mt-1 shrink-0 text-grape-500" size={20} />{e}</li>)}</ul>
      </Step>
      <Step n={4} title="See an example" tone="bg-sky-50" speak={{ text: [lesson.illustratedExample.caption, ...lesson.illustratedExample.steps].join(" "), read }}>
        <p className="mb-3 font-display text-xl font-semibold">{lesson.illustratedExample.caption}</p>
        <div className="grid items-center gap-4 sm:grid-cols-2">
          <div>{v.kind === "media" ? <MediaView media={v.media} /> : v.kind === "pizza" ? <FractionCircle parts={v.parts} shaded={v.shaded} pizza /> : null}</div>
          <ol className="space-y-2">{lesson.illustratedExample.steps.map((s, i) => <li key={s} className="flex gap-2 text-lg"><span className="font-display font-bold text-sky-700">{i + 1}.</span>{s}</li>)}</ol>
        </div>
      </Step>
      <Step n={5} title="In everyday life" speak={{ text: lesson.everydayExample, read }}><p className="text-lg">{lesson.everydayExample}</p></Step>
      <Step n={6} title="Try it yourself" tone="bg-mint-50"><LessonInteractiveView spec={lesson.interactive} /></Step>
      <Step n={7} title="Quick practice"><QuickPractice questions={data.warm} order={data.order} /></Step>
      <Step n={8} title="Mini quiz">
        <p className="mb-3 text-lg">A short practice set with hints and explanations. It helps track your progress.</p>
        <Link href={`${base}&new=practice`} className="btn btn-sun">Start mini quiz</Link>
      </Step>
      <Step n={9} title="Mastery check" tone="bg-grape-50">
        <p className="mb-3 text-lg">Five questions to show what you know. Mastery needs strong results across more than one session — so one lucky guess never counts!</p>
        <Link href={`${base}&new=skill-check`} className="btn btn-primary">Take the mastery check</Link>
      </Step>
      <section className="rounded-blob border-2 border-dashed border-ink/25 p-5">
        <h2 className="mb-2 text-xl font-bold">Quizzy&apos;s tips</h2>
        <ul className="list-inside list-disc space-y-1 text-lg">{lesson.tips.map((t) => <li key={t}>{t}</li>)}</ul>
      </section>
      <p className="text-xs text-ink-mute">Standards: {skill.standards.join(", ")}</p>
    </article>
  );
}

export default function Page() {
  return <Suspense fallback={<Loading />}><Lesson /></Suspense>;
}
