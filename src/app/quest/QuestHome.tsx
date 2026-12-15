"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { LEVELS, SUBJECTS, getSubject } from "@/content/catalog";
import { hasBank } from "@/content/banks";
import { Quizzy } from "@/components/Brand";
import { Icon } from "@/components/Icon";
import { SUBJECT_STYLES, SubjectIcon, useAsync } from "@/components/ui";
import { listAttempts } from "@/lib/db";
import { completionStatus } from "@/lib/progression";
import { modeLabel } from "@/lib/quest";
import type { Attempt } from "@/lib/types";

export function QuestHome() {
  const params = useSearchParams();
  const router = useRouter();
  const subjectId = params.get("subject") ?? "math";
  const subject = getSubject(subjectId) ?? SUBJECTS[0];
  const { data: attempts = [] } = useAsync<Attempt[]>(() => listAttempts().catch(() => []), []);
  const resumable = attempts.filter((a) => a.status === "in-progress").slice(0, 2);
  const st = SUBJECT_STYLES[subject.color];

  return (
    <div className="space-y-10">
      {/* Hero */}
      <section className="card relative overflow-hidden bg-grape-600 px-5 py-6 text-white sm:px-10 sm:py-10">
        <div aria-hidden="true" className="pointer-events-none absolute -right-10 -top-10 h-56 w-56 rounded-full bg-grape-700" />
        <div aria-hidden="true" className="pointer-events-none absolute -bottom-20 -left-12 h-40 w-40 rounded-full bg-sun-500/25" />
        <div className="relative flex items-center gap-4 sm:gap-6">
          <div className="min-w-0 flex-1">
            <p className="font-display text-base font-semibold tracking-wide text-sun-200 sm:text-lg">QUIZZY QUEST</p>
            <h1 className="mt-1 text-balance text-3xl font-bold leading-tight sm:text-5xl">Discover Your Level. Challenge Your Brain. Level Up!</h1>
            <p className="mt-3 max-w-xl text-white sm:text-lg">Think you know your grade? Let&apos;s find out! Take the challenge, learn something new and unlock your next level.</p>
          </div>
          <Quizzy mood="cheer" size={92} className="shrink-0 animate-float sm:hidden" />
          <Quizzy mood="cheer" size={170} className="hidden shrink-0 animate-float sm:block" title="Quizzy cheering you on" />
        </div>
      </section>

      {resumable.length > 0 && (
        <section aria-labelledby="resume-h">
          <h2 id="resume-h" className="mb-3 text-2xl font-bold">Pick up where you left off</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {resumable.map((a) => (
              <Link key={a.id} href={`/quest/play/?id=${a.id}`} className="card flex items-center gap-4 p-4 hover:bg-paper">
                <SubjectIcon subject={getSubject(a.subject)!} size={24} />
                <span className="flex-1">
                  <span className="block font-display text-lg font-semibold">{modeLabel(a.mode)} · Level {a.level}</span>
                  <span className="text-ink-soft">{getSubject(a.subject)?.shortName} · {Object.keys(a.responses).length} of {a.questionIds.length} answered</span>
                </span>
                <Icon name="arrowRight" />
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Step 1 */}
      <section aria-labelledby="subj-h">
        <div className="mb-4 flex items-baseline gap-3">
          <span className="grid h-9 w-9 place-items-center rounded-full border-2 border-ink bg-sun-500 font-display font-bold">1</span>
          <h2 id="subj-h" className="text-2xl font-bold">Choose a subject</h2>
        </div>
        {(["core", "additional"] as const).map((cat) => (
          <div key={cat} className="mb-5">
            <p className="eyebrow mb-2">{cat === "core" ? "Core subjects" : "More adventures"}</p>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5" role="radiogroup" aria-label={cat === "core" ? "Core subjects" : "Additional subjects"}>
              {SUBJECTS.filter((s) => s.category === cat).map((s) => {
                const selected = s.id === subject.id;
                const ready = LEVELS.some((l) => hasBank(s.id, l.grade));
                return (
                  <button key={s.id} type="button" role="radio" aria-checked={selected}
                    onClick={() => { router.replace(`/quest/?subject=${s.id}`, { scroll: false }); setTimeout(() => document.getElementById("lvl-h")?.scrollIntoView({ behavior: "smooth", block: "start" }), 50); }}
                    className={`flex min-h-28 flex-col items-start gap-2 rounded-blob border-2 p-4 text-left transition ${selected ? `border-ink bg-white shadow-pop ring-4 ${SUBJECT_STYLES[s.color].ring}` : "border-paper-line bg-white/70 hover:border-ink"}`}>
                    <SubjectIcon subject={s} size={22} />
                    <span className="font-display text-lg font-semibold leading-tight">{s.shortName}</span>
                    <span className={`text-xs font-bold ${ready ? "text-mint-700" : "text-ink-mute"}`}>{ready ? "● Levels ready" : "Coming soon"}</span>
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </section>

      {/* Step 2 */}
      <section aria-labelledby="lvl-h">
        <div className="mb-1 flex items-baseline gap-3">
          <span className="grid h-9 w-9 place-items-center rounded-full border-2 border-ink bg-sun-500 font-display font-bold">2</span>
          <h2 id="lvl-h" className="scroll-mt-24 text-2xl font-bold">Pick your level · <span className={st.text}>{subject.name}</span></h2>
        </div>
        <p className="mb-4 ml-12 text-ink-soft">{subject.tagline}. You can explore any level — there&apos;s no wrong place to start!</p>
        <ol className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {LEVELS.map((l) => {
            const ready = hasBank(subject.id, l.grade);
            const status = completionStatus(attempts, subject.id, l.grade);
            return (
              <li key={l.level}>
                <Link href={`/quest/briefing/?subject=${subject.id}&grade=${l.grade}`}
                  className={`group relative flex h-full min-h-36 flex-col justify-between rounded-blob border-2 p-4 transition ${ready ? "border-ink bg-white shadow-pop hover:-translate-y-0.5" : "border-dashed border-ink/25 bg-white/50"}`}>
                  <span className="flex items-start justify-between">
                    <span className={`grid h-12 w-12 place-items-center rounded-2xl border-2 border-ink font-display text-2xl font-bold ${ready ? `${st.bg} text-white` : "bg-paper-deep text-ink-mute"}`}>{l.level}</span>
                    {status === "completed" && <span className="chip whitespace-nowrap border-mint-600 bg-mint-100 px-2 text-xs text-mint-700"><Icon name="trophy" size={14} /> Done</span>}
                    {status === "in-progress" && <span className="chip whitespace-nowrap bg-sun-100 px-2 text-xs text-sun-700">Started</span>}
                    {!ready && <Icon name="lock" size={20} className="text-ink-mute" />}
                  </span>
                  <span>
                    <span className="block font-display text-xl font-semibold">Level {l.level}</span>
                    <span className="block text-sm font-bold text-ink-soft">{l.gradeLabel}</span>
                    <span className="block text-xs font-bold text-ink-mute">{l.questionCount} questions</span>
                    <span className="block text-xs font-bold text-ink-mute">Up to {l.timeLimitMinutes} min</span>
                    <span className={`mt-1 block text-xs font-extrabold ${ready ? "text-grape-600" : "text-ink-mute"}`}>{ready ? "Ready to play →" : "Being built"}</span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ol>
      </section>
    </div>
  );
}
