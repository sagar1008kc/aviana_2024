"use client";

import { useEffect, useRef, useState } from "react";
import { Banner, Confetti, Scoreboard, shuffle, useCelebrate } from "./kit";
import { TRIVIA_CATEGORIES } from "@/content/trivia";

interface Q { question: string; correct: string; answers: string[] }

const SECONDS = 30;
const MIX = "mix";

/** 10 questions from one topic, or a mix of every topic. */
function pickQuestions(category: string): Q[] {
  const pool = category === MIX ? TRIVIA_CATEGORIES.flatMap((c) => c.questions) : TRIVIA_CATEGORIES.find((c) => c.id === category)?.questions ?? [];
  return shuffle(pool).slice(0, 10).map((q) => ({ question: q.question, correct: q.correct, answers: shuffle([q.correct, ...q.wrong]) }));
}

export default function Trivia() {
  const [stage, setStage] = useState<"setup" | "play" | "done">("setup");
  const [category, setCategory] = useState(MIX);
  const [questions, setQuestions] = useState<Q[]>([]);
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [checked, setChecked] = useState(false);
  const [score, setScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(SECONDS);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const celebrate = useCelebrate(stage === "done" && score >= 7 ? "great" : null);

  const start = () => {
    setQuestions(pickQuestions(category));
    setIndex(0); setScore(0); setPicked(null); setChecked(false); setTimeLeft(SECONDS);
    setStage("play");
  };

  const check = () => {
    if (checked) return;
    setChecked(true);
    if (picked === questions[index].correct) setScore((s) => s + 1);
  };
  const next = () => {
    if (index + 1 >= questions.length) { setStage("done"); return; }
    setIndex((i) => i + 1); setPicked(null); setChecked(false); setTimeLeft(SECONDS);
  };

  // A gentle 30-second timer per question; when it runs out, the answer is shown.
  useEffect(() => {
    if (stage !== "play" || checked) return;
    if (timeLeft <= 0) { check(); return; }
    const t = setTimeout(() => setTimeLeft((s) => s - 1), 1000);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage, checked, timeLeft]);

  useEffect(() => { if (stage === "play") headingRef.current?.focus(); }, [stage, index]);

  if (stage === "setup") {
    return (
      <div className="mx-auto max-w-md space-y-4">
        <fieldset>
          <legend className="mb-2 font-display text-lg font-semibold">Pick a topic</legend>
          <div className="grid grid-cols-2 gap-2">
            {[{ id: MIX, name: "Mix it up", emoji: "🎲" }, ...TRIVIA_CATEGORIES].map((c) => (
              <label key={c.id} className={`flex min-h-12 cursor-pointer items-center gap-2 rounded-2xl border-2 px-3 font-display text-base font-semibold ${category === c.id ? "border-ink bg-sun-200" : "border-ink/15 bg-white"}`}>
                <input type="radio" name="topic" value={c.id} checked={category === c.id} onChange={() => setCategory(c.id)} className="sr-only" />
                <span aria-hidden="true">{c.emoji}</span>{c.name}
              </label>
            ))}
          </div>
        </fieldset>
        <button type="button" className="btn btn-primary w-full" onClick={start}>Play 10 questions</button>
      </div>
    );
  }

  if (stage === "done") {
    return (
      <div className="mx-auto flex max-w-md flex-col items-center gap-4 text-center">
        <Banner tone={score >= 7 ? "win" : "info"}>You scored {score} out of {questions.length}! {score >= 7 ? "Amazing! 🌟" : score >= 4 ? "Nice work!" : "Keep practising, you'll get there!"}</Banner>
        <div className="flex flex-wrap justify-center gap-2">
          <button type="button" className="btn btn-primary" onClick={start}>Play again</button>
          <button type="button" className="btn btn-ghost" onClick={() => setStage("setup")}>Change topic</button>
        </div>
        <Confetti show={celebrate} />
      </div>
    );
  }

  const q = questions[index];
  const topic = category === MIX ? "Mixed topics" : TRIVIA_CATEGORIES.find((c) => c.id === category)?.name;
  return (
    <div className="mx-auto max-w-xl space-y-4">
      <Scoreboard items={[{ label: "Question", value: `${index + 1}/${questions.length}` }, { label: "Score", value: score, tone: "bg-mint-50" }, { label: "Time", value: `${timeLeft}s`, tone: timeLeft <= 5 && !checked ? "bg-coral-50" : "bg-paper" }]} />
      <p className="text-center text-sm font-bold text-ink-mute">{topic}</p>
      <h2 ref={headingRef} tabIndex={-1} className="text-balance text-center text-2xl font-bold">{q.question}</h2>
      <div className="grid gap-2" role="radiogroup" aria-label="Answers">
        {q.answers.map((a) => {
          const isRight = checked && a === q.correct;
          const isWrong = checked && a === picked && a !== q.correct;
          return (
            <button key={a} type="button" role="radio" aria-checked={picked === a} disabled={checked} onClick={() => setPicked(a)}
              className={`flex min-h-14 items-center gap-3 rounded-2xl border-2 px-4 py-3 text-left text-lg font-semibold transition ${isRight ? "border-mint-600 bg-mint-50" : isWrong ? "border-coral-500 bg-coral-50" : picked === a ? "border-ink bg-sun-200" : "border-ink/15 bg-white hover:border-ink"}`}>
              <span className="flex-1">{a}</span>
              {isRight && <span aria-hidden="true">✅</span>}
              {isWrong && <span aria-hidden="true">❌</span>}
            </button>
          );
        })}
      </div>
      {checked && <Banner tone={picked === q.correct ? "win" : "lose"}>{picked === q.correct ? "Correct! 🎉" : picked ? `Not quite. The answer is ${q.correct}.` : `Time's up! The answer is ${q.correct}.`}</Banner>}
      <div className="flex justify-center">
        {checked
          ? <button type="button" className="btn btn-primary" onClick={next}>{index + 1 >= questions.length ? "See my score" : "Next question"}</button>
          : <button type="button" className="btn btn-primary" onClick={check} disabled={!picked}>Check answer</button>}
      </div>
    </div>
  );
}
