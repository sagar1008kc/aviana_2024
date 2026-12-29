"use client";

import { CertificateShowcase } from "@/components/CertificateShowcase";
import { useState } from "react";
import Link from "next/link";
import { MOOD_SUGGESTIONS, POWERS, REALMS, formatSeconds, getPower, powersIn, videoOf } from "@/content/powers";
import { listPowerProgress } from "@/lib/db";
import { isChampion, nextUp, points, rankFor, reviewAvailable, tierOf } from "@/lib/powers";
import { Quizzy } from "@/components/Brand";
import { Icon } from "@/components/Icon";
import { BadgeRosette, TierStars } from "@/components/academy";
import { ErrorNote, Loading, ProgressBar, useAsync } from "@/components/ui";

const REALM_BG: Record<string, string> = { berry: "bg-berry-50", sky: "bg-sky-50", coral: "bg-coral-50", mint: "bg-mint-50", sun: "bg-sun-50", grape: "bg-grape-50", leaf: "bg-leaf-50" };
const REALM_DOT: Record<string, string> = { berry: "bg-berry-500", sky: "bg-sky-500", coral: "bg-coral-500", mint: "bg-mint-500", sun: "bg-sun-500", grape: "bg-grape-500", leaf: "bg-leaf-500" };

export default function Academy() {
  const { data: progress, loading, error } = useAsync(listPowerProgress, []);
  const [mood, setMood] = useState<string | null>(null);
  if (loading) return <Loading />;
  if (error || !progress) return <ErrorNote error={error} />;

  const map = new Map(progress.map((p) => [p.id, p]));
  const pts = points(progress);
  const rank = rankFor(pts);
  const earned = POWERS.filter((p) => tierOf(map.get(p.id)) !== "none").length;
  const silverPlus = POWERS.filter((p) => ["silver", "gold"].includes(tierOf(map.get(p.id)))).length;
  const next = nextUp(progress);
  const suggestion = MOOD_SUGGESTIONS.find((m) => m.mood === mood);

  return (
    <div className="space-y-8">
      {/* Hero */}
      <section className="card relative overflow-hidden bg-berry-700 text-white">
        <div aria-hidden="true" className="absolute -right-16 -top-16 h-64 w-64 rounded-full bg-berry-600" />
        <div className="relative grid gap-6 p-6 sm:grid-cols-[1fr,auto] sm:p-8">
          <div>
            <p className="font-display text-lg font-semibold tracking-wide text-sun-200">SUPERPOWER ACADEMY</p>
            <h1 className="mt-1 text-balance text-4xl font-bold leading-tight sm:text-5xl">Be Brave, Kind &amp; Strong</h1>
            <p className="mt-2 max-w-xl text-lg">Watch a short cartoon, ace the quick check and do a real-life mission. {POWERS.length} videos and badges for life&apos;s most important skills.</p>
            <div className="mt-5 flex flex-wrap items-center gap-4">
              <div className="rounded-2xl border-2 border-ink bg-white px-4 py-2 text-ink">
                <p className="text-xs font-extrabold uppercase text-ink-mute">My rank</p>
                <p className="font-display text-2xl font-bold">{rank.emoji} {rank.name}</p>
              </div>
              <div className="min-w-48 flex-1 text-white">
                <p className="mb-1 font-bold">{pts} power points{rank.next ? ` · ${rank.next.needed} to ${rank.next.name}` : " · Max rank!"}</p>
                <ProgressBar value={rank.next ? pts - rank.min : 1} max={rank.next ? pts + rank.next.needed - rank.min : 1} label="Progress to next rank" color="bg-sun-500" />
              </div>
            </div>
          </div>
          <Quizzy mood="cheer" size={150} className="mx-auto animate-float" title="Quizzy cheering" />
        </div>
      </section>

      <div className="grid gap-5 lg:grid-cols-2">
        {/* Next up */}
        <section className="card flex flex-col gap-3 p-5" aria-labelledby="next-h">
          <p id="next-h" className="eyebrow">Next up for you</p>
          <div className="flex items-center gap-4">
            <BadgeRosette name={next.power.badge} tier={tierOf(map.get(next.power.id))} size={84} />
            <div className="flex-1">
              <h2 className="text-2xl font-bold">{next.power.title}</h2>
              <p className="text-ink-soft">{next.reason}</p>
            </div>
          </div>
          <Link href={reviewAvailable(map.get(next.power.id)) ? `/powers/review/?id=${next.power.id}` : `/powers/play/?id=${next.power.id}`} className="btn btn-primary">Let&apos;s go! <Icon name="arrowRight" /></Link>
        </section>

        {/* Mood picker */}
        <section className="card-flat p-5" aria-labelledby="mood-h">
          <h2 id="mood-h" className="text-xl font-bold">How are you feeling right now?</h2>
          <p className="text-sm text-ink-soft">Pick one and Quizzy will suggest a power. (Nothing is saved.)</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {MOOD_SUGGESTIONS.map((m) => (
              <button key={m.mood} type="button" aria-pressed={mood === m.mood} onClick={() => setMood(m.mood)} className={`flex min-h-11 items-center gap-1 rounded-full border-2 px-3 font-bold ${mood === m.mood ? "border-ink bg-sun-100 shadow-pop-sm" : "border-ink/15 bg-white"}`}>
                <span aria-hidden="true">{m.emoji}</span>{m.mood}
              </button>
            ))}
          </div>
          {suggestion && (
            <div className="mt-4 flex flex-wrap items-center gap-3 rounded-2xl bg-grape-50 p-3 animate-pop" role="status">
              <p className="flex-1 font-bold">{suggestion.line}</p>
              <Link className="btn btn-sun btn-sm" href={`/powers/play/?id=${suggestion.power}`}>{getPower(suggestion.power)?.title}</Link>
            </div>
          )}
        </section>
      </div>

      {/* Badge progress */}
      <section className="flex flex-wrap items-center gap-4 rounded-blob border-2 border-ink/15 bg-white p-4">
        <Icon name="trophy" className="text-sun-700" size={32} />
        <div className="min-w-48 flex-1">
          <p className="font-display text-lg font-semibold">{earned} of {POWERS.length} badges earned · {silverPlus} at silver or gold</p>
          <ProgressBar value={silverPlus} max={POWERS.length} label="Badges at silver or better" color="bg-sun-500" />
        </div>
        <Link href="/powers/certificate/" className="btn btn-ghost btn-sm">{isChampion(progress) ? "🏆 My Champion certificate" : "Champion certificate"}</Link>
      </section>

      {/* Jump straight to a world: the page is long on phones. */}
      <nav aria-label="Worlds" className="flex flex-wrap gap-2">
        {REALMS.map((realm) => (
          <a key={realm.id} href={`#realm-${realm.id}`} className="inline-flex min-h-11 items-center gap-2 rounded-full border-2 border-ink/15 bg-white px-3 text-sm font-extrabold hover:border-ink">
            <span className={`grid h-6 w-6 place-items-center rounded-full text-white ${REALM_DOT[realm.color]}`}><Icon name={realm.icon} size={14} /></span>{realm.name}
          </a>
        ))}
      </nav>

      {/* Realms */}
      {REALMS.map((realm) => (
        <section key={realm.id} aria-labelledby={`realm-${realm.id}`} className={`rounded-blob p-4 sm:p-5 ${REALM_BG[realm.color]}`}>
          <div className="mb-4 flex flex-wrap items-center gap-3">
            <span className={`grid h-11 w-11 place-items-center rounded-2xl border-2 border-ink text-white ${REALM_DOT[realm.color]}`}><Icon name={realm.icon} /></span>
            <div className="flex-1">
              <h2 id={`realm-${realm.id}`} className="scroll-mt-24 text-2xl font-bold">{realm.name}</h2>
              <p className="text-sm font-bold text-ink-soft">{realm.tagline}</p>
            </div>
          </div>
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {powersIn(realm.id).map((p) => {
              const pr = map.get(p.id);
              const tier = tierOf(pr);
              const due = reviewAvailable(pr);
              return (
                <li key={p.id}>
                  <Link href={due ? `/powers/review/?id=${p.id}` : `/powers/play/?id=${p.id}`} className="card group flex h-full flex-col overflow-hidden hover:-translate-y-0.5">
                    <span className="relative block aspect-video bg-ink">
                      <img src={videoOf(p.id).poster} alt="" loading="lazy" width={640} height={360} className="h-full w-full object-cover" />
                      <span aria-hidden="true" className="absolute inset-0 grid place-items-center"><span className="grid h-14 w-14 place-items-center rounded-full border-2 border-ink bg-white/95 text-grape-600 shadow-pop-sm transition group-hover:scale-110"><Icon name="play" size={26} /></span></span>
                      <span className="absolute bottom-2 right-2 rounded-full bg-ink/80 px-2 py-0.5 text-xs font-extrabold text-white">{formatSeconds(p.seconds)}</span>
                    </span>
                    <span className="flex flex-1 items-center gap-3 p-3">
                      <span className="min-w-0 flex-1">
                        <span className="block font-display text-lg font-semibold leading-tight">{p.title}</span>
                        <span className="mt-0.5 block text-sm text-ink-soft">{p.blurb}</span>
                        <span className="mt-1 flex flex-wrap items-center gap-2 text-xs font-extrabold">
                          <TierStars tier={tier} />
                          {p.withGrownUp && <span className="rounded-full bg-mint-100 px-2 py-0.5 text-mint-700">With a grown-up</span>}
                          {due && <span className="rounded-full bg-sun-500 px-2 py-0.5 text-ink">Review ready!</span>}
                        </span>
                      </span>
                      <BadgeRosette name={p.badge} tier={tier} size={56} />
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      ))}

      <CertificateShowcase kinds={["powers"]} />

      <section className="card-flat p-5 text-ink-soft" aria-labelledby="gu-h">
        <h2 id="gu-h" className="mb-2 text-xl font-bold text-ink">For grown-ups</h2>
        <p>Superpower Academy teaches social-emotional, safety, decision-making, leadership and money skills for elementary ages. Each power is a one-minute cartoon with talking characters and captions. Twelve adapt <em>Brave, Kind and Strong: A Life Skills Comic Book for Kids</em> by Dr. SK (Aviana Creation Kids Series); the others cover healthy habits, road safety, saying sorry, money, self-control, self-talk and teamwork. Each power lists its research in the &ldquo;For grown-ups&rdquo; notes.</p>
        <p className="mt-2"><strong>Badges:</strong> bronze = watch the video · silver = quick check (3 of 4 right first try) · gold = real-life mission (confirmed by you) + a Power-Up review on a later day. Spacing practice over days helps skills stick.</p>
        <p className="mt-2">Body safety, stranger safety and after-scary-events powers are marked &ldquo;with a grown-up&rdquo;. Watch them together and pause to talk. They never ask children to type or save anything personal. If you are worried about a child&apos;s safety, call or text the Childhelp Hotline (U.S. and Canada) at 1-800-422-4453, or 911 in an emergency.</p>
      </section>
    </div>
  );
}
