"use client";

import { useEffect, useRef, useState } from "react";
import { Banner, Confetti, Scoreboard, useCelebrate } from "./kit";

interface Puzzle { a: number; b: number; op: "+" | "−"; answer: number }

/** Every 3 correct answers the level goes up and the numbers get bigger. From level 3, some puzzles subtract. */
export function makePuzzle(level: number): Puzzle {
  const max = level * 10;
  let a = Math.floor(Math.random() * (max + 1));
  let b = Math.floor(Math.random() * (max + 1));
  if (level >= 3 && Math.random() < 0.5) {
    if (b > a) [a, b] = [b, a];
    return { a, b, op: "−", answer: a - b };
  }
  return { a, b, op: "+", answer: a + b };
}

export default function PuzzleMaster() {
  const [score, setScore] = useState(0);
  const level = Math.floor(score / 3) + 1;
  const [puzzle, setPuzzle] = useState<Puzzle>(() => makePuzzle(1));
  const [input, setInput] = useState("");
  const [msg, setMsg] = useState<{ tone: "win" | "lose" | "info"; text: string } | null>(null);
  const [hints, setHints] = useState(0);
  const [levelUp, setLevelUp] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const celebrate = useCelebrate(levelUp || null, 1800);

  useEffect(() => { inputRef.current?.focus(); }, [puzzle]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const n = Number(input.trim());
    if (input.trim() === "" || !Number.isFinite(n)) { setMsg({ tone: "info", text: "Type a number first." }); return; }
    if (n === puzzle.answer) {
      const s = score + 1;
      const up = Math.floor(s / 3) + 1 > level;
      setScore(s);
      if (up) setLevelUp((x) => x + 1);
      setMsg({ tone: "win", text: up ? `Correct! Level up — you're on level ${Math.floor(s / 3) + 1}! 🚀` : "Correct! Well done! 🎉" });
      setPuzzle(makePuzzle(Math.floor(s / 3) + 1));
    } else {
      setMsg({ tone: "lose", text: "Not quite. Try again!" });
    }
    setInput("");
  };
  const hint = () => {
    setHints((h) => h + 1);
    setMsg({ tone: "info", text: `Hint: the answer is between ${Math.max(0, puzzle.answer - 3)} and ${puzzle.answer + 3}.` });
  };

  return (
    <div className="mx-auto flex max-w-md flex-col items-center gap-4">
      <Scoreboard items={[{ label: "Level", value: level, tone: "bg-grape-50" }, { label: "Score", value: score, tone: "bg-mint-50" }, { label: "Hints", value: hints }]} />
      <form onSubmit={submit} className="card w-full space-y-4 p-5 text-center">
        <p className="font-display text-sm font-semibold uppercase tracking-wide text-ink-mute">Solve the puzzle</p>
        <p className="font-display text-5xl font-bold tabular-nums" aria-live="polite">{puzzle.a} {puzzle.op} {puzzle.b} = ?</p>
        <label className="block text-left">
          <span className="sr-only">Your answer</span>
          <input ref={inputRef} className="field text-center text-2xl" inputMode="numeric" pattern="[0-9]*" autoComplete="off" placeholder="Your answer" value={input} onChange={(e) => setInput(e.target.value.replace(/[^0-9]/g, ""))} />
        </label>
        <div className="flex flex-wrap justify-center gap-2">
          <button type="submit" className="btn btn-primary">Check</button>
          <button type="button" className="btn btn-ghost" onClick={hint}>Get a hint</button>
        </div>
      </form>
      {msg && <Banner tone={msg.tone}>{msg.text}</Banner>}
      <Confetti show={celebrate} />
    </div>
  );
}
