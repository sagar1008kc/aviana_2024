"use client";

import { useEffect, useRef, useState } from "react";
import { Banner, Confetti, Scoreboard, shuffle, useCelebrate } from "./kit";

interface Q { question: string; correct: string; answers: string[] }

const CATEGORIES = [
  { id: "9", name: "General Knowledge" },
  { id: "27", name: "Animals" },
  { id: "17", name: "Science & Nature" },
  { id: "22", name: "Geography" },
  { id: "10", name: "Books" },
  { id: "11", name: "Film" },
  { id: "12", name: "Music" },
  { id: "18", name: "Computers" },
];
const SECONDS = 30;

/** Built-in questions, used when the online question library can't be reached. */
const OFFLINE: { question: string; correct: string; wrong: string[] }[] = [
  { question: "How many legs does a spider have?", correct: "8", wrong: ["6", "10", "4"] },
  { question: "Which planet is known as the Red Planet?", correct: "Mars", wrong: ["Venus", "Jupiter", "Saturn"] },
  { question: "What do bees make?", correct: "Honey", wrong: ["Milk", "Silk", "Butter"] },
  { question: "How many days are in a week?", correct: "7", wrong: ["5", "6", "10"] },
  { question: "What is the largest ocean on Earth?", correct: "Pacific Ocean", wrong: ["Atlantic Ocean", "Indian Ocean", "Arctic Ocean"] },
  { question: "Which animal is the tallest in the world?", correct: "Giraffe", wrong: ["Elephant", "Horse", "Camel"] },
  { question: "What color do you get when you mix blue and yellow?", correct: "Green", wrong: ["Purple", "Orange", "Pink"] },
  { question: "How many continents are there?", correct: "7", wrong: ["5", "6", "8"] },
  { question: "What gas do plants take in from the air?", correct: "Carbon dioxide", wrong: ["Oxygen", "Helium", "Nitrogen"] },
  { question: "Which shape has three sides?", correct: "Triangle", wrong: ["Square", "Circle", "Pentagon"] },
  { question: "What is frozen water called?", correct: "Ice", wrong: ["Steam", "Fog", "Dew"] },
  { question: "Which is the closest star to Earth?", correct: "The Sun", wrong: ["The Moon", "Polaris", "Sirius"] },
];

/** The trivia library sends HTML entities (&quot; &#039;). Decode them as plain text — never as HTML. */
function decode(s: string): string {
  const doc = new DOMParser().parseFromString(`<!doctype html><body>${s}`, "text/html");
  return doc.body.textContent ?? s;
}

async function loadQuestions(category: string, difficulty: string): Promise<{ questions: Q[]; offline: boolean }> {
  try {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 8000);
    const res = await fetch(`https://opentdb.com/api.php?amount=10&category=${category}&difficulty=${difficulty}&type=multiple`, { signal: ctrl.signal });
    clearTimeout(t);
    const data = await res.json();
    if (data.response_code !== 0 || !Array.isArray(data.results) || data.results.length === 0) throw new Error("no questions");
    const questions = data.results.map((r: { question: string; correct_answer: string; incorrect_answers: string[] }) => {
      const correct = decode(r.correct_answer);
      return { question: decode(r.question), correct, answers: shuffle([correct, ...r.incorrect_answers.map(decode)]) };
    });
    return { questions, offline: false };
  } catch {
    const questions = shuffle(OFFLINE).slice(0, 10).map((q) => ({ question: q.question, correct: q.correct, answers: shuffle([q.correct, ...q.wrong]) }));
    return { questions, offline: true };
  }
}

export default function Trivia() {
  const [stage, setStage] = useState<"setup" | "loading" | "play" | "done">("setup");
  const [category, setCategory] = useState("9");
  const [difficulty, setDifficulty] = useState("easy");
  const [questions, setQuestions] = useState<Q[]>([]);
  const [offline, setOffline] = useState(false);
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [checked, setChecked] = useState(false);
  const [score, setScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(SECONDS);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const celebrate = useCelebrate(stage === "done" && score >= 7 ? "great" : null);

  const start = async () => {
    setStage("loading");
    const { questions, offline } = await loadQuestions(category, difficulty);
    setQuestions(questions); setOffline(offline);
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

  if (stage === "setup" || stage === "loading") {
    return (
      <div className="mx-auto max-w-md space-y-4">
        <label className="block">
          <span className="mb-1 block font-display text-lg font-semibold">Topic</span>
          <select className="field" value={category} onChange={(e) => setCategory(e.target.value)}>
            {CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </label>
        <fieldset>
          <legend className="mb-1 font-display text-lg font-semibold">How hard?</legend>
          <div className="grid grid-cols-3 gap-2">
            {["easy", "medium", "hard"].map((d) => (
              <label key={d} className={`flex min-h-12 cursor-pointer items-center justify-center rounded-2xl border-2 font-display text-lg font-semibold capitalize ${difficulty === d ? "border-ink bg-sun-200" : "border-ink/15 bg-white"}`}>
                <input type="radio" name="difficulty" value={d} checked={difficulty === d} onChange={() => setDifficulty(d)} className="sr-only" />{d}
              </label>
            ))}
          </div>
        </fieldset>
        <button type="button" className="btn btn-primary w-full" onClick={start} disabled={stage === "loading"}>{stage === "loading" ? "Getting questions…" : "Play 10 questions"}</button>
        <p className="text-sm text-ink-mute">Questions come from the free Open Trivia Database. If it can&apos;t be reached, you&apos;ll get Avianaa&apos;s own questions instead.</p>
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
  const topic = CATEGORIES.find((c) => c.id === category)?.name;
  return (
    <div className="mx-auto max-w-xl space-y-4">
      <Scoreboard items={[{ label: "Question", value: `${index + 1}/${questions.length}` }, { label: "Score", value: score, tone: "bg-mint-50" }, { label: "Time", value: `${timeLeft}s`, tone: timeLeft <= 5 && !checked ? "bg-coral-50" : "bg-paper" }]} />
      <p className="text-center text-sm font-bold text-ink-mute">{offline ? "Avianaa questions" : `${topic} · ${difficulty}`}</p>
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
