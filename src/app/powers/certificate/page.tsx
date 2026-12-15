"use client";

import Link from "next/link";
import { POWERS } from "@/content/powers";
import { getProfile, listPowerProgress } from "@/lib/db";
import { isChampion, points, rankFor, tierOf } from "@/lib/powers";
import { Quizzy, Wordmark } from "@/components/Brand";
import { BadgeRosette } from "@/components/academy";
import { Icon } from "@/components/Icon";
import { ErrorNote, Loading, ProgressBar, useAsync } from "@/components/ui";

export default function ChampionCertificate() {
  const { data, loading, error } = useAsync(async () => ({ progress: await listPowerProgress(), profile: await getProfile() }), []);
  if (loading) return <Loading />;
  if (error || !data) return <ErrorNote error={error} />;
  const map = new Map(data.progress.map((p) => [p.id, p]));
  const silverPlus = POWERS.filter((p) => ["silver", "gold"].includes(tierOf(map.get(p.id))));
  const golds = POWERS.filter((p) => tierOf(map.get(p.id)) === "gold").length;
  const champion = isChampion(data.progress);
  const rank = rankFor(points(data.progress));
  const lastDate = Math.max(0, ...data.progress.map((p) => p.bossPassedAt ?? 0));

  if (!champion) {
    return (
      <div className="mx-auto max-w-2xl space-y-5 text-center">
        <Quizzy mood="wave" size={110} className="mx-auto" />
        <h1 className="text-4xl font-bold">Superpower Champion</h1>
        <p className="text-lg text-ink-soft">Get all {POWERS.length} badges to <strong>silver or gold</strong> to unlock your printable Champion certificate.</p>
        <ProgressBar value={silverPlus.length} max={POWERS.length} label="Badges at silver or better" color="bg-sun-500" />
        <p className="font-bold">{silverPlus.length} of {POWERS.length} done</p>
        <div className="flex flex-wrap justify-center gap-1">{POWERS.map((p) => <BadgeRosette key={p.id} name={p.badge} tier={tierOf(map.get(p.id))} size={64} />)}</div>
        <Link className="btn btn-primary" href="/powers/">Keep earning badges</Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <div className="no-print flex flex-wrap items-center gap-2">
        <Link href="/powers/" className="mr-auto inline-flex min-h-11 items-center gap-1 font-bold text-ink-soft hover:text-ink"><Icon name="arrowLeft" size={18} /> Superpower Academy</Link>
        <button className="btn btn-primary btn-sm" onClick={() => window.print()}><Icon name="print" size={18} /> Print or save as PDF</button>
      </div>
      <div className="mx-auto aspect-[1.414/1] w-full overflow-hidden rounded-[1.5rem] border-[6px] border-ink bg-white p-[3%] print:rounded-none">
        <div className="flex h-full flex-col items-center justify-between rounded-2xl border-[3px] border-dashed border-berry-500 bg-berry-50 px-[5%] py-[3%] text-center">
          <Wordmark className="h-[clamp(1.5rem,4vw,2.6rem)] w-auto text-[#111111]" />
          <p className="font-display text-[clamp(1.4rem,4.4vw,3rem)] font-bold uppercase leading-none text-berry-700">Superpower Champion</p>
          <p className="text-[clamp(.8rem,1.8vw,1.1rem)] font-bold text-ink-soft">This certificate is proudly given to</p>
          <p className="border-b-4 border-sun-500 px-6 font-display text-[clamp(1.6rem,5vw,3.4rem)] font-bold leading-tight">{data.profile.displayName.trim() || "Quest Explorer"}</p>
          <p className="max-w-[80%] text-[clamp(.75rem,1.7vw,1.05rem)] font-bold text-ink-soft">for learning to name feelings, stay calm, be kind, make friends, stand up for others, stay safe, keep trying, make smart choices, save and spend wisely, and lead with a big heart!</p>
          <div className="grid w-full grid-cols-3 items-end text-[clamp(.65rem,1.5vw,.95rem)]">
            <div className="text-left"><p className="font-bold text-ink-mute">Badges</p><p className="font-display text-[1.3em] font-bold">{POWERS.length} earned · {golds} gold</p></div>
            <div className="flex justify-center"><Quizzy mood="cheer" size={86} /></div>
            <div className="text-right"><p className="font-bold text-ink-mute">Rank · Date</p><p className="font-display text-[1.2em] font-bold">{rank.name} · {new Date(lastDate || Date.now()).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}</p></div>
          </div>
          <p className="text-[clamp(.55rem,1.2vw,.8rem)] text-ink-mute">Avianaa Superpower Academy · a learning celebration, not an official school record.</p>
        </div>
      </div>
      <style>{`@media print { @page { size: landscape; margin: 8mm; } header, footer, nav { display: none !important; } main { padding: 0 !important; } }`}</style>
    </div>
  );
}
