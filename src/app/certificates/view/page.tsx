"use client";

import { Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { getSubject } from "@/content/catalog";
import { getCertificate } from "@/lib/db";
import { downloadJson } from "@/lib/backup";
import { Quizzy, Wordmark } from "@/components/Brand";
import { Icon } from "@/components/Icon";
import { ErrorNote, Loading, useAsync } from "@/components/ui";

function CertificateView() {
  const id = useSearchParams().get("id") ?? "";
  const { data: cert, loading, error } = useAsync(async () => {
    const c = await getCertificate(id);
    if (!c) throw new Error("We couldn't find that certificate on this device.");
    return c;
  }, [id]);
  if (loading) return <Loading />;
  if (error || !cert) return <ErrorNote error={error} />;
  const subject = getSubject(cert.subject)!;
  const date = new Date(cert.completedAt).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" });

  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <div className="no-print flex flex-wrap items-center gap-2">
        <Link href="/progress/#certificates" className="mr-auto inline-flex min-h-11 items-center gap-1 font-bold text-ink-soft hover:text-ink"><Icon name="arrowLeft" size={18} /> My Certificates</Link>
        <button className="btn btn-primary btn-sm" onClick={() => window.print()}><Icon name="print" size={18} /> Print or save as PDF</button>
        <button className="btn btn-ghost btn-sm" onClick={() => downloadJson(`${cert.id}.json`, { ...cert, subjectName: subject.name, note: "Avianaa learning achievement certificate — not an official school record." })}><Icon name="download" size={18} /> Export info</button>
      </div>

      <div className="certificate relative mx-auto aspect-[1.414/1] w-full overflow-hidden rounded-[1.5rem] border-[6px] border-ink bg-white p-[3%] print:rounded-none">
        <div className="relative flex h-full flex-col items-center justify-between rounded-2xl border-[3px] border-dashed border-grape-500 bg-paper px-[5%] py-[3%] text-center">
          <svg aria-hidden="true" className="absolute inset-0 h-full w-full" preserveAspectRatio="none" viewBox="0 0 100 70">
            {[[5, 6], [95, 7], [4, 36], [96, 38], [17, 22], [83, 24]].map(([x, y], i) => (
              <path key={i} transform={`translate(${x},${y}) scale(.18)`} d="m0-10 3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1Z" fill={i % 2 ? "#FFC43D" : "#D4C4FF"} />
            ))}
          </svg>
          <div className="relative flex items-center gap-2">
            <Wordmark className="h-[clamp(1.6rem,4.5vw,2.8rem)] w-auto text-[#111111]" title="Avianaa" />
          </div>
          <p className="relative font-display text-[clamp(1.4rem,4.4vw,3rem)] font-bold uppercase leading-none tracking-wide text-grape-700">Certificate of Achievement</p>
          <p className="relative text-[clamp(.8rem,1.8vw,1.1rem)] font-bold text-ink-soft">This certificate is awarded to</p>
          <p className="relative border-b-4 border-sun-500 px-6 font-display text-[clamp(1.6rem,5vw,3.4rem)] font-bold leading-tight">{cert.displayName}</p>
          <p className="relative text-[clamp(.8rem,1.8vw,1.1rem)] font-bold text-ink-soft">for successfully completing</p>
          <p className="relative font-display text-[clamp(1.1rem,3.2vw,2.2rem)] font-bold uppercase">Level {cert.level} — Grade {cert.grade} {subject.name}</p>
          <div className="relative grid w-full grid-cols-3 items-end gap-2 text-[clamp(.65rem,1.5vw,.95rem)]">
            <div className="text-left"><p className="font-bold text-ink-mute">Assessment score</p><p className="font-display text-[1.4em] font-bold">{Math.round(cert.scorePercent)}%</p></div>
            <div className="flex justify-center"><Quizzy mood="cheer" size={90} /></div>
            <div className="text-right"><p className="font-bold text-ink-mute">Completion date</p><p className="font-display text-[1.2em] font-bold">{date}</p></div>
          </div>
          <p className="relative text-[clamp(.55rem,1.2vw,.8rem)] text-ink-mute">Certificate ID: <strong>{cert.id}</strong> · An Avianaa learning achievement certificate. Not an official school transcript, accredited qualification or grade placement.</p>
        </div>
      </div>
      <p className="no-print text-center text-sm text-ink-mute">Tip: in the print window, choose &ldquo;Save as PDF&rdquo; and landscape layout.</p>
      <style>{`@media print { @page { size: landscape; margin: 8mm; } header, footer, nav { display: none !important; } main { padding: 0 !important; } .certificate { break-inside: avoid; } }`}</style>
    </div>
  );
}

export default function Page() {
  return <Suspense fallback={<Loading />}><CertificateView /></Suspense>;
}
