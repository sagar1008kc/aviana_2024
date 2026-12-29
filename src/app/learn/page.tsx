"use client";

import Link from "next/link";
import { useState } from "react";
import { getSubject } from "@/content/catalog";
import { registeredBanks } from "@/content/banks";
import { getSkill } from "@/content/skills";
import { masteryOverview } from "@/lib/analysis";
import { loadEvidence } from "@/lib/progress-data";
import { getProfile } from "@/lib/db";
import { Quizzy } from "@/components/Brand";
import { Icon } from "@/components/Icon";
import { MasteryChip } from "@/components/MasteryChip";
import { ErrorNote, Loading, PageTitle, SubjectIcon, useAsync } from "@/components/ui";

export default function LearnPage() {
  const { data, loading, error } = useAsync(async () => {
    const [ev, profile] = await Promise.all([loadEvidence(), getProfile()]);
    return { ...ev, homeGrade: profile.homeGrade };
  }, []);
  if (loading) return <Loading />;
  if (error || !data) return <ErrorNote error={error} />;
  const groups = registeredBanks().map((b) => ({ ...b, skills: masteryOverview(b.subject, b.grade, data.evidence) }));
  return <Lab groups={groups} homeGrade={data.homeGrade} />;
}

type Group = { subject: string; grade: number; skills: ReturnType<typeof masteryOverview> };

/** Read ?subject=…&level=… so a shared or reloaded link opens the same shelf. */
function startShelf(groups: Group[], homeGrade: number) {
  const q = typeof window === "undefined" ? new URLSearchParams() : new URLSearchParams(window.location.search);
  const subjects = [...new Set(groups.map((g) => g.subject))];
  const subject = subjects.includes(q.get("subject") ?? "") ? q.get("subject")! : subjects.includes("math") ? "math" : subjects[0];
  const levels = groups.filter((g) => g.subject === subject).map((g) => g.grade);
  const wanted = Number(q.get("level")) || homeGrade;
  const level = levels.includes(wanted) ? wanted : [...levels].sort((a, b) => Math.abs(a - wanted) - Math.abs(b - wanted))[0];
  return { subject, level };
}

function Lab({ groups, homeGrade }: { groups: Group[]; homeGrade: number }) {
  const [shelf, setShelf] = useState(() => startShelf(groups, homeGrade));
  const subjects = [...new Set(groups.map((g) => g.subject))];
  const levels = groups.filter((g) => g.subject === shelf.subject).map((g) => g.grade).sort((a, b) => a - b);
  const g = groups.find((x) => x.subject === shelf.subject && x.grade === shelf.level) ?? groups[0];
  const choose = (subject: string, level?: number) => {
    const ls = groups.filter((x) => x.subject === subject).map((x) => x.grade);
    const next = { subject, level: level ?? (ls.includes(shelf.level) ? shelf.level : [...ls].sort((a, b) => Math.abs(a - shelf.level) - Math.abs(b - shelf.level))[0]) };
    setShelf(next);
    window.history.replaceState(null, "", `/learn/?subject=${next.subject}&level=${next.level}`);
  };
  const started = (x: Group) => x.skills.filter((m) => m.status !== "not-started").length;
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

      <section aria-labelledby="shelf-h" className="space-y-4">
        <h2 id="shelf-h" className="text-2xl font-bold">All lessons</h2>
        <div role="group" aria-label="Subject" className="flex flex-wrap gap-2">
          {subjects.map((id) => {
            const subject = getSubject(id)!;
            const on = id === shelf.subject;
            return (
              <button key={id} type="button" aria-pressed={on} onClick={() => choose(id)}
                className={`inline-flex min-h-12 items-center gap-2 rounded-2xl border-2 px-4 font-display text-lg font-semibold transition ${on ? "border-ink bg-grape-100 shadow-pop-sm" : "border-ink/15 bg-white hover:border-ink"}`}>
                <SubjectIcon subject={subject} size={18} /> {subject.shortName}
              </button>
            );
          })}
        </div>
        <div role="group" aria-label="Level" className="flex flex-wrap gap-2">
          {levels.map((l) => {
            const on = l === shelf.level;
            const x = groups.find((y) => y.subject === shelf.subject && y.grade === l)!;
            const n = started(x);
            return (
              <button key={l} type="button" aria-pressed={on} onClick={() => choose(shelf.subject, l)}
                className={`inline-flex min-h-11 items-center gap-1.5 rounded-full border-2 px-4 text-base font-extrabold transition ${on ? "border-ink bg-sun-500 text-ink shadow-pop-sm" : "border-ink/15 bg-white text-ink-soft hover:border-ink"}`}>
                Level {l}{n > 0 && <span className="rounded-full bg-white/80 px-1.5 text-xs">{n}/{x.skills.length}</span>}
              </button>
            );
          })}
        </div>
        <p className="font-semibold text-ink-soft" aria-live="polite">{getSubject(g.subject)?.shortName} Level {g.grade}: {g.skills.length} lessons{homeGrade === g.grade ? " · your level" : ""}</p>
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {g.skills.map((m) => {
            const skill = getSkill(m.skill)!;
            return (
              <li key={m.skill}>
                <Link href={`/learn/skill/?id=${m.skill}`} className="card-flat flex h-full flex-col gap-2 p-4 hover:border-ink">
                  <span className="flex items-start justify-between gap-2"><span className="font-display text-lg font-semibold leading-tight">{skill.name}</span>{m.status !== "not-started" && <MasteryChip status={m.status} />}</span>
                  <span className="text-sm text-ink-soft">{skill.objective}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
