"use client";

import { useEffect, useState } from "react";
import { Banner, Confetti, Scoreboard, useCelebrate } from "./kit";

type Cell = "O" | "X" | null;
const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
const ROUND = 10;

export function winnerOf(b: Cell[]): { who: "O" | "X"; line: number[] } | null {
  for (const line of LINES) {
    const [a, c, d] = line;
    if (b[a] && b[a] === b[c] && b[a] === b[d]) return { who: b[a]!, line };
  }
  return null;
}

/** The computer: win if it can, block if it must, else take the centre, a corner or any square. */
export function computerMove(b: Cell[]): number {
  const free = b.map((v, i) => (v ? -1 : i)).filter((i) => i >= 0);
  const tryFor = (p: Cell) => free.find((i) => { const n = [...b]; n[i] = p; return winnerOf(n)?.who === p; });
  const win = tryFor("X"); if (win !== undefined) return win;
  const block = tryFor("O"); if (block !== undefined) return block;
  if (free.includes(4) && Math.random() < 0.7) return 4;
  const corners = free.filter((i) => [0, 2, 6, 8].includes(i));
  const pool = corners.length && Math.random() < 0.6 ? corners : free;
  return pool[Math.floor(Math.random() * pool.length)];
}

export default function TicTacToe() {
  const [board, setBoard] = useState<Cell[]>(Array(9).fill(null));
  const [yourTurn, setYourTurn] = useState(true);
  const [results, setResults] = useState<("you" | "ai" | "draw")[]>([]);
  const win = winnerOf(board);
  const full = board.every(Boolean);
  const over = !!win || full;
  const celebrate = useCelebrate(win?.who === "O" ? board.join() : null);

  // Record each finished game once.
  useEffect(() => {
    if (!over) return;
    setResults((r) => [...r, win ? (win.who === "O" ? "you" : "ai") : "draw"]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [over]);

  // The computer thinks for a moment, then plays.
  useEffect(() => {
    if (yourTurn || over) return;
    const t = setTimeout(() => {
      setBoard((b) => { const n = [...b]; n[computerMove(b)] = "X"; return n; });
      setYourTurn(true);
    }, 600);
    return () => clearTimeout(t);
  }, [yourTurn, over]);

  const play = (i: number) => {
    if (!yourTurn || board[i] || over) return;
    const n = [...board]; n[i] = "O"; setBoard(n); setYourTurn(false);
  };
  const newGame = () => { setBoard(Array(9).fill(null)); setYourTurn(true); };
  const roundDone = results.length >= ROUND;
  const wins = results.filter((r) => r === "you").length;
  const losses = results.filter((r) => r === "ai").length;
  const draws = results.length - wins - losses;

  return (
    <div className="mx-auto flex max-w-md flex-col items-center gap-4">
      <Scoreboard items={[{ label: "You (O)", value: wins, tone: "bg-mint-50" }, { label: "Draws", value: draws }, { label: "Computer (X)", value: losses, tone: "bg-coral-50" }]} />
      {over ? (
        <Banner tone={win?.who === "O" ? "win" : win ? "lose" : "info"}>{win?.who === "O" ? "You win! 🎉" : win ? "The computer wins this time." : "It's a draw!"}</Banner>
      ) : (
        <p className="font-display text-xl font-semibold" aria-live="polite">{yourTurn ? "Your turn: tap a square" : "Computer is thinking…"}</p>
      )}
      <div role="group" aria-label="Tic-tac-toe board" className="grid w-full max-w-xs grid-cols-3 gap-2 sm:max-w-sm">
        {board.map((v, i) => {
          const inLine = win?.line.includes(i);
          return (
            <button key={i} type="button" onClick={() => play(i)} disabled={!!v || over || !yourTurn}
              aria-label={`Row ${Math.floor(i / 3) + 1}, column ${(i % 3) + 1}: ${v === "O" ? "O, yours" : v === "X" ? "X, computer" : "empty"}`}
              className={`grid aspect-square place-items-center rounded-2xl border-2 border-ink font-display text-5xl font-bold shadow-pop-sm transition sm:text-6xl ${inLine ? "bg-sun-200" : "bg-white"} ${!v && !over && yourTurn ? "hover:bg-grape-50" : ""} ${v === "O" ? "text-grape-600" : "text-coral-600"} disabled:cursor-default`}>
              <span className={v ? "animate-pop" : ""} aria-hidden="true">{v}</span>
            </button>
          );
        })}
      </div>
      <div className="w-full">
        <p className="mb-1 text-center text-sm font-bold text-ink-soft">Can you win most of {ROUND} games? Game {Math.min(results.length + (over ? 0 : 1), ROUND)} of {ROUND}</p>
        <div className="flex h-4 overflow-hidden rounded-full border-2 border-ink/15 bg-paper-deep" aria-hidden="true">
          <div className="bg-mint-500" style={{ width: `${(wins / ROUND) * 100}%` }} />
          <div className="bg-sun-500" style={{ width: `${(draws / ROUND) * 100}%` }} />
          <div className="bg-coral-500" style={{ width: `${(losses / ROUND) * 100}%` }} />
        </div>
      </div>
      {roundDone && over && <Banner tone={wins > losses ? "win" : "info"}>{wins > losses ? `Champion! You won ${wins} of ${ROUND}.` : `Round over: you ${wins}, computer ${losses}. Try again?`}</Banner>}
      {over && (roundDone
        ? <button type="button" className="btn btn-primary" onClick={() => { setResults([]); newGame(); }}>Start a new round</button>
        : <button type="button" className="btn btn-primary" onClick={newGame}>Play again</button>)}
      <Confetti show={celebrate} />
    </div>
  );
}
