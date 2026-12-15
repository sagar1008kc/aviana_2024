"use client";

import { useMemo, useState } from "react";
import type { CharacterId, CheckQuestion } from "@/content/powers";
import { CHARACTERS } from "@/content/powers";
import type { Tier } from "@/lib/powers";
import { Avatar, BadgeRosette, Confetti, ReadButton, useReadAloud, type Face } from "./academy";
import { Icon } from "./Icon";

function shuffled<T>(xs: T[]): T[] {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * Runs a set of scenario questions. Wrong answers show kind feedback and the
 * child can try again (learning), but `firstTry` records whether each was right
 * on the first pick (used for boss and review scoring).
 */
export function ChoiceRunner({ questions, hero, mentor, onFinish, label, shuffle = true }: {
  questions: CheckQuestion[];
  hero: CharacterId;
  mentor: CharacterId;
  onFinish: (firstTry: boolean[]) => void;
  label: (i: number, n: number) => string;
  shuffle?: boolean;
}) {
  const qs = useMemo(() => (shuffle ? shuffled(questions) : questions).map((q) => ({ ...q, options: shuffle ? shuffled(q.options) : q.options })), [questions, shuffle]);
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [tries, setTries] = useState<number[]>([]);
  const [firstTry, setFirstTry] = useState<boolean[]>([]);
  const read = useReadAloud();
  const q = qs[i];
  const correctPicked = picked !== null && q.options[picked].correct;
  const face: Face = picked === null ? "think" : correctPicked ? "happy" : "sad";

  const choose = (k: number) => {
    if (correctPicked) return;
    setPicked(k);
    if (!tries.includes(i)) {
      setTries([...tries, i]);
      setFirstTry([...firstTry, q.options[k].correct]);
    }
  };
  const next = () => {
    if (i === qs.length - 1) { onFinish(firstTry); return; }
    setI(i + 1);
    setPicked(null);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-extrabold text-ink-mute">{label(i, qs.length)}</p>
        <div className="flex gap-1" aria-hidden="true">{qs.map((_, k) => <span key={k} className={`h-2.5 w-8 rounded-full ${k < i ? (firstTry[k] ? "bg-mint-500" : "bg-sun-500") : k === i ? "bg-grape-500" : "bg-ink/10"}`} />)}</div>
      </div>
      <div className="flex items-start gap-3">
        <Avatar who={hero} face={face} size={64} />
        <div className="flex-1 rounded-2xl rounded-tl-none border-2 border-ink bg-white p-4">
          <p className="font-display text-xl font-semibold leading-snug sm:text-2xl">{q.prompt}</p>
          <div className="mt-2"><ReadButton read={read} text={`${q.prompt} ${q.options.map((o, k) => `Choice ${k + 1}: ${o.text}.`).join(" ")}`} /></div>
        </div>
      </div>
      <div className="grid gap-2" role="group" aria-label="Choices">
        {q.options.map((o, k) => {
          const st = picked === k ? (o.correct ? "border-mint-600 bg-mint-100" : "border-coral-600 bg-coral-100 animate-wiggle") : correctPicked ? "border-ink/10 bg-white opacity-60" : "border-ink/20 bg-white hover:border-grape-500";
          return (
            <button key={o.text} type="button" onClick={() => choose(k)} disabled={correctPicked} className={`flex min-h-14 items-center gap-3 rounded-2xl border-[3px] px-4 py-2 text-left text-lg font-bold ${st}`}>
              <span aria-hidden="true" className="grid h-8 w-8 shrink-0 place-items-center rounded-full border-2 border-ink bg-paper font-display">{String.fromCharCode(65 + k)}</span>
              <span className="flex-1">{o.text}</span>
              {picked === k && (o.correct ? <Icon name="check" className="text-mint-700" /> : <Icon name="x" className="text-coral-700" />)}
            </button>
          );
        })}
      </div>
      {picked !== null && (
        <div className="flex items-start gap-3 animate-pop" role="status">
          <Avatar who={mentor} face={correctPicked ? "happy" : "think"} size={52} />
          <div className={`flex-1 rounded-2xl rounded-tl-none border-2 p-3 ${correctPicked ? "border-mint-600 bg-mint-50" : "border-sun-700 bg-sun-50"}`}>
            <p className="text-xs font-extrabold text-ink-mute">{CHARACTERS[mentor].name}</p>
            <p className="text-lg font-bold">{q.options[picked].feedback}</p>
            {!correctPicked && <p className="mt-1 text-sm font-extrabold text-sun-700">Try another choice!</p>}
          </div>
        </div>
      )}
      {correctPicked && <button className="btn btn-primary w-full" onClick={next} autoFocus>{i === qs.length - 1 ? "Finish" : "Next"} <Icon name="arrowRight" /></button>}
    </div>
  );
}

const TIER_TEXT: Record<Exclude<Tier, "none">, { title: string; line: string; pts: number }> = {
  bronze: { title: "Bronze badge unlocked!", line: "You played the scene and finished training.", pts: 10 },
  silver: { title: "Silver badge!", line: "You beat the Boss Challenge.", pts: 15 },
  gold: { title: "GOLD badge!", line: "You used this power in real life and remembered it days later. That's mastery!", pts: 25 },
};

export function BadgeCelebration({ badge, tier, onClose }: { badge: string; tier: Exclude<Tier, "none">; onClose: () => void }) {
  const t = TIER_TEXT[tier];
  return (
    <div className="fixed inset-0 z-40 grid place-items-center bg-ink/50 p-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-labelledby="cele-h">
      <Confetti />
      <div className="card flex w-full max-w-sm flex-col items-center gap-3 p-6 text-center animate-pop">
        <BadgeRosette name={badge} tier={tier} size={150} glow />
        <h2 id="cele-h" className="text-3xl font-bold">{t.title}</h2>
        <p className="font-display text-xl font-semibold text-grape-700">{badge}</p>
        <p className="text-lg text-ink-soft">{t.line}</p>
        <p className="chip bg-sun-100 text-sun-700">+{t.pts} power points</p>
        <button className="btn btn-primary w-full" onClick={onClose} autoFocus>Awesome!</button>
      </div>
    </div>
  );
}
