"use client";

import { useCallback, useEffect, useState } from "react";
import { Banner, Confetti, pick, useCelebrate } from "./kit";

const WORDS = [
  { word: "apple", hint: "A crunchy fruit" }, { word: "brain", hint: "You think with it" },
  { word: "beautiful", hint: "Very pretty" }, { word: "banana", hint: "A yellow fruit" },
  { word: "sunshine", hint: "Light from the sky" }, { word: "cool", hint: "A little cold, or awesome" },
  { word: "yes", hint: "The opposite of no" }, { word: "congratulations", hint: "What you say when someone wins" },
  { word: "rainbow", hint: "Colors in the sky after rain" }, { word: "dinosaur", hint: "A giant from long ago" },
  { word: "kindness", hint: "Being nice to others" }, { word: "rocket", hint: "It flies to space" },
];
const LIVES = 6;
const LETTERS = "abcdefghijklmnopqrstuvwxyz".split("");

export default function Hangman() {
  const [round, setRound] = useState(() => pick(WORDS));
  const [guessed, setGuessed] = useState<string[]>([]);
  const wrong = guessed.filter((l) => !round.word.includes(l)).length;
  const won = round.word.split("").every((l) => guessed.includes(l));
  const lost = wrong >= LIVES;
  const over = won || lost;
  const celebrate = useCelebrate(won ? round.word : null);

  const guess = useCallback((l: string) => {
    if (over) return;
    setGuessed((g) => (g.includes(l) ? g : [...g, l]));
  }, [over]);

  // A real keyboard works too.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const t = e.target as HTMLElement | null;
      if (t && ["INPUT", "TEXTAREA", "SELECT"].includes(t.tagName)) return;
      const k = e.key.toLowerCase();
      if (/^[a-z]$/.test(k)) guess(k);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [guess]);

  const again = () => { let n = pick(WORDS); while (n.word === round.word) n = pick(WORDS); setRound(n); setGuessed([]); };

  return (
    <div className="mx-auto flex max-w-lg flex-col items-center gap-4">
      <p className="text-2xl" role="img" aria-label={`${LIVES - wrong} of ${LIVES} hearts left`}>
        {Array.from({ length: LIVES }, (_, i) => <span key={i} aria-hidden="true" className={i < LIVES - wrong ? "" : "opacity-25 grayscale"}>❤️</span>)}
      </p>
      <p className="chip">Hint: {round.hint}</p>
      <p className="flex flex-wrap justify-center gap-1.5">
        <span className="sr-only">{`Word: ${round.word.split("").map((l) => (guessed.includes(l) || lost ? l : "blank")).join(", ")}`}</span>
        {round.word.split("").map((l, i) => (
          <span key={i} aria-hidden="true" className={`grid h-12 w-9 place-items-center border-b-4 font-display text-3xl font-bold uppercase sm:w-10 ${guessed.includes(l) ? "border-ink" : lost ? "border-coral-500 text-coral-600" : "border-ink/30"}`}>
            {guessed.includes(l) || lost ? l : ""}
          </span>
        ))}
      </p>
      {over ? <Banner tone={won ? "win" : "lose"}>{won ? "You got it! 🎉" : `Out of hearts! The word was "${round.word}".`}</Banner>
        : <p className="font-display text-lg font-semibold">Pick a letter</p>}
      {!over && (
        <div className="grid w-full grid-cols-7 gap-1.5 sm:gap-2">
          {LETTERS.map((l) => {
            const used = guessed.includes(l);
            const good = used && round.word.includes(l);
            return (
              <button key={l} type="button" onClick={() => guess(l)} disabled={used} aria-label={`Letter ${l.toUpperCase()}${used ? (good ? ", in the word" : ", not in the word") : ""}`}
                className={`min-h-12 rounded-xl border-2 font-display text-xl font-bold uppercase transition ${used ? (good ? "border-mint-600 bg-mint-50 text-mint-700" : "border-ink/10 bg-paper-deep text-ink-mute line-through") : "border-ink bg-white shadow-pop-sm hover:bg-sun-50 active:translate-y-[2px] active:shadow-none"}`}>
                {l}
              </button>
            );
          })}
        </div>
      )}
      {over && <button type="button" className="btn btn-primary" onClick={again}>Play again</button>}
      <Confetti show={celebrate} />
    </div>
  );
}
