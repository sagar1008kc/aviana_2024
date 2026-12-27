/** Original chess pieces for Avianaa Chess, drawn as simple, chunky shapes that read well at small sizes. */
import type { Kind } from "@/lib/chess/engine";

const SHAPES: Record<Kind, React.ReactNode> = {
  p: (
    <>
      <circle cx="22.5" cy="13" r="5.5" />
      <path d="M16.5 22 Q22.5 18 28.5 22 L27 24 Q29 30 31 33 H14 Q16 30 18 24 Z" />
      <path d="M11 39 Q11 34 15 33 H30 Q34 34 34 39 Z" />
    </>
  ),
  r: (
    <>
      <path d="M12 9 H16 V12 H20 V9 H25 V12 H29 V9 H33 V16 L30 18 H15 L12 16 Z" />
      <path d="M15.5 18 H29.5 L28.5 31 H16.5 Z" />
      <path d="M11 39 Q11 33 15 32 H30 Q34 33 34 39 Z" />
    </>
  ),
  n: (
    <>
      <path d="M14 33 C14 27 18 24 20 20 C17 21 14 22 12 24 C10 25 8 23 9 21 L13 14 C15 10 17 9 19 8 L19 5 L22 7.5 C29 8 33 13 33 21 C33 26 31 29 31 33 Z" />
      <circle cx="18" cy="14" r="1.4" className="eye" />
      <path d="M11 39 Q11 34 15 33 H31 Q34 34 34 39 Z" />
    </>
  ),
  b: (
    <>
      <circle cx="22.5" cy="7" r="2.6" />
      <path d="M22.5 9.5 C17 13 15 18 16.5 22 Q18 25 19 26 H26 Q27 25 28.5 22 C30 18 28 13 22.5 9.5 Z" />
      <path d="M24.5 13 L21 18.5" className="cut" />
      <path d="M17 26 H28 L29.5 33 H15.5 Z" />
      <path d="M11 39 Q11 34 15 33 H30 Q34 34 34 39 Z" />
    </>
  ),
  q: (
    <>
      <circle cx="9" cy="12" r="2.4" />
      <circle cx="15.5" cy="8.5" r="2.4" />
      <circle cx="22.5" cy="7" r="2.4" />
      <circle cx="29.5" cy="8.5" r="2.4" />
      <circle cx="36" cy="12" r="2.4" />
      <path d="M9 14 L13 27 H32 L36 14 L29.5 22 L28.5 11 L22.5 21 L16.5 11 L15.5 22 Z" />
      <path d="M13 27 H32 L31 33 H14 Z" />
      <path d="M11 39 Q11 34 15 33 H30 Q34 34 34 39 Z" />
    </>
  ),
  k: (
    <>
      <path d="M21 3 H24 V6 H27 V9 H24 V12 H21 V9 H18 V6 H21 Z" />
      <path d="M22.5 12 C30 12 36 14 35 19 C34 23 31 25 30 27 H15 C14 25 11 23 10 19 C9 14 15 12 22.5 12 Z" />
      <path d="M15 27 H30 L31 33 H14 Z" />
      <path d="M11 39 Q11 34 15 33 H30 Q34 34 34 39 Z" />
    </>
  ),
};

export function PieceSvg({ kind, white, className }: { kind: Kind; white: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 45 45" className={`chess-piece ${white ? "is-white" : "is-black"} ${className ?? ""}`} aria-hidden="true" focusable="false">
      <g>{SHAPES[kind]}</g>
    </svg>
  );
}
