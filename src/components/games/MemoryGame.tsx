"use client";

import { useEffect, useState } from "react";
import { Banner, Confetti, Scoreboard, shuffle, useCelebrate } from "./kit";

const ANIMALS = [
  { name: "Ant", emoji: "🐜" }, { name: "Bug", emoji: "🐞" }, { name: "Cat", emoji: "🐱" },
  { name: "Dog", emoji: "🐶" }, { name: "Eel", emoji: "🐟" }, { name: "Fox", emoji: "🦊" },
];

interface Card { id: number; name: string; emoji: string; up: boolean; matched: boolean }
const deal = (): Card[] => shuffle([...ANIMALS, ...ANIMALS]).map((a, id) => ({ ...a, id, up: false, matched: false }));

export default function MemoryGame() {
  const [cards, setCards] = useState<Card[]>(() => deal());
  const [open, setOpen] = useState<number[]>([]);
  const [moves, setMoves] = useState(0);
  const done = cards.every((c) => c.matched);
  const celebrate = useCelebrate(done ? moves : null);

  useEffect(() => {
    if (open.length !== 2) return;
    const [a, b] = open;
    setMoves((m) => m + 1);
    if (cards[a].name === cards[b].name) {
      setCards((cs) => cs.map((c, i) => (i === a || i === b ? { ...c, matched: true } : c)));
      setOpen([]);
      return;
    }
    const t = setTimeout(() => {
      setCards((cs) => cs.map((c, i) => (i === a || i === b ? { ...c, up: false } : c)));
      setOpen([]);
    }, 900);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const flip = (i: number) => {
    if (open.length === 2 || cards[i].up || cards[i].matched) return;
    setCards((cs) => cs.map((c, j) => (j === i ? { ...c, up: true } : c)));
    setOpen((o) => [...o, i]);
  };
  const restart = () => { setCards(deal()); setOpen([]); setMoves(0); };
  const pairs = cards.filter((c) => c.matched).length / 2;

  return (
    <div className="mx-auto flex max-w-lg flex-col items-center gap-4">
      <Scoreboard items={[{ label: "Moves", value: moves }, { label: "Pairs", value: `${pairs}/${ANIMALS.length}`, tone: "bg-mint-50" }]} />
      {done ? <Banner tone="win">You found every pair in {moves} moves! 🎉</Banner> : <p className="text-center font-display text-lg font-semibold">Tap two cards. Find the matching animals.</p>}
      <div className="grid w-full grid-cols-4 gap-2 sm:gap-3">
        {cards.map((c, i) => {
          const shown = c.up || c.matched;
          return (
            <button key={c.id} type="button" onClick={() => flip(i)} disabled={c.matched}
              aria-label={shown ? `${c.name}${c.matched ? ", matched" : ""}` : `Card ${i + 1}, face down`}
              className={`flex aspect-[3/4] flex-col items-center justify-center gap-1 rounded-2xl border-2 border-ink shadow-pop-sm transition ${c.matched ? "bg-mint-50" : shown ? "bg-white" : "bg-grape-500 hover:bg-grape-600"}`}>
              {shown ? (
                <span className="animate-pop flex flex-col items-center" aria-hidden="true">
                  <span className="text-4xl sm:text-5xl">{c.emoji}</span>
                  <span className="font-display text-sm font-semibold">{c.name}</span>
                </span>
              ) : <span className="font-display text-3xl font-bold text-white" aria-hidden="true">?</span>}
            </button>
          );
        })}
      </div>
      <button type="button" className="btn btn-ghost" onClick={restart}>{done ? "Play again" : "Shuffle and restart"}</button>
      <Confetti show={celebrate} />
    </div>
  );
}
