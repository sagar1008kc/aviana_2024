"use client";

import Link from "next/link";
import { ASSESSMENT_RULES, LEVELS, getSubject } from "@/content/catalog";
import { registeredBanks } from "@/content/banks";
import { GYM_ACTIVITIES } from "@/content/brain-gym";
import { getSkill } from "@/content/skills";
import { masteryOverview } from "@/lib/analysis";
import { loadEvidence } from "@/lib/progress-data";
import { listBrainGymResults, listCertificates, listDiaryEntries, listPowerProgress } from "@/lib/db";
import { POWERS } from "@/content/powers";
import { points, rankFor, tierOf } from "@/lib/powers";
import { BadgeRosette } from "@/components/academy";
import { bestFormal, completionStatus } from "@/lib/progression";
import { modeLabel } from "@/lib/quest";
import { formatDuration } from "@/lib/timer";
import { downloadJson } from "@/lib/backup";
import { Icon } from "@/components/Icon";
import { MasteryChip } from "@/components/MasteryChip";
import { EmptyState, ErrorNote, Loading, PageTitle, SubjectIcon, useAsync } from "@/components/ui";

export default function ProgressPage() {
  const { data, loading, error } = useAsync(async () => {
    const [ev, certs, gym, diary, powers] = await Promise.all([loadEvidence(), listCertificates(), listBrainGymResults(), listDiaryEntries(), listPowerProgress()]);
    return { ...ev, certs, gym, diary, powers };
  }, []);
  if (loading) return <Loading />;
  if (error || !data) return <ErrorNote error={error} />;
  const { attempts, evidence, certs, gym, diary, powers } = data;
  const powerMap = new Map(powers.map((p) => [p.id, p]));
  const rank = rankFor(points(powers));
  const submitted = attempts.filter((a) => a.status === "submitted" && a.result);
  const banks = registeredBanks();
  const allMastery = banks.flatMap((b) => masteryOverview(b.subject, b.grade, evidence));
  const mastered = allMastery.filter((m) => m.status === "mastered").length;
  /** Nothing done yet: show one welcome card instead of a row of empty sections. */
  const fresh = submitted.length === 0 && evidence.length === 0 && gym.length === 0 && powers.length === 0 && diary.length === 0 && certs.length === 0;

  return (
    <div className="space-y-8">
      <PageTitle eyebrow="My Progress" title="Look how you're growing">Every answer helps you learn. Here&apos;s your journey so far.</PageTitle>

      {fresh && (
        <section aria-labelledby="start-h" className="card flex flex-col gap-3 bg-sun-50 p-5 sm:flex-row sm:items-center">
          <span className="text-5xl" aria-hidden="true">🌱</span>
          <div className="flex-1">
            <h2 id="start-h" className="text-2xl font-bold">Your journey starts here!</h2>
            <p className="text-ink-soft">Play anything below and your stars, skills, badges and certificates will grow on this page.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link href="/quest/" className="btn btn-primary btn-sm">Find my level</Link>
            <Link href="/powers/" className="btn btn-sun btn-sm">Play a Superpower</Link>
          </div>
        </section>
      )}

      <section className="grid grid-cols-2 gap-3 sm:grid-cols-4" aria-label="Summary">
        {[
          { k: "Challenges", v: submitted.length, icon: "quest", c: "bg-grape-100" },
          { k: "Skills mastered", v: mastered, icon: "star", c: "bg-mint-100" },
          { k: "Certificates", v: certs.length, icon: "trophy", c: "bg-sun-100" },
          { k: "Diary entries", v: diary.length, icon: "diary", c: "bg-berry-100" },
        ].map((s) => (
          <div key={s.k} className={`card-flat flex items-center gap-3 p-4 ${s.c}`}>
            <Icon name={s.icon} size={28} />
            <div><p className="font-display text-3xl font-bold">{s.v}</p><p className="text-sm font-bold text-ink-soft">{s.k}</p></div>
          </div>
        ))}
      </section>

      {/* Levels: one row per subject, one circle per level. */}
      <section aria-labelledby="levels-h">
        <h2 id="levels-h" className="mb-1 text-2xl font-bold">Levels</h2>
        <p className="mb-3 text-sm text-ink-soft">Pass a level test with {Math.round(ASSESSMENT_RULES.passingThreshold * 100)}% or more to fill its circle and earn a certificate. Tap a level to start.</p>
        <ul className="grid gap-3 lg:grid-cols-3">
          {[...new Set(banks.map((b) => b.subject))].map((subject) => {
            const s = getSubject(subject)!;
            const grades = banks.filter((b) => b.subject === subject).map((b) => b.grade).sort((x, y) => x - y);
            const done = grades.filter((g) => completionStatus(attempts, subject, g) === "completed").length;
            return (
              <li key={subject} className="card-flat p-4">
                <div className="mb-3 flex items-center gap-2">
                  <SubjectIcon subject={s} size={20} />
                  <h3 className="flex-1 font-display text-lg font-semibold">{s.shortName}</h3>
                  <span className="text-sm font-bold text-ink-soft">{done} of {grades.length} done</span>
                </div>
                <ol className="flex flex-wrap gap-2">
                  {grades.map((grade) => {
                    const best = bestFormal(attempts, subject, grade);
                    const status = completionStatus(attempts, subject, grade);
                    const lvl = LEVELS[grade - 1];
                    const pct = best?.result ? Math.round(best.result.percentage) : null;
                    const label = `${s.shortName} Level ${lvl.level}: ${status === "completed" ? "completed" : status === "in-progress" ? "in progress" : "not started"}${pct !== null ? `, best ${pct}%` : ""}`;
                    return (
                      <li key={grade}>
                        <Link href={`/quest/briefing/?subject=${subject}&grade=${grade}`} aria-label={label} title={label}
                          className={`grid h-14 w-14 place-items-center rounded-full border-2 font-display text-lg font-bold transition hover:-translate-y-0.5 ${status === "completed" ? "border-ink bg-mint-500 text-ink shadow-pop-sm" : status === "in-progress" ? "border-ink bg-sun-200 text-ink" : "border-dashed border-ink/30 bg-white text-ink-soft"}`}>
                          {status === "completed" ? <Icon name="trophy" size={22} /> : <span>{lvl.level}{pct !== null && <span className="block text-[11px] leading-none">{pct}%</span>}</span>}
                        </Link>
                      </li>
                    );
                  })}
                </ol>
              </li>
            );
          })}
        </ul>
      </section>

      {/* Skills */}
      {evidence.length > 0 && <section aria-labelledby="skills-h">
        <h2 id="skills-h" className="mb-1 text-2xl font-bold">Skills</h2>
        <p className="mb-3 text-sm text-ink-soft">A skill is <strong>mastered</strong> after strong results on enough questions, across at least two sessions — so it&apos;s real, not luck.</p>
        <ul className="grid gap-2 sm:grid-cols-2">
            {allMastery.filter((m) => m.status !== "not-started").map((m) => (
              <li key={m.skill} className="card-flat flex items-start gap-3 p-3">
                <div className="flex-1">
                  <Link href={`/learn/skill/?id=${m.skill}`} className="font-display text-lg font-semibold hover:underline">{getSkill(m.skill)?.name}</Link>
                  <p className="text-xs font-bold text-ink-mute">{getSubject(getSkill(m.skill)!.subject)?.shortName} · Level {getSkill(m.skill)?.grade}</p>
                  <p className="mt-1 text-sm text-ink-soft">{m.reason}</p>
                </div>
                <MasteryChip status={m.status} />
              </li>
            ))}
        </ul>
      </section>}

      {/* Certificates */}
      <section id="certificates" aria-labelledby="certs-h" className="scroll-mt-24">
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <h2 id="certs-h" className="mr-auto text-2xl font-bold">My Certificates</h2>
          {certs.length > 0 && <button className="btn btn-ghost btn-sm" onClick={() => downloadJson("avianaa-certificates.json", certs.map(({ id, displayName, subject, grade, level, scorePercent, completedAt }) => ({ id, displayName, subject: getSubject(subject)?.name, grade, level, scorePercent, completedAt })))}><Icon name="download" size={18} /> Export</button>}
        </div>
        {certs.length === 0 ? <EmptyState icon="trophy" title="Your first certificate is waiting">Complete any level with {Math.round(ASSESSMENT_RULES.passingThreshold * 100)}% or more to earn one.</EmptyState> : (
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {certs.map((c) => (
              <li key={c.id}>
                <Link href={`/certificates/view/?id=${c.id}`} className="card flex h-full flex-col gap-1 bg-sun-50 p-4 hover:bg-sun-100">
                  <Icon name="trophy" size={30} className="text-sun-700" />
                  <p className="font-display text-xl font-semibold">Level {c.level} · {getSubject(c.subject)?.shortName}</p>
                  <p className="text-sm font-bold text-ink-soft">{Math.round(c.scorePercent)}% · {new Date(c.completedAt).toLocaleDateString()}</p>
                  <p className="text-xs text-ink-mute">{c.id}</p>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Superpower badges */}
      <section aria-labelledby="powers-h">
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <h2 id="powers-h" className="mr-auto text-2xl font-bold">Superpower badges</h2>
          <span className="chip">{rank.emoji} {rank.name} · {points(powers)} points</span>
          <Link href="/powers/" className="btn btn-ghost btn-sm">Open the Academy</Link>
        </div>
        <ul className="grid grid-cols-3 gap-2 sm:grid-cols-6">
          {POWERS.map((p) => (
            <li key={p.id} className="flex justify-center"><Link href={`/powers/play/?id=${p.id}`} className="rounded-2xl p-1 hover:bg-white"><BadgeRosette name={p.badge} tier={tierOf(powerMap.get(p.id))} size={84} /></Link></li>
          ))}
        </ul>
      </section>

      {/* Brain gym */}
      {gym.length > 0 && <section aria-labelledby="gym-h">
        <h2 id="gym-h" className="mb-3 text-2xl font-bold">Brain Gym</h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {GYM_ACTIVITIES.map((a) => {
            const mine = gym.filter((g) => g.activity === a.id);
            return (
              <div key={a.id} className="card-flat p-3 text-center">
                <p className="font-display font-semibold">{a.name}</p>
                <p className="font-display text-2xl font-bold">{mine.length}</p>
                <p className="text-xs font-bold text-ink-mute">workouts</p>
              </div>
            );
          })}
        </div>
      </section>}

      {/* History */}
      {submitted.length > 0 && <section aria-labelledby="hist-h">
        <h2 id="hist-h" className="mb-3 text-2xl font-bold">Learning history</h2>
        <ol className="space-y-2">
            {submitted.slice(0, 30).map((a) => (
              <li key={a.id}>
                <Link href={`/quest/results/?id=${a.id}`} className="card-flat flex flex-wrap items-center gap-3 p-3 hover:border-ink">
                  <span className="font-bold text-ink-mute">{new Date(a.submittedAt ?? a.startedAt).toLocaleDateString()}</span>
                  <span className="flex-1 font-bold">{modeLabel(a.mode)} · {getSubject(a.subject)?.shortName} L{a.level}{a.skillFocus?.length && a.mode !== "explore" && a.mode !== "daily" ? ` · ${a.skillFocus.map((s) => getSkill(s)?.name).join(", ")}` : ""}</span>
                  <span className="chip">{Math.round(a.result!.percentage)}%</span>
                  <span className="text-sm text-ink-soft">{formatDuration(a.result!.timeTakenMs)}</span>
                  {a.result!.levelCompleted && <Icon name="trophy" className="text-sun-700" />}
                </Link>
              </li>
            ))}
        </ol>
      </section>}
    </div>
  );
}
