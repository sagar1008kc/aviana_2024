import type { Attempt } from "./types";

/**
 * Wall-clock based timing. Remaining time is always recomputed from stored
 * timestamps (startedAt, pausedMs, pausedAt) — never from an interval counter
 * — so refreshes, sleeping tabs and throttled timers can't drift the clock.
 */
export function elapsedMs(a: Pick<Attempt, "startedAt" | "pausedMs" | "pausedAt">, now: number): number {
  const end = a.pausedAt ?? now;
  return Math.max(0, end - a.startedAt - a.pausedMs);
}

export function remainingMs(a: Pick<Attempt, "startedAt" | "pausedMs" | "pausedAt" | "timeLimitMs">, now: number): number | null {
  if (a.timeLimitMs == null) return null;
  return Math.max(0, a.timeLimitMs - elapsedMs(a, now));
}

export function isExpired(a: Pick<Attempt, "startedAt" | "pausedMs" | "pausedAt" | "timeLimitMs">, now: number): boolean {
  const r = remainingMs(a, now);
  return r !== null && r <= 0;
}

/** Start a break: the clock stops while questions are hidden. */
export function pause<T extends Pick<Attempt, "pausedAt" | "breaksTaken">>(a: T, now: number): T {
  if (a.pausedAt !== null) return a;
  return { ...a, pausedAt: now, breaksTaken: a.breaksTaken + 1 };
}

export function resume<T extends Pick<Attempt, "pausedAt" | "pausedMs">>(a: T, now: number): T {
  if (a.pausedAt === null) return a;
  return { ...a, pausedMs: a.pausedMs + Math.max(0, now - a.pausedAt), pausedAt: null };
}

export function formatClock(ms: number): string {
  const total = Math.ceil(ms / 1000);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const mm = String(m).padStart(h ? 2 : 1, "0");
  return h ? `${h}:${mm}:${String(s).padStart(2, "0")}` : `${mm}:${String(s).padStart(2, "0")}`;
}

export function formatDuration(ms: number): string {
  const mins = Math.floor(ms / 60000);
  const secs = Math.round((ms % 60000) / 1000);
  if (mins === 0) return `${secs} sec`;
  if (mins < 60) return `${mins} min ${secs} sec`;
  return `${Math.floor(mins / 60)} hr ${mins % 60} min`;
}
