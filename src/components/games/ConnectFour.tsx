"use client";

import { useEffect, useState } from "react";
import { Banner, Confetti, Scoreboard, useCelebrate } from "./kit";

export const ROWS = 6;
export const COLS = 7;
export type Disc = "Y" | "R" | null; // Y = you (yellow), R = computer (red)
export type Board = Disc[]; // row-major, row 0 at the top

const at = (r: number, c: number) => r * COLS + c;

/** Row where a disc dropped in `col` lands, or -1 if the column is full. */
export function dropRow(b: Board, col: number): number {
  for (let r = ROWS - 1; r >= 0; r--) if (!b[at(r, col)]) return r;
  return -1;
}

export function drop(b: Board, col: number, who: "Y" | "R"): Board | null {
  const r = dropRow(b, col);
  if (r < 0) return null;
  const n = [...b];
  n[at(r, col)] = who;
  return n;
}

const DIRS = [[0, 1], [1, 0], [1, 1], [1, -1]];

/** The winner and the four winning cells, if any. */
export function winner(b: Board): { who: "Y" | "R"; cells: number[] } | null {
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    const who = b[at(r, c)];
    if (!who) continue;
    for (const [dr, dc] of DIRS) {
      const cells = [0, 1, 2, 3].map((k) => [r + dr * k, c + dc * k]);
      if (cells.every(([rr, cc]) => rr >= 0 && rr < ROWS && cc >= 0 && cc < COLS && b[at(rr, cc)] === who)) return { who, cells: cells.map(([rr, cc]) => at(rr, cc)) };
    }
  }
  return null;
}

const ORDER = [3, 2, 4, 1, 5, 0, 6]; // centre first

/** Scores a board for the computer (positive is good for R). */
function evaluate(b: Board): number {
  let score = 0;
  for (let r = 0; r < ROWS; r++) score += (b[at(r, 3)] === "R" ? 3 : b[at(r, 3)] === "Y" ? -3 : 0);
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) for (const [dr, dc] of DIRS) {
    const cells: Disc[] = [];
    for (let k = 0; k < 4; k++) {
      const rr = r + dr * k, cc = c + dc * k;
      if (rr < 0 || rr >= ROWS || cc < 0 || cc >= COLS) break;
      cells.push(b[at(rr, cc)]);
    }
    if (cells.length < 4) continue;
    const red = cells.filter((x) => x === "R").length, yel = cells.filter((x) => x === "Y").length;
    if (red && yel) continue;
    score += red === 3 ? 6 : red === 2 ? 2 : 0;
    score -= yel === 3 ? 8 : yel === 2 ? 2 : 0;
  }
  return score;
}

function minimax(b: Board, depth: number, alpha: number, beta: number, red: boolean): number {
  const w = winner(b);
  if (w) return w.who === "R" ? 100000 + depth : -100000 - depth;
  if (b.every(Boolean)) return 0;
  if (depth === 0) return evaluate(b);
  let best = red ? -Infinity : Infinity;
  for (const c of ORDER) {
    const n = drop(b, c, red ? "R" : "Y");
    if (!n) continue;
    const v = minimax(n, depth - 1, alpha, beta, !red);
    if (red) { best = Math.max(best, v); alpha = Math.max(alpha, v); } else { best = Math.min(best, v); beta = Math.min(beta, v); }
    if (beta <= alpha) break;
  }
  return best;
}

export type Level = "easy" | "medium" | "hard";

/** Easy: wins or blocks, otherwise plays loosely. Medium: looks a few moves ahead. Hard: looks further ahead. */
export function computerMove(b: Board, level: Level): number {
  const open = ORDER.filter((c) => dropRow(b, c) >= 0);
  const winNow = open.find((c) => winner(drop(b, c, "R")!)?.who === "R");
  if (winNow !== undefined) return winNow;
  const block = open.find((c) => winner(drop(b, c, "Y")!)?.who === "Y");
  if (block !== undefined) return block;
  if (level === "easy") {
    return Math.random() < 0.5 ? open[0] : open[Math.floor(Math.random() * open.length)];
  }
  const depth = level === "medium" ? 3 : 5;
  let best = open[0], bestScore = -Infinity;
  for (const c of open) {
    const v = minimax(drop(b, c, "R")!, depth, -Infinity, Infinity, false) + (Math.random() - 0.5) * (level === "medium" ? 6 : 0.5);
    if (v > bestScore) { bestScore = v; best = c; }
  }
  return best;
}

const empty = (): Board => Array(ROWS * COLS).fill(null);

export default function ConnectFour() {
  const [board, setBoard] = useState<Board>(empty);
  const [level, setLevel] = useState<Level>("easy");
  const [yourTurn, setYourTurn] = useState(true);
  const [last, setLast] = useState<number | null>(null);
  const [tally, setTally] = useState({ you: 0, ai: 0, draw: 0 });
  const win = winner(board);
  const full = board.every(Boolean);
  const over = !!win || full;
  const celebrate = useCelebrate(win?.who === "Y" ? board.join() : null);

  useEffect(() => {
    if (!over) return;
    setTally((t) => win ? (win.who === "Y" ? { ...t, you: t.you + 1 } : { ...t, ai: t.ai + 1 }) : { ...t, draw: t.draw + 1 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [over]);

  useEffect(() => {
    if (yourTurn || over) return;
    const t = setTimeout(() => {
      const c = computerMove(board, level);
      const r = dropRow(board, c);
      setBoard((b) => drop(b, c, "R") ?? b);
      setLast(at(r, c));
      setYourTurn(true);
    }, 550);
    return () => clearTimeout(t);
  }, [yourTurn, over, board, level]);

  const play = (col: number) => {
    if (!yourTurn || over) return;
    const r = dropRow(board, col);
    if (r < 0) return;
    setBoard(drop(board, col, "Y")!);
    setLast(at(r, col));
    setYourTurn(false);
  };
  const reset = () => { setBoard(empty()); setYourTurn(true); setLast(null); };

  return (
    <div className="mx-auto flex max-w-lg flex-col items-center gap-4">
      <Scoreboard items={[{ label: "You 🟡", value: tally.you, tone: "bg-sun-50" }, { label: "Draws", value: tally.draw }, { label: "Computer 🔴", value: tally.ai, tone: "bg-coral-50" }]} />
      <fieldset className="flex items-center gap-2" disabled={board.some(Boolean) && !over}>
        <legend className="sr-only">Computer level</legend>
        {(["easy", "medium", "hard"] as Level[]).map((l) => (
          <label key={l} className={`flex min-h-11 cursor-pointer items-center rounded-full border-2 px-4 font-display text-base font-semibold capitalize ${level === l ? "border-ink bg-sky-200" : "border-ink/15 bg-white"} has-[:disabled]:opacity-60`}>
            <input type="radio" name="c4level" className="sr-only" checked={level === l} onChange={() => setLevel(l)} />{l}
          </label>
        ))}
      </fieldset>
      {over
        ? <Banner tone={win?.who === "Y" ? "win" : win ? "lose" : "info"}>{win?.who === "Y" ? "Four in a row! You win! 🎉" : win ? "The computer got four in a row." : "The board is full. It's a draw!"}</Banner>
        : <p className="font-display text-xl font-semibold" aria-live="polite">{yourTurn ? "Your turn: tap a column" : "Computer is thinking…"}</p>}

      <div className="w-full rounded-3xl border-2 border-ink bg-ocean-600 p-2 shadow-pop sm:p-3">
        <div className="mb-1.5 grid grid-cols-7 gap-1.5 sm:gap-2">
          {Array.from({ length: COLS }, (_, c) => (
            <button key={c} type="button" onClick={() => play(c)} disabled={!yourTurn || over || dropRow(board, c) < 0}
              aria-label={`Drop in column ${c + 1}`}
              className="grid h-9 place-items-center rounded-full bg-white/15 font-display text-lg font-bold text-white transition hover:bg-white/30 disabled:opacity-40">
              <span aria-hidden="true">▼</span>
            </button>
          ))}
        </div>
        <p className="sr-only" role="status">{`Board: ${board.filter((x) => x === "Y").length} yellow and ${board.filter((x) => x === "R").length} red discs`}</p>
        {/* The column buttons above are the accessible controls; the board itself is a picture you can also tap. */}
        <div className="grid grid-cols-7 gap-1.5 sm:gap-2" aria-hidden="true">
          {board.map((d, i) => {
            const winCell = win?.cells.includes(i);
            return (
              <div key={i} onClick={() => play(i % COLS)}
                className={`aspect-square rounded-full bg-ocean-700/60 p-0.5 ${yourTurn && !over ? "cursor-pointer" : ""}`}>
                {d && (
                  <span className={`block h-full w-full rounded-full border-2 border-ink/40 ${d === "Y" ? "bg-sun-500" : "bg-coral-500"} ${winCell ? "ring-4 ring-white" : ""} ${i === last ? "animate-drop" : ""}`} />
                )}
              </div>
            );
          })}
        </div>
      </div>
      <p className="text-center text-sm text-ink-soft">Get four of your yellow discs in a row: across, up and down, or on a slant.</p>
      {over && <button type="button" className="btn btn-primary" onClick={reset}>Play again</button>}
      {!over && board.some(Boolean) && <button type="button" className="btn btn-ghost btn-sm" onClick={reset}>Start over</button>}
      <Confetti show={celebrate} />
    </div>
  );
}
