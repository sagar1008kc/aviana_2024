"use client";

import Link from "next/link";
import { CertificateShowcase } from "@/components/CertificateShowcase";
import { DailyChallengeCard } from "@/components/DailyChallenge";
import { getSubject } from "@/content/catalog";
import { listAttempts, listBrainGymResults, listCertificates, listDiaryEntries, listPowerProgress, getProfile, getMeta, setMeta } from "@/lib/db";
import { modeLabel } from "@/lib/quest";
import { lastNDays, localDateKey } from "@/lib/dates";
import { Quizzy } from "@/components/Brand";
import { Icon } from "@/components/Icon";
import { ErrorNote, Loading, SubjectIcon, useAsync } from "@/components/ui";
import { GAMES } from "@/content/games";
import { BOOKS } from "@/content/books";
import { todaysPick } from "@/content/picks";
import { formatSeconds, getPower, getRealm, videoOf, type Power } from "@/content/powers";

const PLAN_LABELS: Record<string, { label: string; href: string }> = {
  math: { label: "Math", href: "/quest/?subject=math" },
  ela: { label: "English", href: "/quest/?subject=ela" },
  science: { label: "Science", href: "/quest/?subject=science" },
  powers: { label: "Superpowers", href: "/powers/" },
  "brain-gym": { label: "Brain Gym", href: "/brain-gym/" },
  diary: { label: "Diary", href: "/diary/" },
};

/** What's inside Little Learners, as small chips under the big button. */
const LL_GAMES = ["🫧 Bubble Letters", "🍎 Apple Orchard", "🌈 Magic Meadow", "🎭 Brave Heart Theater", "🔍 Clue Club", "⏰ Tick Tock Time"];


/** Three favourites shown on the home page. */
const HOME_VIDEOS = ["calm-turtle", "clean-hands", "friend-builder"].map((id) => getPower(id)).filter((p): p is Power => !!p);
export default function Home() {
  const { data, loading, error, reload } = useAsync(async () => {
    const [attempts, gym, diary, certs, profile, noticeSeen, powers] = await Promise.all([listAttempts(), listBrainGymResults(), listDiaryEntries(), listCertificates(), getProfile(), getMeta<boolean>("storageNoticeSeen"), listPowerProgress()]);
    return { attempts, gym, diary, certs, profile, noticeSeen: !!noticeSeen, powers };
  }, []);

  if (loading && !data) return <Loading />;
  if (error || !data) return <ErrorNote error={error} />;
  const { attempts, gym, diary, certs, profile, noticeSeen, powers } = data;

  const today = localDateKey();
  const dayOf = (t: number) => localDateKey(new Date(t));
  const doneToday = (key: string) =>
    key === "brain-gym" ? gym.some((g) => g.date === today) :
    key === "diary" ? diary.some((d) => d.date === today) :
    key === "powers" ? powers.some((p) => dayOf(p.updatedAt) === today) :
    attempts.some((a) => a.subject === key && dayOf(a.updatedAt) === today);
  const activeDays = new Set([...attempts.map((a) => dayOf(a.updatedAt)), ...gym.map((g) => g.date), ...diary.map((d) => d.date), ...powers.map((p) => dayOf(p.updatedAt))]);
  const week = lastNDays(7);
  const weekCount = week.filter((d) => activeDays.has(d)).length;
  const inProgress = attempts.filter((a) => a.status === "in-progress");
  const dailyDone = attempts.some((a) => a.mode === "daily" && dayOf(a.startedAt) === today && a.status === "submitted");
  const plan = profile.dailyPlan.filter((p) => p.minutes > 0);
  const pick = todaysPick();
  const name = profile.displayName.trim();

  const PickLink = pick.external ? "a" : Link;

  return (
    <div className="space-y-8 sm:space-y-10">
      {!noticeSeen && (
        <div className="flex items-center gap-2 rounded-2xl border-2 border-sky-200 bg-sky-50 px-3 py-2" role="note">
          <Icon name="shield" size={18} className="shrink-0 text-sky-700" />
          <p className="flex-1 text-sm leading-snug">Progress is saved on this device. Back it up in <Link className="link" href="/settings/">Settings</Link>.</p>
          <button className="btn btn-ghost btn-sm shrink-0" onClick={async () => { await setMeta("storageNoticeSeen", true); reload(); }}>Got it</button>
        </div>
      )}

      {/* 1. Hello + Little Learners, the part children love most. */}
      <section aria-labelledby="hello-h" className="card relative overflow-hidden bg-gradient-to-br from-leaf-500 via-mint-500 to-sky-500">
        <span aria-hidden="true" className="pointer-events-none absolute -right-10 -top-10 h-44 w-44 rounded-full bg-sun-500/60" />
        <span aria-hidden="true" className="pointer-events-none absolute -bottom-16 -left-10 h-40 w-40 rounded-full bg-white/20" />
        <span aria-hidden="true" className="pointer-events-none absolute right-6 top-4 animate-twinkle text-3xl">⭐</span>
        <div className="relative grid items-center gap-5 p-5 sm:p-8 lg:grid-cols-[1fr_1.1fr] lg:gap-8">
          <div className="min-w-0">
            <div className="flex items-center gap-3">
              <Quizzy mood="wave" size={72} className="shrink-0 animate-float sm:hidden" />
              <Quizzy mood="wave" size={96} className="hidden shrink-0 animate-float sm:block" title="Quizzy waving hello" />
              <h1 id="hello-h" className="text-balance text-3xl font-bold leading-tight text-ink sm:text-[2.6rem]">Hi{name ? `, ${name}` : ", explorer"}! Ready to play and learn?</h1>
            </div>
            <p className="mt-4 font-display text-sm font-bold uppercase tracking-wide text-ink">⭐ Kids&apos; favourite · Ages 3–10</p>
            <h2 className="mt-1 text-4xl font-bold text-ink sm:text-5xl">Little Learners</h2>
            <p className="mt-2 max-w-xl text-lg font-semibold text-ink">Letters, numbers, clocks and spelling, plus stories about feelings and detective puzzles. Play a game, earn stars and win awards!</p>
            <a href="/little-learners/" className="btn btn-sun mt-4 !min-h-14 !px-7 text-xl">Let&apos;s play <Icon name="arrowRight" /></a>
            <ul className="mt-4 hidden flex-wrap gap-1.5 sm:flex" aria-label="Games inside Little Learners">
              {LL_GAMES.map((g) => <li key={g} className="rounded-full border-2 border-ink/20 bg-white/85 px-2.5 py-1 text-sm font-bold text-ink">{g}</li>)}
            </ul>
          </div>
          <a href="/little-learners/" tabIndex={-1} aria-hidden="true" className="group block rotate-1 overflow-hidden rounded-[1.5rem] border-[3px] border-ink bg-sky-100 shadow-pop transition-transform hover:rotate-0 hover:scale-[1.02]">
            <img src="/images/home/little-learners.webp" alt="" width={1200} height={480} className="block h-auto w-full" />
          </a>
        </div>
      </section>

      {/* 2. Today: pick up where you left off, the Daily Challenge, today's pick and the week's stars. */}
      <section aria-labelledby="today-h" className="space-y-3">
        <h2 id="today-h" className="text-2xl font-bold">Today</h2>
        {inProgress.slice(0, 1).map((a) => (
          <Link key={a.id} href={`/quest/play/?id=${a.id}`} className="card flex items-center gap-4 bg-grape-50 p-4 hover:bg-grape-100">
            <SubjectIcon subject={getSubject(a.subject)!} size={24} />
            <span className="min-w-0 flex-1"><span className="block font-display text-lg font-semibold">Keep going: {modeLabel(a.mode)}</span><span className="text-sm font-bold text-ink-soft">{getSubject(a.subject)?.shortName} Level {a.level} · {Object.keys(a.responses).length}/{a.questionIds.length} answered</span></span>
            <span className="btn btn-primary btn-sm">Resume</span>
          </Link>
        ))}
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <DailyChallengeCard done={dailyDone} />
          <PickLink href={pick.href} className="card group flex items-center gap-3 bg-berry-50 p-4 hover:bg-berry-100">
            <span className="grid h-14 w-14 shrink-0 place-items-center rounded-full border-2 border-ink bg-white text-3xl shadow-pop-sm transition-transform group-hover:-rotate-12" aria-hidden="true">{pick.emoji}</span>
            <span className="min-w-0 flex-1">
              <span className="block text-xs font-extrabold uppercase tracking-wide text-berry-700">Today&apos;s pick</span>
              <span className="block font-display text-xl font-bold leading-tight">{pick.title}</span>
              <span className="block text-sm font-semibold text-ink-soft">{pick.line}</span>
            </span>
          </PickLink>
          <div className="card-flat flex flex-col justify-center gap-2 p-4 sm:col-span-2 lg:col-span-1">
            <div className="flex items-baseline justify-between gap-2">
              <h3 className="font-display text-lg font-bold">My week</h3>
              <span className="text-sm font-bold text-ink-soft">{weekCount} learning day{weekCount === 1 ? "" : "s"}</span>
            </div>
            <ol className="flex justify-between gap-1">
              {week.map((d) => {
                const on = activeDays.has(d);
                const label = new Date(d + "T12:00").toLocaleDateString("en-US", { weekday: "narrow" });
                return (
                  <li key={d} className="flex flex-col items-center gap-0.5">
                    <span role="img" className={`grid h-8 w-8 place-items-center rounded-full border-2 ${on ? "border-ink bg-sun-500" : "border-dashed border-ink/25"} ${d === today ? "ring-2 ring-grape-500 ring-offset-2" : ""}`} aria-label={`${d}: ${on ? "learned" : "no activity"}`}>{on && <Icon name="star" size={15} />}</span>
                    <span className="text-xs font-bold text-ink-mute" aria-hidden="true">{label}</span>
                  </li>
                );
              })}
            </ol>
            {plan.length > 0 && (
              <ul className="flex flex-wrap gap-1" aria-label="Today's plan">
                {plan.map((p) => {
                  const meta = PLAN_LABELS[p.subject] ?? { label: getSubject(p.subject)?.shortName ?? p.subject, href: `/quest/?subject=${p.subject}` };
                  const done = doneToday(p.subject);
                  return (
                    <li key={p.subject}>
                      <Link href={meta.href} className={`inline-flex min-h-8 items-center gap-1 rounded-full border-2 px-2 text-xs font-bold ${done ? "border-mint-600 bg-mint-50 text-mint-700" : "border-ink/15 bg-white text-ink-soft hover:border-ink"}`}>
                        {done && <Icon name="check" size={13} />}{meta.label}<span className="sr-only">{done ? ", done today" : `, ${p.minutes} minutes`}</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      </section>

      {/* 3. The big adventures, each with its age range so families know where to start. */}
      <section aria-labelledby="adv-h">
        <h2 id="adv-h" className="mb-3 text-2xl font-bold">Pick an adventure</h2>
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          <Link href="/quest/" className="card group relative flex min-h-44 flex-col overflow-hidden bg-grape-600 p-5 text-white">
            <Quizzy mood="cheer" size={92} className="absolute -bottom-3 -right-3 opacity-90 max-sm:w-[68px] max-sm:h-[68px] transition-transform group-hover:scale-110" />
            <span className="text-xs font-extrabold uppercase tracking-wide text-sun-200">Ages 6–12 · Levels</span>
            <span className="mt-1 font-display text-xl font-bold leading-tight sm:text-2xl">Quizzy Quest</span>
            <span className="mt-1 text-sm text-white sm:pr-16 sm:text-base">Math, English and science. Find your level, earn a certificate.</span>
          </Link>
          <Link href="/powers/" className="card group relative flex min-h-44 flex-col overflow-hidden bg-berry-700 p-5 text-white">
            <span className="absolute -bottom-3 -right-1 text-5xl transition-transform group-hover:scale-110 sm:text-7xl" aria-hidden="true">🦸</span>
            <span className="text-xs font-extrabold uppercase tracking-wide text-sun-200">Ages 6–12 · Life skills</span>
            <span className="mt-1 font-display text-xl font-bold leading-tight sm:text-2xl">Superpower Academy</span>
            <span className="mt-1 text-sm text-white sm:pr-16 sm:text-base">Feelings, friends, safety, money and leading. Earn badges.</span>
          </Link>
          <Link href="/games/" className="card group flex min-h-44 flex-col overflow-hidden bg-sky-100 p-5">
            <span className="text-xs font-extrabold uppercase tracking-wide text-sky-700">All ages · Play</span>
            <span className="mt-1 font-display text-xl font-bold leading-tight sm:text-2xl">Games</span>
            <span className="mt-1 text-sm text-ink-soft sm:text-base">Chess, Connect Four, Sudoku and more.</span>
            <span className="mt-auto grid grid-cols-2 gap-1.5 pt-3 sm:grid-cols-4" aria-hidden="true">
              {GAMES.slice(0, 4).map((g) => <img key={g.slug} src={g.image} alt="" width={120} height={120} loading="lazy" className="aspect-square w-full rounded-lg border-2 border-ink/15 object-cover transition-transform group-hover:-translate-y-0.5" />)}
            </span>
          </Link>
          <Link href="/brain-gym/" className="card group relative flex min-h-44 flex-col overflow-hidden bg-coral-100 p-5">
            <span className="absolute -bottom-2 right-1 text-5xl transition-transform group-hover:scale-110 sm:text-7xl" aria-hidden="true">🧠</span>
            <span className="text-xs font-extrabold uppercase tracking-wide text-coral-700">Ages 6–12 · Puzzles</span>
            <span className="mt-1 font-display text-xl font-bold leading-tight sm:text-2xl">Brain Gym</span>
            <span className="mt-1 text-sm text-ink-soft sm:pr-16 sm:text-base">Quick puzzle workouts for memory, logic and focus.</span>
          </Link>
        </div>
      </section>

      {/* 4. Life skill cartoons: Superpower Academy videos. */}
      <section aria-labelledby="watch-h">
        <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 id="watch-h" className="text-2xl font-bold">Watch &amp; Learn</h2>
            <p className="text-ink-soft">Short cartoons about everyday life skills. Watch, answer a quick check and earn a badge.</p>
          </div>
          <Link href="/powers/" className="btn btn-ghost btn-sm">All videos</Link>
        </div>
        <ul className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
          {HOME_VIDEOS.map((c, i) => (
            <li key={c.id} className={i === 2 ? "max-lg:hidden" : ""}>
              <Link href={`/powers/play/?id=${c.id}`} className="card group block overflow-hidden">
                <span className="relative block aspect-video bg-paper-deep">
                  <img src={videoOf(c.id).poster} alt="" width={640} height={360} loading="lazy" className="h-full w-full object-cover transition-transform group-hover:scale-[1.03]" />
                  <span className="absolute inset-0 grid place-items-center" aria-hidden="true"><span className="grid h-11 w-11 place-items-center rounded-full border-2 border-ink bg-white/95 shadow-pop-sm sm:h-14 sm:w-14"><Icon name="play" size={22} /></span></span>
                  <span className="absolute bottom-1.5 right-1.5 rounded-lg bg-ink/80 px-1.5 py-0.5 text-xs font-bold text-white">{formatSeconds(c.seconds)}</span>
                </span>
                <span className="block p-3 sm:p-4">
                  <span className="block text-xs font-extrabold uppercase tracking-wide text-ink-mute">{getRealm(c.realm).name}</span>
                  <span className="block font-display text-base font-bold leading-tight sm:text-xl">{c.title}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {/* 5. Certificates to aim for. */}
      <CertificateShowcase compact />

      {/* 6. Books by Aviana Creation. */}
      <section aria-labelledby="books-h" className="card bg-sun-50 p-5 sm:p-6">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 id="books-h" className="text-2xl font-bold">Aviana Creation Books</h2>
            <p className="text-ink-soft">Stories, affirmations and colouring for families.</p>
          </div>
          <Link href="/books/" className="btn btn-sun btn-sm">See all books <Icon name="arrowRight" size={18} /></Link>
        </div>
        <ul className="mt-4 grid grid-cols-3 gap-3 sm:grid-cols-6">
          {BOOKS.slice(0, 6).map((b, i) => (
            <li key={b.title} className={i >= 3 ? "hidden sm:block" : ""}>
              <Link href="/books/" className="block rounded-xl border-2 border-ink/10 bg-white p-1 transition-transform hover:-translate-y-1">
                <img src={b.image} alt={b.title} width={240} height={360} loading="lazy" className="aspect-[2/3] w-full object-contain" />
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {/* 7. Everything else, small and tidy. */}
      <section aria-labelledby="more-h">
        <h2 id="more-h" className="mb-3 text-xl font-bold">More to explore</h2>
        <ul className="grid grid-cols-2 gap-2 sm:gap-3 lg:grid-cols-4">
          {[
            { href: "/learn/", title: "Learning Lab", text: "Short lessons", icon: "learn", color: "bg-mint-500 text-ink" },
            { href: "/progress/", title: "My Progress", text: certs.length ? `${certs.length} certificate${certs.length === 1 ? "" : "s"}` : "See yourself grow", icon: "progress", color: "bg-sky-500 text-white" },
            { href: "/diary/", title: "My Diary", text: diary.some((d) => d.date === today) ? "You wrote today ✨" : "Write about today", icon: "diary", color: "bg-berry-500 text-white" },
            { href: "/tools/", title: "Tools", text: "Times tables, timer & more", icon: "tools", color: "bg-ocean-500 text-white" },
          ].map((t) => (
            <li key={t.title}>
              <Link href={t.href} className="card-flat flex h-full items-center gap-3 p-3 hover:border-ink">
                <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-2xl border-2 border-ink ${t.color}`}><Icon name={t.icon} size={22} /></span>
                <span className="min-w-0">
                  <span className="block font-display text-lg font-semibold leading-tight">{t.title}</span>
                  <span className="block text-sm text-ink-soft">{t.text}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
