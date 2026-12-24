"use client";

import Link from "next/link";
import { POWERS } from "@/content/powers";
import { getProfile, listPowerProgress } from "@/lib/db";
import { isChampion, points, rankFor, tierOf } from "@/lib/powers";
import { Quizzy } from "@/components/Brand";
import { Certificate } from "@/components/Certificate";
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
      <Certificate
        color="berry"
        heading="Superpower Champion"
        awardedLine="This certificate is proudly given to"
        name={data.profile.displayName.trim() || "Quest Explorer"}
        forLine="for earning every badge in"
        title="Superpower Academy"
        summary="Learned to name feelings, stay calm, be kind, make friends and stand up for others. Practised staying safe, never giving up, making smart choices, saving and spending wisely, and leading with a big heart!"
        left={{ label: "Badges", value: `${POWERS.length} earned · ${golds} gold` }}
        right={{ label: `Rank · Date`, value: `${rank.name} · ${new Date(lastDate || Date.now()).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}` }}
        seal={{ ring: "SUPERPOWER", center: "CHAMPION" }}
        footer="Avianaa Superpower Academy • a learning celebration, not an official record."
      />
      <style>{`@media print { @page { size: landscape; margin: 8mm; } header, footer, nav { display: none !important; } main { padding: 0 !important; } }`}</style>
    </div>
  );
}
