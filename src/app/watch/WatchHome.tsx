"use client";

import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { CARTOONS, formatDuration, getCartoon, markWatched, readWatched, type Cartoon } from "@/content/cartoons";
import { timer, track } from "@/lib/analytics";
import { Icon } from "@/components/Icon";
import { PageTitle } from "@/components/ui";

/** Watch & Learn: life-skill cartoons, each followed by a quick check and something to try at home. */
export function WatchHome() {
  const params = useSearchParams();
  const [id, setId] = useState<string | null>(() => getCartoon(params.get("v"))?.id ?? null);
  const [watched, setWatched] = useState<string[]>([]);
  const playerRef = useRef<HTMLDivElement>(null);
  useEffect(() => setWatched(readWatched()), []);

  const open = (next: string) => {
    setId(next);
    window.history.replaceState(null, "", `/watch/?v=${next}`);
    requestAnimationFrame(() => playerRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
  };
  const cartoon = getCartoon(id);
  const nextUp = cartoon ? CARTOONS.find((c) => c.id !== cartoon.id && !watched.includes(c.id)) ?? CARTOONS[(CARTOONS.indexOf(cartoon) + 1) % CARTOONS.length] : undefined;

  return (
    <div className="space-y-8">
      <PageTitle eyebrow="Watch & Learn" title="Life skill cartoons">
        Short, funny cartoons with Sagana, Sam and Quizzy. Watch one, then try the quick check.
      </PageTitle>

      {cartoon && (
        <div ref={playerRef} className="scroll-mt-24">
          <Player key={cartoon.id} cartoon={cartoon} onWatched={() => setWatched(markWatched(cartoon.id))} />
          {nextUp && (
            <div className="mt-4 flex justify-end">
              <button type="button" className="btn btn-sun" onClick={() => open(nextUp.id)}>
                Next: {nextUp.title} <Icon name="play" size={20} />
              </button>
            </div>
          )}
        </div>
      )}

      <section aria-labelledby="all-h">
        <h2 id="all-h" className="mb-3 text-2xl font-bold">{cartoon ? "More cartoons" : "Pick a cartoon"}</h2>
        <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {CARTOONS.map((c) => (
            <li key={c.id}>
              <button type="button" onClick={() => open(c.id)} aria-current={c.id === id ? "true" : undefined}
                className={`card group block w-full overflow-hidden text-left ${c.id === id ? "ring-4 ring-sun-500" : ""}`}>
                <span className="relative block aspect-video bg-paper-deep">
                  <img src={`/watch/${c.id}.jpg`} alt="" width={640} height={360} loading="lazy" className="h-full w-full object-cover transition-transform group-hover:scale-[1.03]" />
                  <span className="absolute inset-0 grid place-items-center" aria-hidden="true">
                    <span className="grid h-14 w-14 place-items-center rounded-full border-2 border-ink bg-white/95 text-ink shadow-pop-sm transition-transform group-hover:scale-110"><Icon name="play" size={26} /></span>
                  </span>
                  <span className="absolute bottom-2 right-2 rounded-lg bg-ink/80 px-2 py-0.5 text-sm font-bold text-white">{formatDuration(c.duration)}</span>
                  {watched.includes(c.id) && <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-full border-2 border-ink bg-mint-500 px-2 py-0.5 text-sm font-bold text-ink"><Icon name="check" size={16} /> Watched</span>}
                </span>
                <span className="block p-4">
                  <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-extrabold uppercase tracking-wide text-white ${c.color}`}>{c.emoji} {c.skill}</span>
                  <span className="mt-1.5 block font-display text-xl font-bold leading-tight">{c.title}</span>
                  <span className="mt-1 block text-ink-soft">{c.blurb}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      </section>

      <p className="text-sm text-ink-mute">For grown-ups: these cartoons are made by Avianaa with original drawings and computer voices. They are a friendly start, not a replacement for your family's own rules or a professional's advice.</p>
    </div>
  );
}

function Player({ cartoon, onWatched }: { cartoon: Cartoon; onWatched: () => void }) {
  const stopTimer = useRef<(() => void) | null>(null);
  const started = useRef(false);
  const [ended, setEnded] = useState(false);
  const checkRef = useRef<HTMLElement>(null);
  useEffect(() => () => stopTimer.current?.(), []);

  return (
    <article aria-labelledby="now-h" className="card overflow-hidden">
      <video
        className="aspect-video w-full bg-ink"
        controls playsInline preload="metadata"
        poster={`/watch/${cartoon.id}.jpg`}
        aria-label={`${cartoon.title} cartoon`}
        onPlay={() => {
          if (!started.current) { started.current = true; track("cartoon_play", { cartoon: cartoon.id }); }
          stopTimer.current?.();
          stopTimer.current = timer("cartoon_time", { cartoon: cartoon.id });
        }}
        onPause={() => stopTimer.current?.()}
        onEnded={() => {
          stopTimer.current?.();
          setEnded(true);
          onWatched();
          track("cartoon_done", { cartoon: cartoon.id });
          checkRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
        }}
      >
        <source src={`/watch/${cartoon.id}.mp4`} type="video/mp4" />
        <track kind="captions" src={`/watch/${cartoon.id}.vtt`} srcLang="en" label="English" default />
      </video>
      <div className="grid gap-6 p-5 sm:p-6 lg:grid-cols-[1fr_1.2fr]">
        <div>
          <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-extrabold uppercase tracking-wide text-white ${cartoon.color}`}>{cartoon.emoji} {cartoon.skill}</span>
          <h2 id="now-h" className="mt-1.5 text-3xl font-bold">{cartoon.title}</h2>
          <p className="mt-1 text-ink-soft">{cartoon.blurb}</p>
          <h3 className="mt-4 font-display text-lg font-bold">The steps</h3>
          <ol className="mt-2 space-y-2">
            {cartoon.steps.map((s, i) => (
              <li key={s} className="flex items-center gap-3">
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full border-2 border-ink bg-sun-500 font-display font-bold">{i + 1}</span>
                <span className="font-semibold">{s}</span>
              </li>
            ))}
          </ol>
          <div className="mt-5 rounded-2xl border-2 border-ink bg-mint-100 p-4">
            <p className="font-display text-lg font-bold">🌟 Try it today</p>
            <p className="mt-1">{cartoon.tryIt}</p>
          </div>
        </div>
        <section ref={checkRef} aria-labelledby="check-h" className="scroll-mt-24">
          <h3 id="check-h" className="font-display text-2xl font-bold">Quick check</h3>
          <p className="text-ink-soft">{ended ? "Great watching! What do you remember?" : "Watch the cartoon, then see what you remember."}</p>
          <Quiz cartoon={cartoon} />
        </section>
      </div>
    </article>
  );
}

function Quiz({ cartoon }: { cartoon: Cartoon }) {
  const [picks, setPicks] = useState<(number | null)[]>(() => cartoon.quiz.map(() => null));
  const done = picks.every((p) => p !== null);
  const score = picks.filter((p, i) => p === cartoon.quiz[i].answer).length;
  const sent = useRef(false);
  useEffect(() => {
    if (done && !sent.current) { sent.current = true; track("cartoon_quiz", { cartoon: cartoon.id, score, of: cartoon.quiz.length }); }
  }, [done, score, cartoon]);

  return (
    <div className="mt-3 space-y-4">
      {cartoon.quiz.map((q, qi) => {
        const pick = picks[qi];
        return (
          <fieldset key={q.q} className="rounded-2xl border-2 border-paper-line p-4">
            <legend className="px-1 font-display text-lg font-bold">{qi + 1}. {q.q}</legend>
            <div className="mt-1 grid gap-2">
              {q.options.map((o, oi) => {
                const chosen = pick === oi;
                const right = pick !== null && oi === q.answer;
                return (
                  <button key={o} type="button" disabled={pick !== null} aria-pressed={chosen}
                    onClick={() => setPicks((p) => p.map((v, k) => (k === qi ? oi : v)))}
                    className={`flex min-h-12 items-center gap-2 rounded-xl border-2 px-4 py-2 text-left font-semibold transition-colors ${right ? "border-ink bg-mint-200" : chosen ? "border-ink bg-coral-100" : "border-paper-line bg-white hover:border-ink"} disabled:cursor-default`}>
                    {right && <Icon name="check" size={18} />}{chosen && !right && <Icon name="x" size={18} />}
                    <span>{o}</span>
                  </button>
                );
              })}
            </div>
            {pick !== null && (
              <p role="status" className="mt-2 font-semibold">
                {pick === q.answer ? "Yes! " : "Good try. "}<span className="font-normal">{q.why}</span>
              </p>
            )}
          </fieldset>
        );
      })}
      {done && (
        <div role="status" className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-ink bg-sun-100 p-4">
          <p className="font-display text-xl font-bold">{score === cartoon.quiz.length ? "🏆 All right! Super learner!" : `⭐ You got ${score} of ${cartoon.quiz.length}.`}</p>
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => { sent.current = false; setPicks(cartoon.quiz.map(() => null)); }}>Try again</button>
        </div>
      )}
    </div>
  );
}
