"use client";

import { useId } from "react";
import type { Question } from "@/content/types";
import type { Response } from "@/lib/types";
import { MediaView } from "./MediaView";
import { Icon } from "./Icon";
import { ReadButton, useReadAloud } from "./academy";

interface Props {
  question: Question;
  response: Response | undefined;
  onChange: (r: Response) => void;
  optionOrder?: string[];
  itemOrder?: string[];
  /** Lock inputs (after checking an answer or when reviewing). */
  locked?: boolean;
  /** Show correct/incorrect marks on choices. */
  reveal?: boolean;
  number?: number;
}

const STYLE_LABEL: Partial<Record<Question["style"], string>> = {
  "word-problem": "Word problem",
  "reading-comprehension": "Read & answer",
  diagram: "Diagram",
  image: "Look closely",
  "interactive-math": "Puzzle it out",
  "logic-puzzle": "Logic puzzle",
  scenario: "Scenario",
  "code-sequencing": "Code sequence",
};

export function QuestionView({ question: q, response, onChange, optionOrder, itemOrder, locked, reveal, number }: Props) {
  const promptId = useId();
  const read = useReadAloud();
  // Read the passage, the question and the choices, for children still learning to read.
  const shown = (optionOrder ?? (q.options ?? []).map((o) => o.id)).map((id) => q.options?.find((o) => o.id === id)?.text).filter(Boolean);
  const choices = q.type === "true-false" ? "True, or false?" : shown.length ? `The choices are: ${shown.join(", ")}.` : "";
  const spoken = [q.passage, q.prompt, choices].filter(Boolean).join(" ");
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-2">
        {number !== undefined && <span className="chip bg-grape-100 text-grape-700">Question {number}</span>}
        {STYLE_LABEL[q.style] && <span className="chip">{STYLE_LABEL[q.style]}</span>}
        <span className="ml-auto"><ReadButton text={spoken} read={read} /></span>
      </div>
      {q.passage && (
        <div className="rounded-2xl border-l-8 border-sky-500 bg-sky-50 p-4 text-lg leading-relaxed">
          <p className="eyebrow mb-1 text-sky-700">Read this</p>
          <p>{q.passage}</p>
        </div>
      )}
      <h2 id={promptId} className="text-balance font-display text-2xl font-semibold leading-snug sm:text-[28px]">{q.prompt}</h2>
      {q.media && <MediaView media={q.media} />}
      <Answer q={q} response={response} onChange={onChange} optionOrder={optionOrder} itemOrder={itemOrder} locked={locked} reveal={reveal} promptId={promptId} />
    </div>
  );
}

function Answer({ q, response, onChange, optionOrder, itemOrder, locked, reveal, promptId }: Omit<Props, "question"> & { q: Question; promptId: string }) {
  switch (q.type) {
    case "multiple-choice":
    case "true-false":
      return <SingleChoice q={q} response={response} onChange={onChange} optionOrder={optionOrder} locked={locked} reveal={reveal} promptId={promptId} />;
    case "multiple-select":
      return <MultiChoice q={q} response={response} onChange={onChange} optionOrder={optionOrder} locked={locked} reveal={reveal} promptId={promptId} />;
    case "numeric":
    case "fill-blank":
      return <TypedAnswer q={q} response={response} onChange={onChange} locked={locked} promptId={promptId} />;
    case "ordering":
      return <Ordering q={q} response={response} onChange={onChange} itemOrder={itemOrder} locked={locked} reveal={reveal} />;
    case "matching":
      return <Matching q={q} response={response} onChange={onChange} locked={locked} />;
  }
}

function choiceClass(selected: boolean, state: "correct" | "wrong" | "none") {
  if (state === "correct") return "border-mint-600 bg-mint-100";
  if (state === "wrong") return "border-coral-600 bg-coral-100";
  return selected ? "border-grape-600 bg-grape-100 shadow-pop-sm" : "border-ink/20 bg-white hover:border-grape-500";
}

function SingleChoice({ q, response, onChange, optionOrder, locked, reveal, promptId }: Omit<Props, "question"> & { q: Question; promptId: string }) {
  const tf = q.type === "true-false";
  const opts = tf
    ? [{ id: "true", text: "True" }, { id: "false", text: "False" }]
    : (optionOrder ?? q.options!.map((o) => o.id)).map((id) => q.options!.find((o) => o.id === id)!).filter(Boolean);
  const selectedId = tf ? (response?.kind === "boolean" ? String(response.value) : undefined) : response?.kind === "option" ? response.optionId : undefined;
  const correctId = tf ? (q.answer.kind === "boolean" ? String(q.answer.value) : "") : q.answer.kind === "option" ? q.answer.optionId : "";
  const name = `q-${q.id}`;
  return (
    <div role="radiogroup" aria-labelledby={promptId} className={`grid gap-3 ${tf ? "grid-cols-2" : "sm:grid-cols-2"}`}>
      {opts.map((o, i) => {
        const selected = selectedId === o.id;
        const state = reveal ? (o.id === correctId ? "correct" : selected ? "wrong" : "none") : "none";
        return (
          <label key={o.id} className={`relative flex min-h-16 cursor-pointer items-center gap-3 rounded-2xl border-[3px] px-4 py-3 text-lg font-bold transition-colors has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-sky-500 ${choiceClass(selected, state)} ${locked ? "cursor-default" : ""}`}>
            <input type="radio" name={name} value={o.id} checked={selected} disabled={locked} className="sr-only"
              onChange={() => onChange(tf ? { kind: "boolean", value: o.id === "true" } : { kind: "option", optionId: o.id })} />
            <span aria-hidden="true" className={`grid h-9 w-9 shrink-0 place-items-center rounded-full border-2 border-ink font-display text-base ${selected ? "bg-grape-500 text-white" : "bg-paper"}`}>
              {tf ? (o.id === "true" ? "✓" : "✗") : String.fromCharCode(65 + i)}
            </span>
            <span className="flex-1">{o.text}</span>
            {state === "correct" && <Icon name="check" className="text-mint-700" aria-label="correct answer" />}
            {state === "wrong" && <Icon name="x" className="text-coral-700" />}
          </label>
        );
      })}
    </div>
  );
}

function MultiChoice({ q, response, onChange, optionOrder, locked, reveal, promptId }: Omit<Props, "question"> & { q: Question; promptId: string }) {
  const opts = (optionOrder ?? q.options!.map((o) => o.id)).map((id) => q.options!.find((o) => o.id === id)!).filter(Boolean);
  const selected = new Set(response?.kind === "options" ? response.optionIds : []);
  const correct = new Set(q.answer.kind === "options" ? q.answer.optionIds : []);
  return (
    <fieldset aria-labelledby={promptId}>
      <p className="mb-2 text-sm font-bold text-ink-soft">Choose all that are correct.</p>
      <div className="grid gap-3 sm:grid-cols-2">
        {opts.map((o) => {
          const isSel = selected.has(o.id);
          const state = reveal ? (correct.has(o.id) ? "correct" : isSel ? "wrong" : "none") : "none";
          return (
            <label key={o.id} className={`flex min-h-16 cursor-pointer items-center gap-3 rounded-2xl border-[3px] px-4 py-3 text-lg font-bold has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-sky-500 ${choiceClass(isSel, state)}`}>
              <input type="checkbox" checked={isSel} disabled={locked} className="sr-only"
                onChange={() => {
                  const next = new Set(selected);
                  if (isSel) next.delete(o.id); else next.add(o.id);
                  onChange({ kind: "options", optionIds: [...next] });
                }} />
              <span aria-hidden="true" className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg border-2 border-ink ${isSel ? "bg-grape-500 text-white" : "bg-paper"}`}>{isSel && <Icon name="check" size={18} />}</span>
              <span className="flex-1">{o.text}</span>
              {state === "correct" && <Icon name="check" className="text-mint-700" />}
              {state === "wrong" && <Icon name="x" className="text-coral-700" />}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

function TypedAnswer({ q, response, onChange, locked, promptId }: Omit<Props, "question"> & { q: Question; promptId: string }) {
  const value = response && (response.kind === "number" || response.kind === "text") ? response.value : "";
  const numeric = q.type === "numeric" || (q.answer.kind === "text" && q.answer.accepted.every((a) => /^-?\d+(\.\d+)?$/.test(a)));
  const decimal = q.answer.kind === "number" && !Number.isInteger(q.answer.value);
  return (
    <div className="flex flex-wrap items-center gap-3">
      <label className="sr-only" htmlFor={`in-${q.id}`}>Your answer</label>
      <input id={`in-${q.id}`} aria-describedby={promptId} value={value} disabled={locked} autoComplete="off" spellCheck={false}
        inputMode={numeric ? (decimal || q.answer.kind === "number" ? "decimal" : "numeric") : "text"}
        onChange={(e) => onChange(q.type === "numeric" ? { kind: "number", value: e.target.value } : { kind: "text", value: e.target.value })}
        placeholder={numeric ? "Type a number" : "Type your answer"}
        className="field max-w-xs text-center font-display text-3xl font-semibold" />
      {q.unit && <span className="font-display text-xl font-semibold text-ink-soft">{q.unit}</span>}
    </div>
  );
}

function Ordering({ q, response, onChange, itemOrder, locked, reveal }: Omit<Props, "question"> & { q: Question }) {
  const order = response?.kind === "ordering" ? response.order : itemOrder ?? q.items ?? [];
  const answer = q.answer.kind === "ordering" ? q.answer.order : [];
  const move = (i: number, d: number) => {
    const j = i + d;
    if (j < 0 || j >= order.length) return;
    const next = [...order];
    [next[i], next[j]] = [next[j], next[i]];
    onChange({ kind: "ordering", order: next });
  };
  return (
    <div>
      <p className="mb-2 text-sm font-bold text-ink-soft">Use the arrow buttons to move items up or down.</p>
      <ol className="space-y-2" aria-label="Items to put in order">
        {order.map((item, i) => {
          const state = reveal ? (answer[i] === item ? "correct" : "wrong") : "none";
          return (
            <li key={item} className={`flex items-center gap-2 rounded-2xl border-[3px] bg-white p-2 pl-3 ${state === "correct" ? "border-mint-600 bg-mint-50" : state === "wrong" ? "border-coral-600 bg-coral-50" : "border-ink/20"}`}>
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-grape-100 font-display font-bold text-grape-700" aria-hidden="true">{i + 1}</span>
              <span className="flex-1 text-lg font-bold">{item}</span>
              <button type="button" className="btn btn-ghost btn-sm !min-h-11 !min-w-11 !px-2" disabled={locked || i === 0} onClick={() => move(i, -1)} aria-label={`Move "${item}" up`}><Icon name="chevronUp" /></button>
              <button type="button" className="btn btn-ghost btn-sm !min-h-11 !min-w-11 !px-2" disabled={locked || i === order.length - 1} onClick={() => move(i, 1)} aria-label={`Move "${item}" down`}><Icon name="chevronDown" /></button>
            </li>
          );
        })}
      </ol>
      {!locked && response?.kind !== "ordering" && (
        <button type="button" className="link mt-3 text-sm" onClick={() => onChange({ kind: "ordering", order })}>This order looks right — use it as my answer</button>
      )}
      <p className="sr-only" aria-live="polite">{response?.kind === "ordering" ? `Current order: ${order.join(", ")}` : ""}</p>
    </div>
  );
}

function Matching({ q, response, onChange, locked }: Omit<Props, "question"> & { q: Question }) {
  if (q.answer.kind !== "matching") return null;
  const pairs = response?.kind === "matching" ? response.pairs : {};
  const rights = [...q.answer.pairs.map((p) => p.right)].sort();
  return (
    <div className="space-y-3">
      {q.answer.pairs.map((p) => (
        <label key={p.left} className="flex flex-wrap items-center gap-3 rounded-2xl border-2 border-ink/20 bg-white p-3">
          <span className="min-w-32 text-lg font-bold">{p.left}</span>
          <Icon name="arrowRight" />
          <select className="field flex-1" disabled={locked} value={pairs[p.left] ?? ""} onChange={(e) => onChange({ kind: "matching", pairs: { ...pairs, [p.left]: e.target.value } })}>
            <option value="">Choose…</option>
            {rights.map((r) => <option key={r} value={r}>{r}</option>)}
          </select>
        </label>
      ))}
    </div>
  );
}
