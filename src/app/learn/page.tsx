"use client";

import Link from "next/link";
import { getSubject } from "@/content/catalog";
import { registeredBanks } from "@/content/banks";
import { getSkill } from "@/content/skills";
import { masteryOverview } from "@/lib/analysis";
import { loadEvidence } from "@/lib/progress-data";
import { Quizzy } from "@/components/Brand";
import { Icon } from "@/components/Icon";
import { MasteryChip } from "@/components/MasteryChip";
import { ErrorNote, Loading, PageTitle, SubjectIcon, useAsync } from "@/components/ui";

export default function LearnPage() {
  const { data, loading, error } = useAsync(loadEvidence, []);
  if (loading) return <Loading />;
  if (error || !data) return <ErrorNote error={error} />;
  const groups = registeredBanks().map((b) => ({ ...b, skills: masteryOverview(b.subject, b.grade, data.evidence) }));
  const focus = groups.flatMap((g) => g.skills).filter((s) => s.status === "needs-practice" || s.status === "developing");

  return (
    <div className="space-y-8">
      <PageTitle eyebrow="Learn" title="Your Learning Lab">Short, hands-on lessons for every skill. After each challenge, the skills you&apos;re growing show up here first.</PageTitle>

      <section aria-labelledby="focus-h" className="card bg-sun-50 p-5 sm:p-6">
        <div className="flex items-center gap-4">
          <Quizzy mood={focus.length ? "think" : "happy"} size={80} />
          <div>
            <h2 id="focus-h" className="text-2xl font-bold">Recommended for you</h2>
            <p className="text-ink-soft">{focus.length ? "Start with the first one — each takes about 5–10 minutes." : "Take a Quizzy Quest challenge and we'll suggest skills to explore here."}</p>
          </div>
        </div>
        {focus.length > 0 && (
          <ol className="mt-4 grid gap-3 sm:grid-cols-2">
            {focus.slice(0, 6).map((m, i) => {
              const skill = getSkill(m.skill)!;
              return (
                <li key={m.skill}>
                  <Link href={`/learn/skill/?id=${m.skill}`} className="flex h-full items-start gap-3 rounded-2xl border-2 border-ink bg-white p-4 shadow-pop-sm hover:bg-paper">
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-grape-500 font-display font-bold text-white">{i + 1}</span>
                    <span className="flex-1">
                      <span className="block font-display text-lg font-semibold">{skill.name}</span>
                      <span className="block text-sm text-ink-soft">{getSubject(skill.subject)?.shortName} · Level {skill.grade}</span>
                      <span className="mt-1 block"><MasteryChip status={m.status} /></span>
                      <span className="mt-1 block text-xs text-ink-mute">{m.reason}</span>
                    </span>
                    <Icon name="arrowRight" />
                  </Link>
                </li>
              );
            })}
          </ol>
        )}
      </section>

      {groups.map((g) => {
        const subject = getSubject(g.subject)!;
        return (
          <section key={`${g.subject}-${g.grade}`} aria-labelledby={`g-${g.subject}-${g.grade}`}>
            <div className="mb-3 flex items-center gap-3">
              <SubjectIcon subject={subject} size={20} />
              <h2 id={`g-${g.subject}-${g.grade}`} className="text-2xl font-bold">{subject.shortName} · Level {g.grade}</h2>
            </div>
            <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {g.skills.map((m) => {
                const skill = getSkill(m.skill)!;
                return (
                  <li key={m.skill}>
                    <Link href={`/learn/skill/?id=${m.skill}`} className="card-flat flex h-full flex-col gap-2 p-4 hover:border-ink">
                      <span className="flex items-start justify-between gap-2"><span className="font-display text-lg font-semibold leading-tight">{skill.name}</span><MasteryChip status={m.status} /></span>
                      <span className="text-sm text-ink-soft">{skill.objective}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
