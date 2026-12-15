"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ASSESSMENT_RULES, getLevel, getSubject, LEVELS, SUBJECTS } from "@/content/catalog";
import { getBlueprint } from "@/content/skills";
import { hasBank, loadBank } from "@/content/banks";
import type { QuestionType } from "@/content/types";
import { checkAvailability } from "@/lib/content-validation";
import { getProfile, listAttemptsFor } from "@/lib/db";
import { retakeDecision } from "@/lib/progression";
import { modeLabel, weakSkillsFrom } from "@/lib/quest";
import { skillName } from "@/lib/progression";
import { Quizzy } from "@/components/Brand";
import { Icon } from "@/components/Icon";
import { ErrorNote, Loading, SubjectIcon, SUBJECT_STYLES, useAsync } from "@/components/ui";

const TYPE_NAMES: Record<QuestionType, string> = {
  "multiple-choice": "Multiple choice", "multiple-select": "Choose all that apply", "true-false": "True or false",
  "fill-blank": "Fill in the blank", numeric: "Type a number", matching: "Matching", ordering: "Put in order",
};

function Briefing() {
  const params = useSearchParams();
  const router = useRouter();
  const subject = getSubject(params.get("subject") ?? "") ?? SUBJECTS[0];
  const grade = Number(params.get("grade") ?? 1);
  const level = getLevel(grade) ?? LEVELS[0];
  const st = SUBJECT_STYLES[subject.color];
  const [agree, setAgree] = useState(false);

  const { data, loading, error } = useAsync(async () => {
    const [bank, attempts, profile] = await Promise.all([loadBank(subject.id, grade), listAttemptsFor(subject.id, grade), getProfile()]);
    const availability = checkAvailability(getBlueprint(subject.id, grade), bank);
    const types = [...new Set((bank?.questions ?? []).map((q) => q.type))];
    return { availability, attempts, profile, types, retake: retakeDecision(attempts, subject.id, grade, Date.now()), weak: weakSkillsFrom(attempts) };
  }, [subject.id, grade]);

  if (loading) return <Loading />;
  if (error || !data) return <ErrorNote error={error} />;

  const { availability, attempts, profile, types, retake, weak } = data;
  const resumable = attempts.find((a) => a.status === "in-progress" && (a.mode === "challenge" || a.mode === "mastery"));
  const minutes = Math.round(level.timeLimitMinutes * profile.timeMultiplier);
  const passPct = Math.round((getBlueprint(subject.id, grade)?.passingThreshold ?? ASSESSMENT_RULES.passingThreshold) * 100);
  const go = (mode: string, extra = "") => router.push(`/quest/play/?new=${mode}&subject=${subject.id}&grade=${grade}${extra}`);

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Link href={`/quest/?subject=${subject.id}`} className="inline-flex min-h-11 items-center gap-1 font-bold text-ink-soft hover:text-ink"><Icon name="arrowLeft" size={18} /> All levels</Link>

      <header className="card overflow-hidden">
        <div className={`flex items-center gap-4 ${st.soft} p-5 sm:p-6`}>
          <SubjectIcon subject={subject} size={30} />
          <div className="flex-1">
            <p className="eyebrow">{subject.name}</p>
            <h1 className="text-4xl font-bold">Level {level.level}</h1>
            <p className="font-bold text-ink-soft">American {level.gradeLabel}</p>
          </div>
          <Quizzy mood={availability.available ? "wave" : "think"} size={96} className="hidden sm:block" />
        </div>
        <dl className="grid grid-cols-3 divide-x-2 divide-paper-line border-t-2 border-ink text-center">
          <div className="p-4"><dt className="text-sm font-bold text-ink-soft">Questions</dt><dd className="font-display text-3xl font-bold">{level.questionCount}</dd></div>
          <div className="p-4"><dt className="text-sm font-bold text-ink-soft">Time limit</dt><dd className="font-display text-3xl font-bold">{minutes}<span className="text-lg"> min</span></dd></div>
          <div className="p-4"><dt className="text-sm font-bold text-ink-soft">To complete</dt><dd className="font-display text-3xl font-bold">{passPct}%</dd></div>
        </dl>
      </header>

      {!availability.available ? (
        <section className="card-flat flex flex-col items-center gap-3 p-8 text-center">
          <Quizzy mood="think" size={110} />
          <h2 className="text-2xl font-bold">This level is still being built</h2>
          <p className="max-w-md text-ink-soft">{availability.reason} We only open a level when every one of its {level.questionCount} questions has been written and checked — no shortcuts!</p>
          <div className="mt-2 flex flex-wrap justify-center gap-2">
            {LEVELS.filter((l) => hasBank(subject.id, l.grade)).map((l) => (
              <Link key={l.level} className="btn btn-ghost btn-sm" href={`/quest/briefing/?subject=${subject.id}&grade=${l.grade}`}>Try Level {l.level}</Link>
            ))}
            <Link className="btn btn-sun btn-sm" href="/quest/">Choose another subject</Link>
          </div>
        </section>
      ) : (
        <>
          {resumable && (
            <div className="flex flex-wrap items-center gap-3 rounded-blob border-2 border-ink bg-sun-100 p-4">
              <Icon name="clock" />
              <p className="flex-1 font-bold">You have a {modeLabel(resumable.mode)} in progress ({Object.keys(resumable.responses).length} answered).</p>
              <Link href={`/quest/play/?id=${resumable.id}`} className="btn btn-primary btn-sm">Continue</Link>
            </div>
          )}

          <section className="card-flat p-5 sm:p-6" aria-labelledby="instr-h">
            <h2 id="instr-h" className="mb-3 text-2xl font-bold">Before you start</h2>
            <ul className="space-y-3 text-lg">
              <li className="flex gap-3"><Icon name="clock" className="mt-1 shrink-0 text-grape-600" /><span>You have <strong>up to {minutes} minutes</strong>. That&apos;s the most you can use — not a race! Most explorers finish sooner.{profile.timeMultiplier > 1 && " (Extended time is on.)"}</span></li>
              <li className="flex gap-3"><Icon name="pause" className="mt-1 shrink-0 text-grape-600" /><span>The challenge comes in sections of {level.sectionSize}. <strong>Take a break</strong> any time — the clock stops while you rest.</span></li>
              <li className="flex gap-3"><Icon name="flag" className="mt-1 shrink-0 text-grape-600" /><span>Skip, flag and come back to questions. You can review everything before you submit.</span></li>
              <li className="flex gap-3"><Icon name="shield" className="mt-1 shrink-0 text-grape-600" /><span>Answers save automatically on this device, even if the page refreshes.</span></li>
              <li className="flex gap-3"><Icon name="lightbulb" className="mt-1 shrink-0 text-grape-600" /><span>Answers and explanations appear <strong>after</strong> you submit. If time runs out, we submit what you&apos;ve answered.</span></li>
            </ul>
            <p className="mt-4 text-sm font-bold text-ink-soft">Question formats in this level: {types.map((t) => TYPE_NAMES[t]).join(" · ")}</p>
          </section>
          <section className="grid gap-4 sm:grid-cols-2" aria-label="Choose how to play">
            <div className="card flex flex-col gap-3 p-5">
              <span className="chip w-fit bg-mint-100 text-mint-700"><Icon name="eye" size={16} /> No timer · No pressure</span>
              <h2 className="text-2xl font-bold">Explore Mode</h2>
              <p className="flex-1 text-ink-soft">Try a few practice questions to see what this level feels like. You&apos;ll see hints and explanations right away. Doesn&apos;t count toward completion.</p>
              <button className="btn btn-mint" onClick={() => go("explore")}>Explore first</button>
            </div>
            <div className="card flex flex-col gap-3 bg-grape-50 p-5">
              <span className="chip w-fit bg-grape-100 text-grape-700"><Icon name="trophy" size={16} /> Counts toward your certificate</span>
              <h2 className="text-2xl font-bold">{retake.mode === "mastery" ? "Mastery Challenge" : "Level Challenge"}</h2>
              <p className="flex-1 text-ink-soft">{retake.mode === "mastery" ? "A fresh set of questions to show how much you've grown." : `The full ${level.questionCount}-question challenge.`} {retake.allowed ? `${retake.remainingToday} left today.` : ""}</p>
              {retake.allowed ? (
                <>
                  <label className="flex items-start gap-3 text-sm font-bold">
                    <input type="checkbox" className="mt-1 h-5 w-5 accent-grape-600" checked={agree} onChange={(e) => setAgree(e.target.checked)} />
                    I&apos;ve read &ldquo;Before you start&rdquo; and I&apos;m ready.
                  </label>
                  <button className="btn btn-primary" disabled={!agree} onClick={() => go("challenge")}>Start {retake.mode === "mastery" ? "Mastery" : "Level"} Challenge</button>
                </>
              ) : <p className="rounded-2xl bg-white p-3 text-sm font-bold">{retake.reason}</p>}
            </div>
          </section>

          {weak.length > 0 && (
            <section className="card-flat flex flex-wrap items-center gap-4 p-5">
              <div className="flex-1">
                <h2 className="text-xl font-bold">Practice Again</h2>
                <p className="text-ink-soft">Targeted practice for: {weak.map(skillName).join(", ")}.</p>
              </div>
              <button className="btn btn-sun" onClick={() => go("practice", `&skills=${encodeURIComponent(weak.join(","))}`)}>Practice my focus skills</button>
            </section>
          )}

        </>
      )}
      <p className="text-sm text-ink-mute">Avianaa levels follow American grade-level expectations for learning practice. They aren&apos;t official school placement tests.</p>
    </div>
  );
}

export default function Page() {
  return <Suspense fallback={<Loading />}><Briefing /></Suspense>;
}
