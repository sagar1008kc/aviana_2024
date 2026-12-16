"use client";

import { useMemo, useState } from "react";
import { Banner, Confetti, shuffle, useCelebrate } from "./kit";

/** Sizes: 4×4 (2×2 boxes) and 6×6 (2 rows × 3 columns boxes). */
export const SIZES = {
  4: { n: 4, boxR: 2, boxC: 2, keep: 8, symbols: ["🐶", "🐱", "🐰", "🐼"], names: ["Dog", "Cat", "Bunny", "Panda"] },
  6: { n: 6, boxR: 2, boxC: 3, keep: 18, symbols: ["🍎", "🍌", "🍇", "🍓", "🍊", "🍐"], names: ["Apple", "Banana", "Grapes", "Strawberry", "Orange", "Pear"] },
} as const;
export type Size = keyof typeof SIZES;

type Grid = number[]; // values 1..n, 0 = empty

/** Can value v go in cell i? */
export function canPlace(g: Grid, size: Size, i: number, v: number): boolean {
  const { n, boxR, boxC } = SIZES[size];
  const r = Math.floor(i / n), c = i % n;
  for (let k = 0; k < n; k++) {
    if (k !== c && g[r * n + k] === v) return false;
    if (k !== r && g[k * n + c] === v) return false;
  }
  const br = r - (r % boxR), bc = c - (c % boxC);
  for (let rr = br; rr < br + boxR; rr++) for (let cc = bc; cc < bc + boxC; cc++) {
    const j = rr * n + cc;
    if (j !== i && g[j] === v) return false;
  }
  return true;
}

/** Counts solutions, stopping at `limit`. */
export function countSolutions(g: Grid, size: Size, limit = 2): number {
  const i = g.indexOf(0);
  if (i < 0) return 1;
  let count = 0;
  for (let v = 1; v <= SIZES[size].n && count < limit; v++) {
    if (canPlace(g, size, i, v)) {
      g[i] = v;
      count += countSolutions(g, size, limit - count);
      g[i] = 0;
    }
  }
  return count;
}

function solvedGrid(size: Size): Grid {
  const { n } = SIZES[size];
  const g: Grid = Array(n * n).fill(0);
  const fill = (i: number): boolean => {
    if (i === n * n) return true;
    for (const v of shuffle(Array.from({ length: n }, (_, k) => k + 1))) {
      if (canPlace(g, size, i, v)) { g[i] = v; if (fill(i + 1)) return true; g[i] = 0; }
    }
    return false;
  };
  fill(0);
  return g;
}

/** A new puzzle with exactly one solution. */
export function makePuzzle(size: Size): { puzzle: Grid; solution: Grid } {
  const solution = solvedGrid(size);
  const puzzle = [...solution];
  const target = SIZES[size].keep;
  for (const i of shuffle(puzzle.map((_, k) => k))) {
    if (puzzle.filter(Boolean).length <= target) break;
    const v = puzzle[i];
    puzzle[i] = 0;
    if (countSolutions([...puzzle], size) !== 1) puzzle[i] = v;
  }
  return { puzzle, solution };
}

export default function PictureSudoku() {
  const [size, setSize] = useState<Size>(4);
  const [round, setRound] = useState(() => makePuzzle(4));
  const [grid, setGrid] = useState<Grid>(round.puzzle);
  const [selected, setSelected] = useState<number | null>(null);
  const [hint, setHint] = useState<number | null>(null);
  const cfg = SIZES[size];
  const done = grid.every((v, i) => v === round.solution[i]);
  const celebrate = useCelebrate(done ? round.solution.join() : null);
  const conflicts = useMemo(() => new Set(grid.map((v, i) => (v && !round.puzzle[i] && !canPlace(grid, size, i, v) ? i : -1)).filter((i) => i >= 0)), [grid, round, size]);

  const newGame = (s: Size = size) => {
    const r = makePuzzle(s);
    setSize(s); setRound(r); setGrid(r.puzzle); setSelected(null); setHint(null);
  };
  const place = (v: number) => {
    if (selected === null || round.puzzle[selected] || done) return;
    setGrid((g) => g.map((x, i) => (i === selected ? v : x)));
    setHint(null);
  };
  const giveHint = () => {
    const wrong = grid.findIndex((v, i) => !round.puzzle[i] && v && v !== round.solution[i]);
    const i = wrong >= 0 ? wrong : grid.findIndex((v) => !v);
    if (i < 0) return;
    setGrid((g) => g.map((x, j) => (j === i ? round.solution[i] : x)));
    setSelected(i); setHint(i);
  };
  /** Alternate box colours so the boxes are easy to see. */
  const boxTone = (i: number) => {
    const r = Math.floor(i / cfg.n), c = i % cfg.n;
    return (Math.floor(r / cfg.boxR) + Math.floor(c / cfg.boxC)) % 2 === 0;
  };

  return (
    <div className="mx-auto flex max-w-md flex-col items-center gap-4">
      <div className="flex gap-2" role="group" aria-label="Puzzle size">
        {([4, 6] as Size[]).map((s) => (
          <button key={s} type="button" aria-pressed={size === s} onClick={() => newGame(s)}
            className={`min-h-11 rounded-full border-2 px-4 font-display text-base font-semibold ${size === s ? "border-ink bg-sky-200" : "border-ink/15 bg-white"}`}>
            {s === 4 ? "Little (4×4)" : "Big (6×6)"}
          </button>
        ))}
      </div>
      {done
        ? <Banner tone="win">You solved it! Every row, column and box is perfect. 🎉</Banner>
        : <p className="text-center font-display text-lg font-semibold">Each row, column and box needs every picture once.</p>}

      <div className={`grid w-full gap-1 ${size === 4 ? "max-w-xs grid-cols-4" : "grid-cols-6"}`} role="grid" aria-label="Sudoku board">
        {Array.from({ length: cfg.n }, (_, r) => (
          <div key={r} role="row" className="contents">
            {Array.from({ length: cfg.n }, (_, c) => {
              const i = r * cfg.n + c;
              const v = grid[i];
              const given = !!round.puzzle[i];
              return (
                <button key={i} type="button" role="gridcell" aria-selected={selected === i}
                  aria-label={`Row ${r + 1}, column ${c + 1}: ${v ? cfg.names[v - 1] : "empty"}${given ? ", given" : ""}${conflicts.has(i) ? ", clashes" : ""}`}
                  onClick={() => setSelected(i)} disabled={done}
                  className={`grid aspect-square place-items-center rounded-xl border-2 text-3xl transition sm:text-4xl ${given ? (boxTone(i) ? "border-sky-200 bg-sky-100" : "border-sun-200 bg-sun-100") : (boxTone(i) ? "border-sky-200 bg-white" : "border-sun-200 bg-white")} ${selected === i ? "!border-sky-600 ring-4 ring-sky-200" : ""} ${conflicts.has(i) ? "!bg-coral-50 !border-coral-500" : ""} ${hint === i ? "!bg-mint-50" : ""}`}>
                  <span aria-hidden="true">{v ? cfg.symbols[v - 1] : ""}</span>
                </button>
              );
            })}
          </div>
        ))}
      </div>

      {!done && (
        <>
          <p className="text-sm font-bold text-ink-soft">{selected === null ? "Tap an empty square, then pick a picture." : round.puzzle[selected] ? "That one is already given. Pick an empty square." : "Now pick a picture:"}</p>
          <div className={`grid w-full gap-2 ${size === 4 ? "max-w-xs grid-cols-5" : "grid-cols-7"}`}>
            {cfg.symbols.map((s, k) => (
              <button key={s} type="button" onClick={() => place(k + 1)} aria-label={`Place ${cfg.names[k]}`}
                className="grid aspect-square place-items-center rounded-2xl border-2 border-ink bg-white text-3xl shadow-pop-sm active:translate-y-[2px] active:shadow-none">
                <span aria-hidden="true">{s}</span>
              </button>
            ))}
            <button type="button" onClick={() => place(0)} aria-label="Clear square" className="grid aspect-square place-items-center rounded-2xl border-2 border-ink bg-paper-deep font-display text-lg font-bold shadow-pop-sm">⌫</button>
          </div>
          {conflicts.size > 0 && <p className="text-center font-bold text-coral-700" role="status">Oops! A red square repeats a picture in its row, column or box.</p>}
        </>
      )}
      <div className="flex gap-2">
        {!done && <button type="button" className="btn btn-ghost btn-sm" onClick={giveHint}>💡 Hint</button>}
        <button type="button" className={done ? "btn btn-primary" : "btn btn-ghost btn-sm"} onClick={() => newGame()}>{done ? "New puzzle" : "New puzzle"}</button>
      </div>
      <Confetti show={celebrate} />
    </div>
  );
}
