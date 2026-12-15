"use client";

import { useState } from "react";

interface Question { id: number; type: "single" | "multiple" | "text"; question: string; options?: string[]; required?: boolean }

const QUESTIONS: Question[] = [
  { id: 1, type: "single", question: "What is your favorite programming language?", options: ["JavaScript", "Python", "Java", "C++", "TypeScript"], required: true },
  { id: 2, type: "multiple", question: "Which of these frameworks have you used?", options: ["React", "Angular", "Vue", "Svelte", "Next.js"], required: true },
  { id: 3, type: "single", question: "How many years of programming experience do you have?", options: ["Less than 1 year", "1–2 years", "3–5 years", "More than 5 years"], required: true },
  { id: 4, type: "single", question: "Which code editor do you prefer?", options: ["VS Code", "IntelliJ IDEA", "Sublime Text", "Vim / Neovim", "Other"], required: true },
  { id: 5, type: "multiple", question: "What are your favorite libraries or tools?", options: ["Lodash", "Axios", "Redux", "Tailwind CSS", "Jest"], required: true },
  { id: 6, type: "single", question: "Which backend technology do you use most?", options: ["Node.js", "Django", "Ruby on Rails", "Flask", "Spring Boot"], required: true },
  { id: 7, type: "text", question: "Describe your journey into programming." },
  { id: 8, type: "single", question: "Do you prefer frontend or backend development?", options: ["Frontend", "Backend", "Full stack"], required: true },
  { id: 9, type: "multiple", question: "Which other languages do you enjoy?", options: ["JavaScript", "Python", "C#", "Ruby", "Swift"], required: true },
  { id: 10, type: "text", question: "What is one piece of advice you would give to new programmers?" },
];

type Answers = Record<number, string | string[]>;

export default function Survey() {
  const [answers, setAnswers] = useState<Answers>({});
  const [missing, setMissing] = useState<number[]>([]);
  const [submitted, setSubmitted] = useState(false);

  const set = (id: number, v: string | string[]) => setAnswers((a) => ({ ...a, [id]: v }));
  const toggle = (id: number, opt: string) => {
    const cur = Array.isArray(answers[id]) ? (answers[id] as string[]) : [];
    set(id, cur.includes(opt) ? cur.filter((o) => o !== opt) : [...cur, opt]);
  };
  const empty = (v: string | string[] | undefined) => !v || (Array.isArray(v) ? v.length === 0 : !v.trim());
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const m = QUESTIONS.filter((q) => q.required && empty(answers[q.id])).map((q) => q.id);
    setMissing(m);
    if (m.length) { document.getElementById(`q-${m[0]}`)?.scrollIntoView({ behavior: "smooth", block: "center" }); return; }
    setSubmitted(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  if (submitted) {
    return (
      <div className="mx-auto max-w-xl space-y-3">
        <p role="status" className="rounded-2xl border-2 border-mint-600 bg-mint-50 p-4 font-display text-xl font-semibold text-mint-700">Thank you for taking the survey! Here are your answers.</p>
        {QUESTIONS.map((q) => (
          <div key={q.id} className="card-flat p-4">
            <p className="font-bold">{q.question}</p>
            <p className="text-ink-soft">{empty(answers[q.id]) ? "No answer" : Array.isArray(answers[q.id]) ? (answers[q.id] as string[]).join(", ") : answers[q.id]}</p>
          </div>
        ))}
        <p className="text-sm text-ink-mute">Your answers stay in this browser tab. Nothing is sent anywhere.</p>
        <button type="button" className="btn btn-primary" onClick={() => { setAnswers({}); setSubmitted(false); }}>Take it again</button>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="mx-auto max-w-xl space-y-3" noValidate>
      <p className="text-ink-soft">We&apos;d love to hear from you. Questions with * are required. Answers stay in this browser tab and aren&apos;t sent anywhere.</p>
      {QUESTIONS.map((q) => {
        const bad = missing.includes(q.id) && empty(answers[q.id]);
        return (
          <fieldset key={q.id} id={`q-${q.id}`} className={`card-flat p-4 ${bad ? "border-coral-500" : ""}`} aria-invalid={bad || undefined}>
            <legend className="sr-only">{q.question}</legend>
            <p className="mb-2 font-bold" aria-hidden="true">{q.id}. {q.question}{q.required && <span className="text-coral-600"> *</span>}</p>
            {q.type === "text" ? (
              <label className="block"><span className="sr-only">{q.question}</span>
                <textarea className="field min-h-28" value={(answers[q.id] as string) ?? ""} onChange={(e) => set(q.id, e.target.value)} />
              </label>
            ) : (
              <div className="grid gap-1.5 sm:grid-cols-2">
                {q.options!.map((o) => {
                  const on = q.type === "single" ? answers[q.id] === o : Array.isArray(answers[q.id]) && (answers[q.id] as string[]).includes(o);
                  return (
                    <label key={o} className={`flex min-h-11 cursor-pointer items-center gap-3 rounded-xl border-2 px-3 py-2 ${on ? "border-grape-500 bg-grape-50" : "border-ink/10 bg-white"}`}>
                      <input type={q.type === "single" ? "radio" : "checkbox"} name={`q${q.id}`} checked={on} onChange={() => (q.type === "single" ? set(q.id, o) : toggle(q.id, o))} className="h-5 w-5 accent-grape-600" />
                      <span>{o}</span>
                    </label>
                  );
                })}
              </div>
            )}
            {bad && <p className="mt-2 text-sm font-bold text-coral-700">Please answer this one.</p>}
          </fieldset>
        );
      })}
      {missing.length > 0 && <p role="alert" className="font-bold text-coral-700">Please answer the {missing.length} required question{missing.length === 1 ? "" : "s"} marked in red.</p>}
      <button type="submit" className="btn btn-primary">Submit survey</button>
    </form>
  );
}
