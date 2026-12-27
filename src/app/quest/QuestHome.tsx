"use client";

import { CertificateShowcase } from "@/components/CertificateShowcase";
import { DailyChallengeCard } from "@/components/DailyChallenge";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { LEVELS, SUBJECTS, getSubject } from "@/content/catalog";
import { hasBank } from "@/content/banks";
import { Quizzy } from "@/components/Brand";
import { Icon } from "@/components/Icon";
import { SubjectIcon, useAsync } from "@/components/ui";
import { LevelPicker } from "@/components/LevelPicker";
import { listAttempts } from "@/lib/db";
import { completionStatus } from "@/lib/progression";
import { modeLabel } from "@/lib/quest";
import type { Attempt } from "@/lib/types";

export function QuestHome() {
  const params = useSearchParams();
  // A link like /quest/?subject=math opens that subject's level picker straight away.
  const [pickedId, setPickedId] = useState<string | null>(() => params.get("subject"));
  const picked = pickedId ? getSubject(pickedId) : undefined;
  const openPicker = (id: string) => { setPickedId(id); window.history.replaceState(null, "", `/quest/?subject=${id}`); };
  const closePicker = () => { setPickedId(null); window.history.replaceState(null, "", "/quest/"); };
  const { data: attempts = [] } = useAsync<Attempt[]>(() => listAttempts().catch(() => []), []);
  const resumable = attempts.filter((a) => a.status === "in-progress").slice(0, 2);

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
            <p className="mt-3 max-w-xl text-white sm:text-lg">Which level are you? Let&apos;s find out! Take the challenge, learn something new and unlock your next level.</p>
          </div>
          <Quizzy mood="cheer" size={92} className="shrink-0 animate-float sm:hidden" />
          <Quizzy mood="cheer" size={170} className="hidden shrink-0 animate-float sm:block" title="Quizzy cheering you on" />
        </div>
      </section>

      <DailyChallengeCard className="sm:max-w-md" />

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

      <section aria-labelledby="subj-h">
        <h2 id="subj-h" className="mb-1 text-2xl font-bold">Choose a subject</h2>
        <p className="mb-4 text-ink-soft">Tap a subject to pick your level.</p>
        {(() => {
          const ready = SUBJECTS.filter((s) => LEVELS.some((l) => hasBank(s.id, l.grade)));
          const soon = SUBJECTS.filter((s) => !ready.includes(s));
          const bright: Record<string, string> = { grape: "bg-grape-100", coral: "bg-coral-100", mint: "bg-mint-100", sky: "bg-sky-100" };
          return (
            <>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                {ready.map((s) => {
                  const levels = LEVELS.filter((l) => hasBank(s.id, l.grade)).map((l) => l.grade);
                  const done = LEVELS.filter((l) => completionStatus(attempts, s.id, l.grade) === "completed").length;
                  return (
                    <button key={s.id} type="button" aria-haspopup="dialog" onClick={() => openPicker(s.id)}
                      className={`flex min-h-32 flex-col items-start gap-2 rounded-blob border-2 border-ink p-5 text-left shadow-pop transition hover:-translate-y-0.5 ${bright[s.color] ?? "bg-white"}`}>
                      <SubjectIcon subject={s} size={26} />
                      <span className="font-display text-2xl font-semibold leading-tight">{s.shortName}</span>
                      <span className="text-sm font-bold text-ink-soft">{levels.length === 1 ? "Level" : "Levels"} {levels.join(", ")}</span>
                      <span className="text-xs font-bold text-mint-700">{done ? `● ${done} level${done === 1 ? "" : "s"} done` : "● Ready to play"}</span>
                    </button>
                  );
                })}
              </div>
              <p className="eyebrow mb-2 mt-6">Coming soon</p>
              <ul className="flex flex-wrap gap-2">
                {soon.map((s) => (
                  <li key={s.id}>
                    <button type="button" aria-haspopup="dialog" onClick={() => openPicker(s.id)} className="inline-flex min-h-11 items-center gap-2 rounded-full border-2 border-paper-line bg-white/80 px-3 text-sm font-bold text-ink-soft hover:border-ink">
                      <SubjectIcon subject={s} size={16} /> {s.shortName}
                    </button>
                  </li>
                ))}
              </ul>
            </>
          );
        })()}
      </section>

      <CertificateShowcase kinds={["quest"]} />

      {picked && <LevelPicker subject={picked} attempts={attempts} open onClose={closePicker} />}
    </div>
  );
}
