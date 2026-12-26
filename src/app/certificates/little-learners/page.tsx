"use client";

import { useEffect, useState } from "react";
import { Certificate, type CertificateProps } from "@/components/Certificate";
import { FramedDemo } from "@/components/CertificateShowcase";
import { Icon } from "@/components/Icon";
import { Loading } from "@/components/ui";
import { getProfile } from "@/lib/db";
import { AWARD_LEVELS, LL_AGE_LABEL, llAwards, readLLSave, type LLAward, type LLSave } from "@/content/little-awards";

const fmt = (t: number) => new Date(t).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" });

function littleAwardProps(a: LLAward, name: string): CertificateProps {
  return {
    color: "leaf",
    heading: "Little Learners Award",
    awardedLine: "This award is proudly given to",
    name: name || "Little Explorer",
    forLine: `for finishing Level ${a.win.top} of`,
    title: `${a.game.emoji} ${a.game.name}`,
    summary: a.game.learned[a.age],
    left: { label: "Levels played", value: `${a.win.count} level${a.win.count === 1 ? "" : "s"}` },
    right: { label: "Award date", value: fmt(a.win.at ?? Date.now()) },
    seal: { ring: "LITTLE LEARNERS", center: `LEVEL ${a.win.top}`, sub: a.game.short },
    footer: "Avianaa Little Learners • a learning celebration, not an official record.",
  };
}

export default function LittleLearnersAwards() {
  const [data, setData] = useState<{ save: LLSave; name: string } | null>(null);
  const [pick, setPick] = useState(0);
  const [name, setName] = useState("");

  useEffect(() => {
    const save = readLLSave();
    // Big explorers type their name in the game; otherwise use the Avianaa profile name, if any.
    getProfile()
      .then((p) => p.displayName.trim())
      .catch(() => "")
      .then((profileName) => {
        const n = (save.age === "big" && save.player?.name.trim()) || profileName;
        setName(n);
        setData({ save, name: n });
      });
  }, []);

  if (!data) return <Loading />;
  const awards = llAwards(data.save);
  const earned = awards.filter((a) => a.earned);
  const locked = awards.filter((a) => !a.earned);
  const current = earned[Math.min(pick, earned.length - 1)];

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="no-print flex flex-wrap items-center gap-2">
        <a href="/little-learners/" className="mr-auto inline-flex min-h-11 items-center gap-1 font-bold text-ink-soft hover:text-ink"><Icon name="arrowLeft" size={18} /> Little Learners</a>
        {current && <button className="btn btn-primary btn-sm" onClick={() => window.print()}><Icon name="print" size={18} /> Print or save as PDF</button>}
      </div>

      <header className="no-print text-center">
        <p className="font-display text-sm font-bold tracking-wide text-leaf-700">🏅 LITTLE LEARNERS AWARDS</p>
        <h1 className="mt-1 text-balance text-4xl font-bold">{earned.length ? `You earned ${earned.length} award${earned.length === 1 ? "" : "s"}!` : "Certify today with Avianaa!"}</h1>
        <p className="mx-auto mt-2 max-w-2xl text-lg font-semibold text-ink-soft">
          Finish {AWARD_LEVELS} levels of any Little Learners game to earn a printable award with your name on it.
        </p>
      </header>

      {current ? (
        <>
          {earned.length > 1 && (
            <div className="no-print flex flex-wrap justify-center gap-2" role="tablist" aria-label="Choose an award">
              {earned.map((a, i) => (
                <button key={`${a.game.id}:${a.age}`} role="tab" aria-selected={a === current} onClick={() => setPick(i)}
                  className={`inline-flex min-h-11 items-center gap-2 rounded-full border-2 px-4 font-bold ${a === current ? "border-ink bg-leaf-100 text-ink shadow-pop-sm" : "border-paper-line bg-white text-ink-soft hover:border-ink"}`}>
                  <span aria-hidden="true">{a.game.emoji}</span> {a.game.name}{data.save.wins && Object.keys(data.save.wins).some((k) => !k.endsWith(`:${a.age}`)) ? ` · ${a.age === "big" ? "Big" : "Little"}` : ""}
                </button>
              ))}
            </div>
          )}
          <label className="no-print mx-auto flex max-w-md flex-col gap-1 text-center font-bold text-ink-soft">
            Name on the award (grown-ups can change it; it is not saved)
            <input value={name} onChange={(e) => setName(e.target.value.slice(0, 24))} placeholder="Little Explorer" className="min-h-11 rounded-xl border-2 border-ink bg-white px-3 text-center text-lg text-ink" />
          </label>
          <Certificate {...littleAwardProps(current, name.trim())} />
          <p className="no-print text-center text-sm text-ink-mute">Tip: in the print window, choose &ldquo;Save as PDF&rdquo; and landscape layout.</p>
        </>
      ) : (
        <div className="no-print mx-auto max-w-2xl"><FramedDemo kind="little" tilt={-1} /></div>
      )}

      {locked.length > 0 && (
        <section className="no-print card-flat p-5" aria-labelledby="next-awards-h">
          <h2 id="next-awards-h" className="text-xl font-bold">{earned.length ? "More awards to earn" : "Awards to earn"}</h2>
          <ul className="mt-3 grid gap-2 sm:grid-cols-2">
            {locked.map((a) => (
              <li key={`${a.game.id}:${a.age}`} className="flex items-center gap-3 rounded-2xl border-2 border-paper-line bg-white p-3">
                <span aria-hidden="true" className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-leaf-50 text-2xl">{a.game.emoji}</span>
                <div className="min-w-0 flex-1">
                  <p className="font-bold">{a.game.name} <span className="text-sm font-semibold text-ink-mute">· {LL_AGE_LABEL[a.age]}</span></p>
                  <div className="mt-1 h-2.5 overflow-hidden rounded-full bg-paper-line" role="progressbar" aria-label={`${a.game.name} levels finished`} aria-valuemin={0} aria-valuemax={AWARD_LEVELS} aria-valuenow={a.win.count}>
                    <div className="h-full rounded-full bg-leaf-500" style={{ width: `${(a.win.count / AWARD_LEVELS) * 100}%` }} />
                  </div>
                  <p className="mt-1 text-sm font-semibold text-ink-soft">{a.win.count} of {AWARD_LEVELS} levels finished</p>
                </div>
              </li>
            ))}
          </ul>
          <div className="mt-4 text-center"><a href="/little-learners/" className="btn btn-sun btn-sm">Play Little Learners <Icon name="arrowRight" size={18} /></a></div>
        </section>
      )}
      <style>{`@media print { @page { size: landscape; margin: 8mm; } header, footer, nav { display: none !important; } main { padding: 0 !important; } }`}</style>
    </div>
  );
}
