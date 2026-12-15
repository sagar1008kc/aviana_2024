import type { Question } from "@/content/types";
import type { Response } from "./types";

export function normalizeText(s: string): string {
  return s.trim().toLowerCase().replace(/\s+/g, " ").replace(/[.!]+$/, "");
}

/** Parse a typed number leniently: "1,250", "$3.50", " 42 ", "-7", ".5". */
export function parseNumber(raw: string): number | null {
  const cleaned = raw.trim().replace(/[$,\s]/g, "").replace(/^\+/, "");
  if (!/^-?(\d+\.?\d*|\.\d+)$/.test(cleaned)) return null;
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : null;
}

/** Whether the learner has given any answer (used for "unanswered" counts). */
export function isAnswered(r: Response | undefined): boolean {
  if (!r) return false;
  switch (r.kind) {
    case "option": return !!r.optionId;
    case "options": return r.optionIds.length > 0;
    case "boolean": return true;
    case "text": return r.value.trim().length > 0;
    case "number": return r.value.trim().length > 0;
    case "matching": return Object.values(r.pairs).some(Boolean);
    case "ordering": return r.order.length > 0;
  }
}

/** Deterministic, AI-free answer evaluation. */
export function evaluate(q: Question, r: Response | undefined): boolean {
  if (!r || !isAnswered(r)) return false;
  const a = q.answer;
  switch (a.kind) {
    case "option":
      return r.kind === "option" && r.optionId === a.optionId;
    case "options": {
      if (r.kind !== "options") return false;
      const want = new Set(a.optionIds);
      return r.optionIds.length === want.size && r.optionIds.every((id) => want.has(id));
    }
    case "boolean":
      return r.kind === "boolean" && r.value === a.value;
    case "text": {
      if (r.kind !== "text" && r.kind !== "number") return false;
      const given = normalizeText(r.value);
      if (a.accepted.some((s) => normalizeText(s) === given)) return true;
      // Numeric blanks: accept equivalent numbers ("06" == "6").
      const n = parseNumber(r.value);
      return n !== null && a.accepted.some((s) => parseNumber(s) === n);
    }
    case "number": {
      if (r.kind !== "number" && r.kind !== "text") return false;
      const n = parseNumber(r.value);
      if (n === null) return false;
      return Math.abs(n - a.value) <= (a.tolerance ?? 1e-9);
    }
    case "ordering":
      return r.kind === "ordering" && r.order.length === a.order.length && r.order.every((x, i) => x === a.order[i]);
    case "matching":
      return r.kind === "matching" && a.pairs.every((p) => r.pairs[p.left] === p.right);
  }
}

/** Human-readable correct answer, shown after submission. */
export function correctAnswerText(q: Question): string {
  const a = q.answer;
  switch (a.kind) {
    case "option": return q.options?.find((o) => o.id === a.optionId)?.text ?? "";
    case "options": return (q.options ?? []).filter((o) => a.optionIds.includes(o.id)).map((o) => o.text).join(", ");
    case "boolean": return a.value ? "True" : "False";
    case "text": return a.accepted[0];
    case "number": return `${a.value.toLocaleString("en-US", { maximumFractionDigits: 3 })}${q.unit ? ` ${q.unit}` : ""}`;
    case "ordering": return a.order.join(" → ");
    case "matching": return a.pairs.map((p) => `${p.left} → ${p.right}`).join("; ");
  }
}

export function responseText(q: Question, r: Response | undefined): string {
  if (!r || !isAnswered(r)) return "No answer";
  switch (r.kind) {
    case "option": return q.options?.find((o) => o.id === r.optionId)?.text ?? "";
    case "options": return (q.options ?? []).filter((o) => r.optionIds.includes(o.id)).map((o) => o.text).join(", ");
    case "boolean": return r.value ? "True" : "False";
    case "text": case "number": return r.value;
    case "ordering": return r.order.join(" → ");
    case "matching": return Object.entries(r.pairs).map(([l, rr]) => `${l} → ${rr}`).join("; ");
  }
}
