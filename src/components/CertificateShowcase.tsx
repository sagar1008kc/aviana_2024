import Link from "next/link";
import { Certificate, type CertificateProps } from "@/components/Certificate";
import { Icon } from "@/components/Icon";
import { certificateSummary } from "@/content/certificates";
import { POWERS } from "@/content/powers";

const POWERS_COUNT = POWERS.length;

/** Sample certificates made out to "Your Name", to show children what they can earn. */
type Kind = "quest" | "powers" | "little";
const CTAS: Record<Kind, { label: string; href: string }> = {
  quest: { label: "Take a level test", href: "/quest/" },
  powers: { label: "Start earning badges", href: "/powers/" },
  little: { label: "Play Little Learners", href: "/little-learners/" },
};

const DEMOS: Record<Kind, CertificateProps> = {
  quest: {
    color: "grape",
    heading: "Certificate of Achievement",
    awardedLine: "This certificate is proudly awarded to",
    name: "Your Name",
    forLine: "for successfully completing",
    title: "Mathematics · Level 1",
    summary: certificateSummary("math", 1),
    left: { label: "Assessment score", value: "Your score" },
    right: { label: "Completion date", value: "Today!" },
    seal: { ring: "AVIANAA", center: "LEVEL 1", sub: "MATH" },
    footer: "Avianaa • a learning celebration, not an official record.",
  },
  powers: {
    color: "berry",
    heading: "Superpower Champion",
    awardedLine: "This certificate is proudly given to",
    name: "Your Name",
    forLine: "for earning every badge in",
    title: "Superpower Academy",
    summary: "Learned to name feelings, stay calm, be kind, make friends and stand up for others. Practised staying safe, never giving up, making smart choices, saving and spending wisely, and leading with a big heart!",
    left: { label: "Badges", value: "18 earned" },
    right: { label: "Rank · Date", value: "Legend · Today!" },
    seal: { ring: "SUPERPOWER", center: "CHAMPION" },
    footer: "Avianaa Superpower Academy • a learning celebration, not an official record.",
  },
  little: {
    color: "leaf",
    heading: "Little Learners Award",
    awardedLine: "This award is proudly given to",
    name: "Your Name",
    forLine: "for finishing Level 2 of",
    title: "🍎 Apple Orchard",
    summary: "Counted apples into the basket, said how many there are, and added a few more or took some away.",
    left: { label: "Levels played", value: "2 levels" },
    right: { label: "Award date", value: "Today!" },
    seal: { ring: "LITTLE LEARNERS", center: "LEVEL 2", sub: "APPLES" },
    footer: "Avianaa Little Learners • a learning celebration, not an official record.",
  },
};

/** A certificate in a gold picture frame with a "SAMPLE" ribbon. */
export function FramedDemo({ kind, tilt = 0, ribbon = true }: { kind: Kind; tilt?: number; ribbon?: boolean }) {
  const cert = DEMOS[kind];
  return (
    <figure className="relative" style={{ transform: `rotate(${tilt}deg)` }}>
      <div className="rounded-[1.4rem] border-[3px] border-ink p-2 shadow-pop sm:p-3" style={{ background: "linear-gradient(135deg, #FFE38A, #FFC43D 30%, #D99A0B 55%, #FFE38A 80%, #FFC43D)" }}>
        <div className="rounded-xl border-2 border-[#8A5C00] bg-white p-1">
          <div aria-hidden="true" className="pointer-events-none select-none"><Certificate {...cert} /></div>
        </div>
      </div>
      {ribbon && <span className="absolute -right-2 -top-3 rotate-6 rounded-full border-2 border-ink bg-coral-700 px-3 py-1 font-display text-sm font-bold text-white shadow-pop-sm">SAMPLE</span>}
      <figcaption className="sr-only">Sample {kind === "quest" ? "Level 1 Mathematics certificate" : kind === "powers" ? "Superpower Champion certificate" : "Little Learners award"} made out to &ldquo;Your Name&rdquo;.</figcaption>
    </figure>
  );
}

/** Text on one side and three small sample certificates fanned out like cards: for the home page. */
function CompactShowcase({ className }: { className: string }) {
  const fan: Kind[] = ["quest", "little", "powers"];
  return (
    <section aria-labelledby="certify-h" className={`card relative overflow-hidden bg-gradient-to-br from-sun-100 via-white to-grape-50 p-5 sm:p-7 ${className}`}>
      <span aria-hidden="true" className="pointer-events-none absolute -left-10 -top-10 h-40 w-40 rounded-full bg-sun-200/70" />
      <div className="relative grid items-center gap-6 lg:grid-cols-[1fr_1.3fr]">
        <div>
          <p className="font-display text-sm font-bold tracking-wide text-grape-700">🏅 YOUR NAME COULD BE HERE</p>
          <h2 id="certify-h" className="mt-1 text-balance text-3xl font-bold">Certify today with Avianaa!</h2>
          <p className="mt-2 font-semibold text-ink-soft">Finish Little Learners levels, pass a Quest level test or collect all {POWERS_COUNT} Superpower badges to earn a certificate with your name on it. Print it and show everyone!</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <a href={CTAS.little.href} className="btn btn-sm btn-mint">{CTAS.little.label}</a>
            <Link href={CTAS.quest.href} className="btn btn-sm btn-primary">{CTAS.quest.label}</Link>
            <Link href={CTAS.powers.href} className="btn btn-sm btn-sun">{CTAS.powers.label}</Link>
          </div>
        </div>
        <div className="flex justify-center px-1 pb-2 pt-4">
          {fan.map((k, i) => (
            <div key={k} className={`w-[40%] shrink-0 ${i ? "-ml-[10%]" : ""}`} style={{ zIndex: i === 1 ? 3 : 1, transform: `translateY(${i === 1 ? -6 : 8}px)` }}>
              <FramedDemo kind={k} tilt={[-7, 0, 7][i]} ribbon={i === 1} />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export function CertificateShowcase({ kinds = ["quest", "powers"], className = "", compact = false }: { kinds?: Kind[]; className?: string; compact?: boolean }) {
  if (compact) return <CompactShowcase className={className} />;
  const both = kinds.length > 1;
  return (
    <section aria-labelledby="certify-h" className={`card relative overflow-hidden bg-gradient-to-br from-sun-100 via-white to-grape-50 p-5 sm:p-8 ${className}`}>
      <span aria-hidden="true" className="pointer-events-none absolute -left-10 -top-10 h-40 w-40 rounded-full bg-sun-200/70" />
      <span aria-hidden="true" className="pointer-events-none absolute -bottom-12 -right-12 h-48 w-48 rounded-full bg-grape-100/70" />
      <div className={`relative grid items-center gap-6 ${both ? "" : "lg:grid-cols-[1fr_1.4fr]"}`}>
        <div className={both ? "text-center" : ""}>
          <p className="font-display text-sm font-bold tracking-wide text-grape-700">🏅 YOUR NAME COULD BE HERE</p>
          <h2 id="certify-h" className="mt-1 text-balance text-3xl font-bold sm:text-4xl">Certify today with Avianaa!</h2>
          <p className={`mt-2 text-lg font-semibold text-ink-soft ${both ? "mx-auto max-w-2xl" : ""}`}>
            {kinds.includes("quest") && "Pass a level test to earn a certificate with your name, your score and what you learned. "}
            {kinds.includes("powers") && `Earn all ${POWERS_COUNT} Superpower badges to become a Champion. `}
            {kinds.includes("little") && "Finish two levels of a Little Learners game to earn an award. "}
            Print it, hang it up and show everyone!
          </p>
          <div className={`mt-4 flex flex-wrap gap-2 ${both ? "justify-center" : ""}`}>
            {kinds.map((k, i) => (
              <Link key={k} href={CTAS[k].href} className={`btn btn-sm ${i === 0 ? "btn-primary" : "btn-sun"}`}>{CTAS[k].label} <Icon name="arrowRight" size={18} /></Link>
            ))}
          </div>
        </div>
        <div className={`grid gap-8 px-1 ${both ? "md:grid-cols-2" : ""}`}>
          {kinds.map((k, i) => <FramedDemo key={k} kind={k} tilt={both ? (i ? 1.2 : -1.2) : -1} />)}
        </div>
      </div>
    </section>
  );
}
