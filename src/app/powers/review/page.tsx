"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { castOf, getPower } from "@/content/powers";
import { getPowerProgress, putPowerProgress } from "@/lib/db";
import { bossScore, reviewAvailable, tierOf } from "@/lib/powers";
import { BadgeCelebration, ChoiceRunner } from "@/components/PowerChallenge";
import { BadgeRosette } from "@/components/academy";
import { Quizzy } from "@/components/Brand";
import { ErrorNote, Loading, useAsync } from "@/components/ui";

function Review() {
  const id = useSearchParams().get("id") ?? "";
  const power = getPower(id);
  const { data: prog, loading, reload } = useAsync(() => getPowerProgress(id), [id]);
  const [result, setResult] = useState<ReturnType<typeof bossScore> | null>(null);
  const [run, setRun] = useState(0);
  const [gold, setGold] = useState(false);
  if (!power) return <ErrorNote error={new Error("We couldn't find that power.")} />;
  if (loading) return <Loading />;
  const { hero, mentor } = castOf(power);

  if (!result && !reviewAvailable(prog ?? undefined)) {
    return (
      <div className="mx-auto flex max-w-lg flex-col items-center gap-4 py-10 text-center">
        <BadgeRosette name={power.badge} tier={tierOf(prog ?? undefined)} size={110} />
        <h1 className="text-3xl font-bold">Power-Up review</h1>
        <p className="text-lg text-ink-soft">{prog?.reviewPassedAt ? "You already passed this review — amazing memory!" : tierOf(prog ?? undefined) === "silver" ? "Your review opens tomorrow. Remembering on a new day is what makes a skill stick!" : "Win the Boss Challenge first, then come back on another day."}</p>
        <Link className="btn btn-primary" href={`/powers/play/?id=${power.id}`}>Open {power.title}</Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      {gold && <BadgeCelebration badge={power.badge} tier="gold" onClose={() => setGold(false)} />}
      <header className="flex items-center gap-4">
        <Quizzy mood="think" size={80} />
        <div><p className="eyebrow">Power-Up review</p><h1 className="text-3xl font-bold">{power.title}</h1><p className="text-ink-soft">Do you still remember? Get 3 of 4 right on your first try.</p></div>
      </header>
      <section className="card p-4 sm:p-6">
        {!result ? (
          <ChoiceRunner key={run} questions={power.check} hero={hero} mentor={mentor} label={(i, n) => `Review ${i + 1} of ${n}`} onFinish={async (ft) => {
            const r = bossScore(ft);
            setResult(r);
            if (r.passed && prog) {
              const next = { ...prog, reviewPassedAt: Date.now() };
              await putPowerProgress(next);
              if (tierOf(next) === "gold") setGold(true);
              reload();
            }
          }} />
        ) : (
          <div className="flex flex-col items-center gap-3 text-center" role="status">
            <h2 className="text-3xl font-bold">{result.passed ? "Power-Up complete!" : "Almost!"}</h2>
            <p className="text-lg text-ink-soft">{result.score} of 4 first try. {result.passed ? (prog?.missionDoneAt ? "Gold badge earned!" : "Do your real-life mission to turn it gold.") : "Give it another go."}</p>
            <div className="flex flex-wrap justify-center gap-2">
              {!result.passed && <button className="btn btn-primary" onClick={() => { setResult(null); setRun(run + 1); }}>Try again</button>}
              <Link className="btn btn-ghost" href={`/powers/play/?id=${power.id}`}>Back to {power.title}</Link>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}

export default function Page() {
  return <Suspense fallback={<Loading />}><Review /></Suspense>;
}
