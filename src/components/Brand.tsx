/**
 * Avianaa brand marks: the logo and "Quizzy", the Quizzy Quest guide —
 * a round, star-antenna explorer. Original artwork, drawn in SVG.
 */
import { BRAND, HEADER_LOGO, MARK, WORDMARK } from "./brand-paths";

/** The clean happy face inside the bowl of the "a": two eyes and a smile. */
function Face({ cx, cy, r, color }: { cx: number; cy: number; r: number; color: string }) {
  const w = 0.13 * r;
  return (
    <>
      <circle cx={cx - 0.36 * r} cy={cy - 0.06 * r} r={w} fill={color} />
      <circle cx={cx + 0.36 * r} cy={cy - 0.06 * r} r={w} fill={color} />
      <path d={`M${cx - 0.24 * r} ${cy + 0.3 * r}Q${cx} ${cy + 0.48 * r} ${cx + 0.24 * r} ${cy + 0.3 * r}`} fill="none" stroke={color} strokeWidth={0.11 * r} strokeLinecap="round" />
    </>
  );
}

/**
 * The Avianaa wordmark. Letters use `currentColor`, so it is black on light
 * backgrounds and white wherever the text colour is white; the i-dot is the
 * brand blue. Set `mono` for a single-colour version. See docs/BRAND.md.
 */
export function Wordmark({ className = "h-8 w-auto", mono = false, title = "Avianaa" }: { className?: string; mono?: boolean; title?: string }) {
  const [cx, cy, r] = WORDMARK.face;
  const [dx, dy, dr] = WORDMARK.dot;
  return (
    <svg viewBox={WORDMARK.viewBox} className={className} role="img" aria-label={title}>
      <path fill="currentColor" d={WORDMARK.letters} />
      <Face cx={cx} cy={cy} r={r} color="currentColor" />
      <circle cx={dx} cy={dy} r={dr} fill={mono ? "currentColor" : BRAND.blue} />
    </svg>
  );
}

/** The face "a": favicon, app icon and small-space mark. Uses currentColor. */
export function LogoMark({ size = 36, title }: { size?: number; title?: string }) {
  const [cx, cy, r] = MARK.face;
  return (
    <svg width={size} height={size} viewBox={MARK.viewBox} role={title ? "img" : undefined} aria-label={title} aria-hidden={title ? undefined : true}>
      <path fill="currentColor" d={MARK.letter} />
      <Face cx={cx} cy={cy} r={r} color="currentColor" />
    </svg>
  );
}

/**
 * Website header logo: the face "a" on its app-icon tile, 30% bigger than the letters, then "vianaa".
 * The markup is generated from the font outlines by scripts/brand/build_logo.py.
 */
export function Logo() {
  return (
    <svg viewBox={HEADER_LOGO.viewBox} className="h-10 w-auto min-[380px]:h-11 sm:h-12" role="img" aria-label="Avianaa"
      dangerouslySetInnerHTML={{ __html: HEADER_LOGO.body }} />
  );
}

export type QuizzyMood = "happy" | "cheer" | "think" | "calm" | "wave";

export function Quizzy({ mood = "happy", size = 140, className = "", title }: { mood?: QuizzyMood; size?: number; className?: string; title?: string }) {
  const armsUp = mood === "cheer";
  const wave = mood === "wave";
  return (
    <svg width={size} height={size} viewBox="0 0 160 160" className={className} role={title ? "img" : undefined} aria-label={title} aria-hidden={title ? undefined : true}>
      {/* shadow */}
      <ellipse cx="80" cy="150" rx="38" ry="6" fill="#1D1640" opacity=".12" />
      {/* antenna */}
      <path d="M80 34V16" stroke="#1D1640" strokeWidth="4" strokeLinecap="round" />
      <path d="m80 3 3.6 7.4 8.1 1.2-5.9 5.7 1.4 8.1L80 21.6l-7.2 3.8 1.4-8.1-5.9-5.7 8.1-1.2L80 3Z" fill="#FFC43D" stroke="#1D1640" strokeWidth="3" strokeLinejoin="round" className={mood === "cheer" ? "origin-center animate-twinkle" : ""} />
      {/* arms */}
      {armsUp ? (
        <>
          <path d="M34 80 16 52" stroke="#1D1640" strokeWidth="11" strokeLinecap="round" />
          <path d="M34 80 16 52" stroke="#8358F0" strokeWidth="6" strokeLinecap="round" />
          <path d="m126 80 18-28" stroke="#1D1640" strokeWidth="11" strokeLinecap="round" />
          <path d="m126 80 18-28" stroke="#8358F0" strokeWidth="6" strokeLinecap="round" />
        </>
      ) : (
        <>
          <path d="M32 92 20 108" stroke="#1D1640" strokeWidth="11" strokeLinecap="round" />
          <path d="M32 92 20 108" stroke="#8358F0" strokeWidth="6" strokeLinecap="round" />
          <g className={wave ? "origin-[128px_88px] animate-wiggle" : ""}>
            <path d={wave ? "m128 88 16-24" : "m128 92 12 16"} stroke="#1D1640" strokeWidth="11" strokeLinecap="round" />
            <path d={wave ? "m128 88 16-24" : "m128 92 12 16"} stroke="#8358F0" strokeWidth="6" strokeLinecap="round" />
          </g>
        </>
      )}
      {/* feet */}
      <ellipse cx="62" cy="140" rx="13" ry="8" fill="#4F22B8" stroke="#1D1640" strokeWidth="3.5" />
      <ellipse cx="98" cy="140" rx="13" ry="8" fill="#4F22B8" stroke="#1D1640" strokeWidth="3.5" />
      {/* body */}
      <path d="M80 32c30 0 50 22 50 52s-20 52-50 52-50-22-50-52 20-52 50-52Z" fill="#8358F0" stroke="#1D1640" strokeWidth="4" />
      <path d="M80 84c18 0 30 12 30 26s-12 20-30 20-30-6-30-20 12-26 30-26Z" fill="#D4C4FF" />
      {/* eyes */}
      <g>
        <ellipse cx="63" cy="72" rx="12" ry="13" fill="#fff" stroke="#1D1640" strokeWidth="3" />
        <ellipse cx="97" cy="72" rx="12" ry="13" fill="#fff" stroke="#1D1640" strokeWidth="3" />
        {mood === "calm" ? (
          <>
            <path d="M56 74c4 4 10 4 14 0" stroke="#1D1640" strokeWidth="3.5" strokeLinecap="round" fill="none" />
            <path d="M90 74c4 4 10 4 14 0" stroke="#1D1640" strokeWidth="3.5" strokeLinecap="round" fill="none" />
          </>
        ) : (
          <>
            <circle cx={mood === "think" ? 66 : 64} cy={mood === "think" ? 66 : 74} r="6" fill="#1D1640" />
            <circle cx={mood === "think" ? 100 : 98} cy={mood === "think" ? 66 : 74} r="6" fill="#1D1640" />
            <circle cx={mood === "think" ? 68 : 66} cy={mood === "think" ? 64 : 72} r="2" fill="#fff" />
            <circle cx={mood === "think" ? 102 : 100} cy={mood === "think" ? 64 : 72} r="2" fill="#fff" />
          </>
        )}
      </g>
      {/* cheeks */}
      <ellipse cx="50" cy="92" rx="7" ry="4.5" fill="#FF6B57" opacity=".55" />
      <ellipse cx="110" cy="92" rx="7" ry="4.5" fill="#FF6B57" opacity=".55" />
      {/* mouth */}
      {mood === "cheer" ? (
        <path d="M68 92c2 12 22 12 24 0Z" fill="#1D1640" stroke="#1D1640" strokeWidth="3" strokeLinejoin="round" />
      ) : mood === "think" ? (
        <ellipse cx="84" cy="96" rx="4" ry="4.5" fill="#1D1640" />
      ) : (
        <path d="M70 93c5 6 15 6 20 0" stroke="#1D1640" strokeWidth="3.5" strokeLinecap="round" fill="none" />
      )}
      {mood === "think" && (
        <text x="128" y="44" fontFamily="Fredoka Variable, sans-serif" fontWeight="700" fontSize="28" fill="#FFC43D" stroke="#1D1640" strokeWidth="1.5">?</text>
      )}
    </svg>
  );
}

/** The Aviana Creation Kids Series bluebird (our own drawing). */
export function Bluebird({ size = 28, className = "" }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 32" aria-hidden="true" className={className}>
      <path d="M33 13 39 9l-2 8" fill="#3AA8F5" stroke="#1D1640" strokeWidth="2" strokeLinejoin="round" />
      <path d="M6 16c0-6.6 5.4-12 12-12 7 0 12.5 4.6 14.5 10.5C30 23 24 28 16 28c-5.5 0-10-4.4-10-12Z" fill="#3AA8F5" stroke="#1D1640" strokeWidth="2" strokeLinejoin="round" />
      <path d="M14 17c3 4.5 9 5 13 1.5-2.5 6-12 7.5-13-1.5Z" fill="#fff" />
      <path d="M17 12c2-4 8-5.5 11-2-3 .5-6 2.5-7 6" fill="#0B72BF" />
      <circle cx="12.5" cy="12" r="1.8" fill="#1D1640" />
      <path d="M6.5 13.5 1 16l6 1.5" fill="#FFC43D" stroke="#1D1640" strokeWidth="1.8" strokeLinejoin="round" />
    </svg>
  );
}
