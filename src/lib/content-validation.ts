import type { AssessmentBlueprint, Question, QuestionBank } from "@/content/types";
import { getLevel } from "@/content/catalog";
import { getSkill } from "@/content/skills";

export interface ValidationIssue {
  questionId?: string;
  message: string;
}

/** Structural + answer-key checks for one question. */
export function validateQuestion(q: Question): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  const err = (message: string) => issues.push({ questionId: q.id, message });

  if (!q.id) err("missing id");
  if (!q.prompt?.trim()) err("missing prompt");
  if (!q.explanation?.trim()) err("missing explanation");
  if (!q.hint?.trim()) err("missing hint");
  if (!q.standards?.length) err("missing standards alignment");
  if (![1, 2, 3].includes(q.difficulty)) err("difficulty must be 1–3");
  if (!getSkill(q.skill)) err(`unknown skill ${q.skill}`);
  if (q.estimatedSeconds <= 0) err("estimatedSeconds must be positive");
  if (q.media && !("alt" in q.media && q.media.alt?.trim())) err("media requires alt text");

  const a = q.answer;
  switch (q.type) {
    case "multiple-choice": {
      if (a.kind !== "option") err("multiple-choice needs an option answer");
      if (!q.options || q.options.length < 2) err("needs at least 2 options");
      const texts = (q.options ?? []).map((o) => o.text.trim().toLowerCase());
      if (new Set(texts).size !== texts.length) err("duplicate option text");
      const ids = (q.options ?? []).map((o) => o.id);
      if (new Set(ids).size !== ids.length) err("duplicate option id");
      if (a.kind === "option" && !ids.includes(a.optionId)) err("answer option not in options");
      break;
    }
    case "multiple-select": {
      if (a.kind !== "options") err("multiple-select needs an options answer");
      const ids = (q.options ?? []).map((o) => o.id);
      if (a.kind === "options") {
        if (a.optionIds.length < 1) err("multiple-select needs at least one correct option");
        if (a.optionIds.some((id) => !ids.includes(id))) err("answer option not in options");
      }
      break;
    }
    case "true-false":
      if (a.kind !== "boolean") err("true-false needs a boolean answer");
      break;
    case "fill-blank":
      if (a.kind !== "text" || a.accepted.length === 0 || a.accepted.some((s) => !s.trim())) err("fill-blank needs accepted answers");
      break;
    case "numeric":
      if (a.kind !== "number" || !Number.isFinite(a.value)) err("numeric needs a finite number answer");
      break;
    case "ordering": {
      if (a.kind !== "ordering") err("ordering needs an order answer");
      else {
        const items = q.items ?? [];
        if (items.length < 2) err("ordering needs at least 2 items");
        const sameSet = items.length === a.order.length && [...items].sort().join("|") === [...a.order].sort().join("|");
        if (!sameSet) err("ordering items must match answer order");
        if (new Set(items).size !== items.length) err("duplicate ordering item");
      }
      break;
    }
    case "matching": {
      if (a.kind !== "matching" || a.pairs.length < 2) err("matching needs at least 2 pairs");
      else {
        const lefts = a.pairs.map((p) => p.left), rights = a.pairs.map((p) => p.right);
        if (new Set(lefts).size !== lefts.length || new Set(rights).size !== rights.length) err("matching pairs must be unique");
      }
      break;
    }
  }
  return issues;
}

export function validateBank(bank: QuestionBank): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  const ids = new Set<string>();
  const prompts = new Set<string>();
  for (const q of bank.questions) {
    if (ids.has(q.id)) issues.push({ questionId: q.id, message: "duplicate question id" });
    ids.add(q.id);
    const key = `${q.prompt}|${JSON.stringify(q.media ?? null)}|${q.passage ?? ""}`;
    if (prompts.has(key)) issues.push({ questionId: q.id, message: "duplicate question content" });
    prompts.add(key);
    if (q.subject !== bank.subject || q.grade !== bank.grade) issues.push({ questionId: q.id, message: "question subject/grade does not match bank" });
    issues.push(...validateQuestion(q));
  }
  return issues;
}

export interface Availability {
  available: boolean;
  reason?: string;
  /** Per-skill shortfalls, for authors. */
  shortfalls: { skill: string; difficulty?: number; needed: number; have: number }[];
}

/**
 * The gatekeeper: a formal assessment may start only if the blueprint is
 * complete for the level AND the bank has enough *approved* questions for
 * every blueprint slot. Never pads by repeating questions.
 */
export function checkAvailability(blueprint: AssessmentBlueprint | undefined, bank: QuestionBank | undefined): Availability {
  if (!blueprint) return { available: false, reason: "This level is still being built — check back soon!", shortfalls: [] };
  if (!bank) return { available: false, reason: "Questions for this level are still being written.", shortfalls: [] };
  const level = getLevel(blueprint.grade);
  if (!level) return { available: false, reason: "Unknown level.", shortfalls: [] };

  const total = blueprint.topics.reduce((s, t) => s + t.count, 0);
  if (total !== level.questionCount) {
    return { available: false, reason: `Blueprint has ${total} questions but Level ${level.level} needs ${level.questionCount}.`, shortfalls: [] };
  }

  const approved = bank.questions.filter((q) => q.status === "approved");
  const shortfalls: Availability["shortfalls"] = [];
  for (const topic of blueprint.topics) {
    const pool = approved.filter((q) => q.skill === topic.skill);
    if (pool.length < topic.count) shortfalls.push({ skill: topic.skill, needed: topic.count, have: pool.length });
    if (topic.difficultyMix) {
      const mixTotal = Object.values(topic.difficultyMix).reduce((s, n) => s + (n ?? 0), 0);
      if (mixTotal !== topic.count) shortfalls.push({ skill: topic.skill, needed: topic.count, have: mixTotal });
      for (const [d, n] of Object.entries(topic.difficultyMix)) {
        const have = pool.filter((q) => q.difficulty === Number(d)).length;
        if (have < (n ?? 0)) shortfalls.push({ skill: topic.skill, difficulty: Number(d), needed: n ?? 0, have });
      }
    }
  }
  if (shortfalls.length) return { available: false, reason: "Not enough approved questions yet for this level.", shortfalls };
  if (validateBank(bank).length) return { available: false, reason: "This question bank failed validation.", shortfalls };
  return { available: true, shortfalls };
}
