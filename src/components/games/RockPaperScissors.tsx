"use client";

import { useState } from "react";
import { Banner, Confetti, Scoreboard, pick, useCelebrate } from "./kit";

type Choice = "Rock" | "Paper" | "Scissors";
const CHOICES: { name: Choice; image: string; emoji: string }[] = [
  { name: "Rock", image: "/images/games/rock.webp", emoji: "✊" },
  { name: "Paper", image: "/images/games/paper.webp", emoji: "✋" },
  { name: "Scissors", image: "/images/games/scissor.webp", emoji: "✌️" },
];
const BEATS: Record<Choice, Choice> = { Rock: "Scissors", Paper: "Rock", Scissors: "Paper" };

export function rpsWinner(you: Choice, ai: Choice): "you" | "ai" | "draw" {
  if (you === ai) return "draw";
  return BEATS[you] === ai ? "you" : "ai";
}

export default function RockPaperScissors() {
  const [round, setRound] = useState<{ you: Choice; ai: Choice; n: number } | null>(null);
  const [tally, setTally] = useState({ you: 0, ai: 0, draw: 0 });
  const result = round ? rpsWinner(round.you, round.ai) : null;
  const celebrate = useCelebrate(result === "you" ? round?.n : null, 1800);

  const play = (you: Choice) => {
    const ai = pick(CHOICES).name;
    const w = rpsWinner(you, ai);
    setTally((t) => ({ ...t, [w]: t[w] + 1 }));
    setRound((r) => ({ you, ai, n: (r?.n ?? 0) + 1 }));
  };
  const card = (c: Choice, who: string, tone: string) => {
    const ch = CHOICES.find((x) => x.name === c)!;
    return (
      <div className={`flex flex-1 flex-col items-center gap-1 rounded-2xl border-2 p-3 ${tone}`}>
        <span className="text-sm font-bold uppercase tracking-wide text-ink-mute">{who}</span>
        <img src={ch.image} alt="" width={72} height={72} className="h-[72px] w-[72px] rounded-xl object-cover" />
        <span className="font-display text-lg font-semibold">{c}</span>
      </div>
    );
  };

  return (
    <div className="mx-auto flex max-w-md flex-col items-center gap-4">
      <Scoreboard items={[{ label: "You", value: tally.you, tone: "bg-mint-50" }, { label: "Draws", value: tally.draw }, { label: "Computer", value: tally.ai, tone: "bg-coral-50" }]} />
      <p className="font-display text-lg font-semibold">Pick one:</p>
      <div className="grid w-full grid-cols-3 gap-3">
        {CHOICES.map((c) => (
          <button key={c.name} type="button" onClick={() => play(c.name)} aria-label={c.name}
            className="flex flex-col items-center gap-1 rounded-2xl border-2 border-ink bg-white p-2 shadow-pop-sm transition hover:bg-sun-50 active:translate-y-[2px] active:shadow-none">
            <img src={c.image} alt="" width={88} height={88} className="aspect-square w-full max-w-24 rounded-xl object-cover" />
            <span className="font-display text-lg font-semibold" aria-hidden="true">{c.emoji} {c.name}</span>
          </button>
        ))}
      </div>
      {round && result && (
        <>
          <div className="flex w-full items-stretch gap-3">
            {card(round.you, "You", result === "you" ? "border-mint-600 bg-mint-50" : "border-ink/15 bg-white")}
            <span className="self-center font-display text-xl font-bold text-ink-mute">vs</span>
            {card(round.ai, "Computer", result === "ai" ? "border-coral-500 bg-coral-50" : "border-ink/15 bg-white")}
          </div>
          <Banner tone={result === "you" ? "win" : result === "ai" ? "lose" : "info"}>
            {result === "you" ? `You win! ${round.you} beats ${round.ai}. 🎉` : result === "ai" ? `Computer wins: ${round.ai} beats ${round.you}.` : "It's a draw!"}
          </Banner>
        </>
      )}
      <Confetti show={celebrate} />
    </div>
  );
}
