"use client";

import { Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { getSubject } from "@/content/catalog";
import { getCertificate } from "@/lib/db";
import { downloadJson } from "@/lib/backup";
import { Certificate } from "@/components/Certificate";
import { certificateSummary } from "@/content/certificates";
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

      <Certificate
        color={subject.color}
        heading="Certificate of Achievement"
        awardedLine="This certificate is proudly awarded to"
        name={cert.displayName}
        forLine="for successfully completing"
        title={`${subject.name} · Level ${cert.level}`}
        summary={certificateSummary(cert.subject, cert.grade)}
        left={{ label: "Assessment score", value: `${Math.round(cert.scorePercent)}%` }}
        right={{ label: "Completion date", value: date }}
        seal={{ ring: "AVIANAA", center: `LEVEL ${cert.level}`, sub: subject.shortName.toUpperCase() }}
        footer="Avianaa • a learning celebration, not an official record."
        certificateId={cert.id}
      />
      <p className="no-print text-center text-sm text-ink-mute">Tip: in the print window, choose &ldquo;Save as PDF&rdquo; and landscape layout.</p>
      <style>{`@media print { @page { size: landscape; margin: 8mm; } header, footer, nav { display: none !important; } main { padding: 0 !important; } .certificate { break-inside: avoid; } }`}</style>
    </div>
  );
}

export default function Page() {
  return <Suspense fallback={<Loading />}><CertificateView /></Suspense>;
}
