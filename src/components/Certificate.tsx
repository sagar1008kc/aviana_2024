import { useId, type ReactNode } from "react";
import { Quizzy, Wordmark } from "@/components/Brand";

/**
 * One certificate design for every award: a landscape page in the subject's
 * colours with a golden seal. Every size is in container-width units (cqw), so
 * the whole page scales together and looks the same on a phone, a laptop and
 * on paper (nothing gets cut off on small screens).
 */

/** Colours per palette name (matches tailwind.config.ts): tint, soft, main, deep. */
const THEMES: Record<string, { tint: string; soft: string; main: string; deep: string }> = {
  grape: { tint: "#F5F1FF", soft: "#D4C4FF", main: "#6534D9", deep: "#4F22B8" },
  coral: { tint: "#FFF4F2", soft: "#FFC2B7", main: "#D63F2B", deep: "#A82E1E" },
  mint: { tint: "#EDFDF7", soft: "#99EDD2", main: "#0B8A6C", deep: "#086B54" },
  sky: { tint: "#F0F8FF", soft: "#B3DCFF", main: "#0B72BF", deep: "#095A96" },
  berry: { tint: "#FFF0F7", soft: "#F8B8D7", main: "#B8237A", deep: "#901A5F" },
  leaf: { tint: "#F1FBF0", soft: "#B5E6AD", main: "#2E7F28", deep: "#22621E" },
  ocean: { tint: "#EFF5FF", soft: "#B5CDFF", main: "#2554C7", deep: "#1C419C" },
  amber: { tint: "#FFF8ED", soft: "#FFD38F", main: "#B45309", deep: "#8C4006" },
  slate: { tint: "#F5F6FA", soft: "#CDD1E0", main: "#4E5878", deep: "#3B435D" },
  sun: { tint: "#FFFBEB", soft: "#FFE38A", main: "#B57A00", deep: "#8A5C00" },
};

/** A golden seal with ribbon tails in the subject colour. */
export function GoldenSeal({ ring, center, sub, ribbon, className = "" }: { ring: string; center: string; sub?: string; ribbon: string; className?: string }) {
  const id = useId().replace(/:/g, "");
  // A scalloped (wavy) edge: 32 points that alternate between two radii.
  const edge = Array.from({ length: 64 }, (_, i) => {
    const a = (i / 64) * Math.PI * 2;
    const r = i % 2 ? 46 : 50;
    return `${(60 + r * Math.sin(a)).toFixed(2)},${(56 - r * Math.cos(a)).toFixed(2)}`;
  }).join(" ");
  return (
    <svg viewBox="0 0 120 140" className={className} role="img" aria-label={`Golden seal: ${center}${sub ? ` ${sub}` : ""}`}>
      <defs>
        <linearGradient id={`g${id}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#FFE38A" />
          <stop offset=".45" stopColor="#FFC43D" />
          <stop offset="1" stopColor="#D99A0B" />
        </linearGradient>
        <path id={`p${id}`} d="M60 56 m-31 0 a31 31 0 1 1 62 0 a31 31 0 1 1 -62 0" />
      </defs>
      {/* ribbon tails */}
      <path d="M38 88 L26 134 L40 124 L50 136 L58 96 Z" fill={ribbon} stroke="#1D1640" strokeWidth="2" strokeLinejoin="round" />
      <path d="M82 88 L94 134 L80 124 L70 136 L62 96 Z" fill={ribbon} stroke="#1D1640" strokeWidth="2" strokeLinejoin="round" />
      {/* scalloped gold disc */}
      <polygon points={edge} fill={`url(#g${id})`} stroke="#1D1640" strokeWidth="2" strokeLinejoin="round" />
      <circle cx="60" cy="56" r="40" fill="none" stroke="#8A5C00" strokeWidth="1.5" />
      <circle cx="60" cy="56" r="24" fill="#FFF1C2" stroke="#8A5C00" strokeWidth="1.5" />
      <text fontFamily="Fredoka Variable, ui-rounded, sans-serif" fontWeight="700" fontSize="6.4" fill="#5C3D00">
        <textPath href={`#p${id}`} textLength="192" lengthAdjust="spacingAndGlyphs">{`${ring} ★ ${ring} ★ ${ring} ★ `}</textPath>
      </text>
      <text x="60" y={sub ? 55 : 61} textAnchor="middle" fontFamily="Fredoka Variable, ui-rounded, sans-serif" fontWeight="700" fontSize={center.length > 6 ? 9 : 15} fill="#1D1640">{center}</text>
      {sub && <text x="60" y="68" textAnchor="middle" fontFamily="Fredoka Variable, ui-rounded, sans-serif" fontWeight="700" fontSize="8" fill="#5C3D00">{sub}</text>}
    </svg>
  );
}

export interface CertificateProps {
  color: string;
  heading: string;
  awardedLine: string;
  name: string;
  forLine: string;
  title: string;
  summary: string;
  left: { label: string; value: string };
  right: { label: string; value: string };
  seal: { ring: string; center: string; sub?: string };
  footer: string;
  certificateId?: string;
  extra?: ReactNode;
}

export function Certificate(p: CertificateProps) {
  const t = THEMES[p.color] ?? THEMES.grape;
  return (
    <div className="certificate mx-auto w-full" style={{ containerType: "inline-size" }}>
      <div className="relative aspect-[1.414/1] w-full overflow-hidden rounded-[2cqw] border-ink bg-white print:rounded-none" style={{ borderWidth: "0.7cqw", padding: "1.6cqw", background: `linear-gradient(135deg, ${t.soft}, #FFFFFF 35%, #FFFFFF 65%, ${t.soft})` }}>
        {/* Inner frame: a double line in the subject colour with gold corners. */}
        <div className="relative flex h-full flex-col items-center text-center" style={{ border: `0.45cqw double ${t.main}`, borderRadius: "1.2cqw", background: t.tint, padding: "2.2cqw 6cqw 1.4cqw" }}>
          {[["left-[0.8cqw] top-[0.8cqw]", 0], ["right-[0.8cqw] top-[0.8cqw]", 90], ["right-[0.8cqw] bottom-[0.8cqw]", 180], ["left-[0.8cqw] bottom-[0.8cqw]", 270]].map(([pos, rot]) => (
            <svg key={String(rot)} aria-hidden="true" viewBox="0 0 40 40" className={`absolute ${pos}`} style={{ width: "5cqw", transform: `rotate(${rot}deg)` }}>
              <path d="M2 38V14A12 12 0 0 1 14 2h24" fill="none" stroke="#D99A0B" strokeWidth="3.5" strokeLinecap="round" />
              <path d="m14 8 2 4 4 .6-3 2.8.8 4.2-3.8-2-3.8 2 .8-4.2-3-2.8 4-.6Z" fill="#FFC43D" stroke="#8A5C00" strokeWidth="1" />
            </svg>
          ))}
          <div style={{ height: "3.4cqw" }}><Wordmark className="h-full w-auto text-[#111111]" title="Avianaa" /></div>
          <p className="whitespace-nowrap font-display font-bold uppercase leading-none" style={{ fontSize: "4.4cqw", color: t.deep, marginTop: "1.2cqw", letterSpacing: "0.08em" }}>{p.heading}</p>
          <p className="font-bold text-ink-soft" style={{ fontSize: "1.55cqw", marginTop: "1.4cqw" }}>{p.awardedLine}</p>
          <p className="font-display font-bold leading-tight text-ink" style={{ fontSize: "5.4cqw", borderBottom: "0.45cqw solid #FFC43D", padding: "0 3cqw", marginTop: "0.4cqw" }}>{p.name}</p>
          <p className="font-bold text-ink-soft" style={{ fontSize: "1.55cqw", marginTop: "1.2cqw" }}>{p.forLine}</p>
          <p className="font-display font-bold uppercase text-white" style={{ fontSize: "2.5cqw", background: t.main, borderRadius: "99cqw", padding: "0.5cqw 3cqw", marginTop: "0.6cqw", boxShadow: "0 0.35cqw 0 #1D1640" }}>{p.title}</p>
          <p className="font-semibold text-ink" style={{ fontSize: "1.75cqw", lineHeight: 1.45, maxWidth: "80%", marginTop: "1.6cqw" }}>{p.summary}</p>
          {/* Bottom row: score · golden seal · date */}
          <div className="mt-auto grid w-full grid-cols-[1fr_auto_1fr] items-end" style={{ gap: "2cqw" }}>
            <div className="flex items-end text-left" style={{ gap: "1cqw" }}>
              <div className="shrink-0" style={{ width: "7.5cqw" }}><Quizzy mood="cheer" size={80} className="h-auto w-full" /></div>
              <div>
                <p className="font-bold text-ink-mute" style={{ fontSize: "1.35cqw" }}>{p.left.label}</p>
                <p className="font-display font-bold text-ink" style={{ fontSize: "2.4cqw", display: "inline-block", borderTop: `0.2cqw solid ${t.main}`, paddingTop: "0.3cqw" }}>{p.left.value}</p>
              </div>
            </div>
            <div style={{ width: "14cqw" }}><GoldenSeal ring={p.seal.ring} center={p.seal.center} sub={p.seal.sub} ribbon={t.main} className="h-auto w-full" /></div>
            <div className="text-right">
              <p className="font-bold text-ink-mute" style={{ fontSize: "1.35cqw" }}>{p.right.label}</p>
              <p className="font-display font-bold text-ink" style={{ fontSize: "2cqw", display: "inline-block", borderTop: `0.2cqw solid ${t.main}`, paddingTop: "0.3cqw" }}>{p.right.value}</p>
            </div>
          </div>
          <p className="text-ink-mute" style={{ fontSize: "1.15cqw", marginTop: "1cqw" }}>
            {p.footer}{p.certificateId && <> · ID <strong>{p.certificateId}</strong></>}
          </p>
          {p.extra}
        </div>
      </div>
    </div>
  );
}
