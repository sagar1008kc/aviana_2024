"use client";

import { useEffect, useRef, useState } from "react";
import { Banner, Confetti, pick, useCelebrate } from "./kit";

const PUZZLES = [
  { answer: "elephant", hints: ["It is a large mammal.", "It has a trunk.", "It is the largest land animal."] },
  { answer: "sun", hints: ["It is a star.", "It rises in the east.", "It gives us light and heat."] },
  { answer: "pizza", hints: ["It is a popular Italian dish.", "It is often round.", "It is topped with cheese."] },
  { answer: "computer", hints: ["It is an electronic device.", "It can process data.", "It has a keyboard and a screen."] },
  { answer: "banana", hints: ["It is a fruit.", "It is yellow when ripe.", "Monkeys love it."] },
  { answer: "ocean", hints: ["It is a large body of water.", "It covers most of the Earth.", "It is salty."] },
  { answer: "mountain", hints: ["It is a landform.", "It is very high.", "It has a peak."] },
  { answer: "car", hints: ["It is a vehicle.", "It has four wheels.", "It drives on roads."] },
  { answer: "book", hints: ["It is full of stories or facts.", "It has pages.", "You read it."] },
  { answer: "clock", hints: ["It shows the time.", "It has hands.", "It ticks."] },
];

interface Msg { from: "game" | "you"; text: string; tone?: "hint" | "win" | "lose" }

export default function WordHint() {
  const [puzzle, setPuzzle] = useState(() => pick(PUZZLES));
  const [shownHints, setShownHints] = useState(1);
  const [chat, setChat] = useState<Msg[]>(() => [{ from: "game", text: `Clue 1: ${puzzle.hints[0]}`, tone: "hint" }]);
  const [guess, setGuess] = useState("");
  const [state, setState] = useState<"play" | "won" | "lost">("play");
  const endRef = useRef<HTMLDivElement>(null);
  const celebrate = useCelebrate(state === "won" ? puzzle.answer : null);

  useEffect(() => { endRef.current?.scrollIntoView({ block: "nearest", behavior: "smooth" }); }, [chat]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const g = guess.trim();
    if (!g) return;
    const next: Msg[] = [...chat, { from: "you", text: g }];
    if (g.toLowerCase() === puzzle.answer) {
      next.push({ from: "game", text: `Yes! The answer is "${puzzle.answer}". 🎉`, tone: "win" });
      setState("won");
    } else if (shownHints < puzzle.hints.length) {
      next.push({ from: "game", text: `Not yet! Clue ${shownHints + 1}: ${puzzle.hints[shownHints]}`, tone: "hint" });
      setShownHints((h) => h + 1);
    } else {
      next.push({ from: "game", text: `Good try! The answer was "${puzzle.answer}".`, tone: "lose" });
      setState("lost");
    }
    setChat(next);
    setGuess("");
  };
  const restart = () => {
    let p = pick(PUZZLES);
    while (p.answer === puzzle.answer) p = pick(PUZZLES);
    setPuzzle(p); setShownHints(1); setState("play"); setGuess("");
    setChat([{ from: "game", text: `Clue 1: ${p.hints[0]}`, tone: "hint" }]);
  };

  return (
    <div className="mx-auto flex max-w-md flex-col gap-4">
      <p className="text-center font-display text-lg font-semibold">Read the clue and guess the word. You get {puzzle.hints.length} clues.</p>
      <div className="card-flat max-h-80 space-y-2 overflow-y-auto p-3" aria-live="polite">
        {chat.map((m, i) => (
          <div key={i} className={`flex ${m.from === "you" ? "justify-end" : "justify-start"}`}>
            <p className={`max-w-[85%] rounded-2xl px-4 py-2 text-lg ${m.from === "you" ? "rounded-br-md bg-grape-500 text-white" : m.tone === "win" ? "rounded-bl-md bg-mint-50 font-bold text-mint-700" : m.tone === "lose" ? "rounded-bl-md bg-coral-50 font-bold text-coral-700" : "rounded-bl-md bg-sky-50 text-ink"}`}>
              <span className="sr-only">{m.from === "you" ? "You: " : "Game: "}</span>{m.text}
            </p>
          </div>
        ))}
        <div ref={endRef} />
      </div>
      {state === "play" ? (
        <form onSubmit={submit} className="flex gap-2">
          <label className="flex-1"><span className="sr-only">Your guess</span>
            <input className="field" value={guess} onChange={(e) => setGuess(e.target.value)} placeholder="Type your guess" autoComplete="off" autoCapitalize="none" />
          </label>
          <button type="submit" className="btn btn-primary" disabled={!guess.trim()}>Guess</button>
        </form>
      ) : (
        <div className="flex flex-col items-center gap-3">
          <Banner tone={state === "won" ? "win" : "lose"}>{state === "won" ? "You solved it!" : "Better luck with the next one!"}</Banner>
          <button type="button" className="btn btn-primary" onClick={restart}>Next word</button>
        </div>
      )}
      <Confetti show={celebrate} />
    </div>
  );
}
