"use client";

import { CertificateShowcase } from "@/components/CertificateShowcase";
import Link from "next/link";
import { getSubject } from "@/content/catalog";
import { listAttempts, listBrainGymResults, listCertificates, listDiaryEntries, listPowerProgress, getProfile, getMeta, setMeta } from "@/lib/db";
import { modeLabel } from "@/lib/quest";
import { lastNDays, localDateKey } from "@/lib/dates";
import { Quizzy } from "@/components/Brand";
import { Icon } from "@/components/Icon";
import { ErrorNote, Loading, SubjectIcon, useAsync } from "@/components/ui";
import { GAMES } from "@/content/games";
import { BOOKS } from "@/content/books";

const PLAN_LABELS: Record<string, { label: string; href: string; icon: string }> = {
  math: { label: "Mathematics", href: "/quest/?subject=math", icon: "calculator" },
  ela: { label: "English", href: "/quest/?subject=ela", icon: "book" },
  science: { label: "Science", href: "/quest/?subject=science", icon: "flask" },
  powers: { label: "Superpowers", href: "/powers/", icon: "shield" },
  "brain-gym": { label: "Brain Gym", href: "/brain-gym/", icon: "brain" },
  diary: { label: "Diary", href: "/diary/", icon: "diary" },
};

/** Paths by age, so a family new to the site knows where to start. Ages, not school grades, so it works in any country. */
const AGE_PATHS = [
  {
    age: "Ages 3–5", title: "Little Explorers", emoji: "🐰", bg: "bg-sun-100", btn: "btn-sun", cta: "Start playing", start: "/little-learners/",
    text: "Letters, numbers, shapes and colours, all by playing. Pictures and sounds do the teaching.",
    links: [{ label: "Little Learners", href: "/little-learners/" }, { label: "Books", href: "/books/" }],
  },
  {
    age: "Ages 6–8", title: "Big Explorers", emoji: "🚀", bg: "bg-mint-100", btn: "btn-mint", cta: "Find my level", start: "/quest/?subject=math",
    text: "Reading, adding, telling time and first science, plus feelings and friendship skills.",
    links: [{ label: "Math Levels 1–3", href: "/quest/?subject=math" }, { label: "English Levels 1–3", href: "/quest/?subject=ela" }, { label: "Science Levels 1–3", href: "/quest/?subject=science" }, { label: "Superpowers", href: "/powers/" }, { label: "Little Learners", href: "/little-learners/" }],
  },
  {
    age: "Ages 9–12", title: "Champions", emoji: "🏆", bg: "bg-grape-100", btn: "btn-primary", cta: "Take a challenge", start: "/quest/",
    text: "Times tables to big numbers, fractions and decimals, science investigations, puzzles and life skills.",
    links: [{ label: "Math Levels 3–5", href: "/quest/?subject=math" }, { label: "Science Levels 3–4", href: "/quest/?subject=science" }, { label: "Learning Lab", href: "/learn/" }, { label: "Brain Gym", href: "/brain-gym/" }],
  },
];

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
  const inProgress = attempts.filter((a) => a.status === "in-progress");
  const lastDone = attempts.find((a) => a.status === "submitted" && a.result && a.mode !== "explore");
  const dailyDone = attempts.some((a) => a.mode === "daily" && dayOf(a.startedAt) === today && a.status === "submitted");
  const name = profile.displayName.trim();

  return (
    <div className="space-y-8">
      {!noticeSeen && (
        <div className="flex items-center gap-2 rounded-2xl border-2 border-sky-200 bg-sky-50 px-3 py-2" role="note">
          <Icon name="shield" size={18} className="shrink-0 text-sky-700" />
          <p className="flex-1 text-sm leading-snug">Progress is saved on this device. Back it up in <Link className="link" href="/settings/">Settings</Link>.</p>
          <button className="btn btn-ghost btn-sm shrink-0" onClick={async () => { await setMeta("storageNoticeSeen", true); reload(); }}>Got it</button>
        </div>
      )}

      {/* Welcome banner: a bright sky with floating shapes, then "who's learning?" paths by age. */}
      <section className="card relative overflow-hidden border-ink bg-gradient-to-br from-sky-500 via-grape-500 to-berry-500 px-5 py-6 text-white sm:px-8 sm:py-8">
        <span aria-hidden="true" className="pointer-events-none absolute -left-8 -top-8 h-28 w-28 rounded-full bg-white/15" />
        <span aria-hidden="true" className="pointer-events-none absolute -bottom-12 -right-6 h-36 w-36 rounded-full bg-white/15" />
        <span aria-hidden="true" className="pointer-events-none absolute right-6 top-4 animate-twinkle text-3xl">⭐</span>
        <span aria-hidden="true" className="pointer-events-none absolute bottom-3 right-4 animate-float text-2xl">🎈</span>
        <span aria-hidden="true" className="pointer-events-none absolute right-1/3 top-6 hidden animate-twinkle text-2xl sm:block">✨</span>
        <div className="relative flex items-center gap-3 sm:gap-5">
          <Quizzy mood="wave" size={84} className="shrink-0 animate-float sm:hidden" />
          <Quizzy mood="wave" size={130} className="hidden shrink-0 animate-float sm:block" title="Quizzy waving hello" />
          <div className="min-w-0 flex-1">
            <h1 className="text-balance text-3xl font-bold drop-shadow-[0_2px_0_rgba(29,22,64,0.45)] sm:text-5xl">Hi{name ? `, ${name}` : ", explorer"}! Ready to learn something new?</h1>
            <p className="mt-2 text-lg font-semibold text-white">Play, learn and grow: pick your path below.</p>
          </div>
        </div>
      </section>

      <section aria-labelledby="paths-h">
        <h2 id="paths-h" className="mb-3 text-2xl font-bold">Who&apos;s learning today?</h2>
        <div className="grid gap-3 sm:grid-cols-3 sm:gap-4">
          {AGE_PATHS.map((p) => (
            <div key={p.age} className={`card relative flex flex-col gap-2 overflow-hidden p-4 ${p.bg}`}>
              <span aria-hidden="true" className="absolute -right-3 -top-3 text-6xl opacity-90">{p.emoji}</span>
              <p className="font-display text-sm font-bold uppercase tracking-wide text-ink-soft">{p.age}</p>
              <h3 className="pr-12 text-2xl font-bold leading-tight">{p.title}</h3>
              <p className="text-sm text-ink-soft">{p.text}</p>
              <ul className="mt-1 flex flex-wrap gap-1.5">
                {p.links.map((l) => (
                  <li key={l.href}><Link href={l.href} className="inline-flex min-h-11 items-center rounded-full border-2 border-ink/15 bg-white px-3 text-sm font-bold hover:border-ink">{l.label}</Link></li>
                ))}
              </ul>
              <Link href={p.start} className={`btn btn-sm mt-auto self-start ${p.btn}`}>{p.cta} <Icon name="arrowRight" size={18} /></Link>
            </div>
          ))}
        </div>
      </section>

      <section aria-label="Start playing" className="grid gap-3 sm:gap-4 lg:grid-cols-2">
        <Link href="/quest/" className="card group relative flex items-center gap-3 overflow-hidden bg-grape-600 p-5 text-white">
          <div className="min-w-0 flex-1">
            <p className="font-display text-sm font-semibold tracking-wide text-sun-200">THE LEVEL-UP CHALLENGE</p>
            <h2 className="mt-1 text-3xl font-bold">Quizzy Quest</h2>
            <p className="mt-1 text-white">12 levels to discover. Find yours and level up!</p>
            <span className="btn btn-sun btn-sm mt-3">Start a quest <Icon name="arrowRight" size={18} /></span>
          </div>
          <Quizzy mood="cheer" size={104} className="shrink-0 transition-transform group-hover:scale-105" />
        </Link>
        <Link href="/powers/" className="card group flex items-center gap-3 overflow-hidden bg-berry-700 p-5 text-white">
          <div className="min-w-0 flex-1">
            <p className="font-display text-sm font-semibold tracking-wide text-sun-200">LIFE SKILLS · EARN BADGES</p>
            <h2 className="mt-1 text-3xl font-bold">Superpower Academy</h2>
            <p className="mt-1 text-white">Feelings, friends, safety, money and leading.</p>
            <span className="btn btn-sun btn-sm mt-3">Play a power <Icon name="arrowRight" size={18} /></span>
          </div>
          <span className="grid h-24 w-24 shrink-0 place-items-center rounded-full border-4 border-white/30 bg-berry-600 text-5xl transition-transform group-hover:scale-105" aria-hidden="true">🦸</span>
        </Link>
      </section>

      {/* Little Learners: the most playful corner, so it gets its own bright card. */}
      <a href="/little-learners/" className="card group relative flex flex-col gap-4 overflow-hidden bg-gradient-to-r from-leaf-500 via-mint-500 to-sky-500 p-5 sm:flex-row sm:items-center">
        <span aria-hidden="true" className="pointer-events-none absolute -right-8 -top-8 h-36 w-36 rounded-full bg-sun-500/50" />
        <div className="relative min-w-0 flex-1">
          <p className="font-display text-sm font-bold tracking-wide text-ink">AGES 3–10 · PLAY & LEARN</p>
          <h2 className="mt-1 text-3xl font-bold text-ink">Little Learners</h2>
          <p className="mt-1 font-semibold text-ink">Bubble letters, apple maths, clocks, spelling and the Magic Meadow, plus Brave Heart Theater stories about feelings and friends. Finish two levels of a game to earn a printable award! 🏅</p>
          <span className="btn btn-sun btn-sm mt-3">Let&apos;s play <Icon name="arrowRight" size={18} /></span>
        </div>
        <ul className="relative grid grid-cols-4 gap-2 sm:w-80" aria-hidden="true">
          {["🫧", "🍎", "⏰", "🔤", "🐰", "🎭", "🌈", "🧩"].map((e, i) => (
            <li key={e} className="grid aspect-square place-items-center rounded-2xl border-2 border-ink bg-white text-3xl shadow-pop-sm transition-transform group-hover:-translate-y-1" style={{ transitionDelay: `${i * 30}ms` }}>{e}</li>
          ))}
        </ul>
      </a>

      <CertificateShowcase />

      {/* Games and books from Avianaa */}
      <section aria-label="Games and books" className="grid gap-3 sm:gap-4 lg:grid-cols-2">
        <Link href="/games/" className="card group flex flex-col gap-3 bg-sky-50 p-5 hover:bg-sky-100">
          <div className="flex items-center gap-3">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl border-2 border-ink bg-sky-500 text-white"><Icon name="gamepad" size={24} /></span>
            <div className="min-w-0 flex-1">
              <h2 className="text-2xl font-bold leading-tight">Mini Games</h2>
              <p className="text-sm text-ink-soft">Connect Four, Picture Sudoku, Trivia and more</p>
            </div>
          </div>
          <div className="grid grid-cols-4 gap-2" aria-hidden="true">
            {GAMES.slice(0, 8).map((g, i) => (
              <img key={g.slug} src={g.image} alt="" width={160} height={160} loading="lazy" className={`aspect-square w-full rounded-xl border-2 border-ink/10 object-cover ${i >= 4 ? "hidden lg:block" : ""}`} />
            ))}
          </div>
          <span className="btn btn-sm btn-primary self-start">Play games <Icon name="arrowRight" size={18} /></span>
        </Link>
        <Link href="/books/" className="card group flex flex-col gap-3 bg-sun-50 p-5 hover:bg-sun-100">
          <div className="flex items-center gap-3">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl border-2 border-ink bg-sun-500 text-ink"><Icon name="book" size={24} /></span>
            <div className="min-w-0 flex-1">
              <h2 className="text-2xl font-bold leading-tight">Aviana Creation Books</h2>
              <p className="text-sm text-ink-soft">Stories, affirmations and coloring for families</p>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-2" aria-hidden="true">
            {BOOKS.slice(0, 3).map((b) => (
              <img key={b.title} src={b.image} alt="" width={240} height={360} loading="lazy" className="aspect-[2/3] w-full rounded-xl border-2 border-ink/10 bg-sky-50 object-contain p-1" />
            ))}
          </div>
          <span className="btn btn-sm btn-sun self-start">See the books <Icon name="arrowRight" size={18} /></span>
        </Link>
      </section>

      <div className="grid gap-5 lg:grid-cols-3">
        {/* Today's Mission */}
        <section className="card p-5 lg:col-span-2" aria-labelledby="mission-h">
          <div className="mb-3 flex items-baseline justify-between gap-2">
            <h2 id="mission-h" className="text-2xl font-bold">Today&apos;s Mission</h2>
            <Link href="/settings/#plan" className="inline-flex min-h-11 items-center text-sm font-bold text-ink-mute underline">Change plan</Link>
          </div>
          <ul className="grid gap-2 sm:grid-cols-2">
            {profile.dailyPlan.filter((p) => p.minutes > 0).map((p) => {
              const meta = PLAN_LABELS[p.subject] ?? { label: getSubject(p.subject)?.shortName ?? p.subject, href: `/quest/?subject=${p.subject}`, icon: "star" };
              const done = doneToday(p.subject);
              return (
                <li key={p.subject}>
                  <Link href={meta.href} className={`flex items-center gap-3 rounded-2xl border-2 p-3 transition ${done ? "border-mint-600 bg-mint-50" : "border-ink/15 bg-white hover:border-ink"}`}>
                    <span className={`grid h-10 w-10 place-items-center rounded-xl ${done ? "bg-mint-500 text-ink" : "bg-paper-deep"}`}><Icon name={done ? "check" : meta.icon} size={22} /></span>
                    <span className="flex-1 font-display text-lg font-semibold">{meta.label}</span>
                    <span className="text-sm font-bold text-ink-soft">{p.minutes} min</span>
                  </Link>
                </li>
              );
            })}
          </ul>
          <p className="mt-3 text-sm text-ink-mute">These are friendly suggestions, not screen-time targets. Do what feels right today.</p>
        </section>

        {/* This week */}
        <section className="card-flat flex flex-col p-5" aria-labelledby="week-h">
          <h2 id="week-h" className="text-xl font-bold">This week</h2>
          <ol className="mt-3 flex justify-between gap-1">
            {week.map((d) => {
              const on = activeDays.has(d);
              const label = new Date(d + "T12:00").toLocaleDateString("en-US", { weekday: "narrow" });
              return (
                <li key={d} className="flex flex-col items-center gap-1">
                  <span role="img" className={`grid h-9 w-9 place-items-center rounded-full border-2 ${on ? "border-ink bg-sun-500" : "border-dashed border-ink/25"} ${d === today ? "ring-2 ring-grape-500 ring-offset-2" : ""}`} aria-label={`${d}: ${on ? "learned" : "no activity"}`}>{on && <Icon name="star" size={16} />}</span>
                  <span className="text-xs font-bold text-ink-mute" aria-hidden="true">{label}</span>
                </li>
              );
            })}
          </ol>
          <p className="mt-3 text-sm text-ink-soft">{week.filter((d) => activeDays.has(d)).length} learning day{week.filter((d) => activeDays.has(d)).length === 1 ? "" : "s"} · {certs.length} certificate{certs.length === 1 ? "" : "s"}</p>
        </section>
      </div>

      {/* Continue learning */}
      {(inProgress.length > 0 || lastDone) && (
        <section aria-labelledby="cont-h">
          <h2 id="cont-h" className="mb-3 text-2xl font-bold">Continue Learning</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {inProgress.slice(0, 2).map((a) => (
              <Link key={a.id} href={`/quest/play/?id=${a.id}`} className="card flex items-center gap-4 p-4">
                <SubjectIcon subject={getSubject(a.subject)!} size={24} />
                <span className="flex-1"><span className="block font-display text-lg font-semibold">{modeLabel(a.mode)}</span><span className="text-sm font-bold text-ink-soft">{getSubject(a.subject)?.shortName} Level {a.level} · {Object.keys(a.responses).length}/{a.questionIds.length} answered</span></span>
                <span className="btn btn-primary btn-sm">Resume</span>
              </Link>
            ))}
            {inProgress.length === 0 && lastDone && (
              <Link href={`/quest/results/?id=${lastDone.id}`} className="card flex items-center gap-4 p-4">
                <SubjectIcon subject={getSubject(lastDone.subject)!} size={24} />
                <span className="flex-1"><span className="block font-display text-lg font-semibold">Your last {modeLabel(lastDone.mode)}</span><span className="text-sm font-bold text-ink-soft">{getSubject(lastDone.subject)?.shortName} Level {lastDone.level} · {Math.round(lastDone.result!.percentage)}%</span></span>
                <span className="btn btn-ghost btn-sm">See next steps</span>
              </Link>
            )}
          </div>
        </section>
      )}

      {/* Main tiles: two heroes, then a compact grid (2 columns even on small phones). */}
      <section aria-label="More to explore" className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
        {[
          { href: "/learn/", title: "Learning Lab", text: "Short lessons", icon: "learn", color: "bg-mint-500 text-ink", bg: "bg-mint-50 hover:bg-mint-100" },
          { href: "/brain-gym/", title: "Brain Gym", text: "Puzzle workouts", icon: "brain", color: "bg-coral-500 text-white", bg: "bg-coral-50 hover:bg-coral-100" },
          { href: "/diary/", title: "My Diary", text: diary.some((d) => d.date === today) ? "You wrote today ✨" : "Write about today", icon: "diary", color: "bg-berry-500 text-white", bg: "bg-berry-50 hover:bg-berry-100" },
          { href: "/progress/", title: "My Progress", text: dailyDone ? "Daily Challenge done! ⭐" : "See yourself grow", icon: "progress", color: "bg-sky-500 text-white", bg: "bg-sky-50 hover:bg-sky-100" },
          { href: "/tools/", title: "Tools", text: "Calculator, timer & more", icon: "tools", color: "bg-ocean-500 text-white", bg: "bg-ocean-50 hover:bg-ocean-100" },
          { href: "/progress/#certificates", title: "Certificates", text: certs.length ? `${certs.length} earned!` : "Complete a level", icon: "trophy", color: "bg-sun-500 text-ink", bg: "bg-sun-50 hover:bg-sun-100" },
        ].map((t) => (
          <Link key={t.title} href={t.href} className={`card flex min-h-32 flex-col gap-2 p-4 ${t.bg}`}>
            <span className={`grid h-11 w-11 place-items-center rounded-2xl border-2 border-ink ${t.color}`}><Icon name={t.icon} size={22} /></span>
            <h2 className="text-lg font-bold leading-tight sm:text-xl">{t.title}</h2>
            <p className="text-sm text-ink-soft">{t.text}</p>
          </Link>
        ))}
      </section>
    </div>
  );
}
