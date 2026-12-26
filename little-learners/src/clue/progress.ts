/**
 * Clue Club progress: a small versioned record in localStorage, with an in-memory copy when storage is
 * missing, broken or full. Coins are never stored: they are the sum of the per-case awards, and an award
 * is written once and never changed, so replays, reloads, double taps and Back cannot pay twice.
 */
import { CASES } from "./cases";

export const STORE_KEY = "avianaa-clue-club-v1";

export interface CaseRecord {
  /** Wrong answers confirmed with "Check my answer" before the case was solved. */
  misses: number;
  /** The child opened "Show me the clues". */
  guided: boolean;
  /** Coins earned for this case: 3 first try, 2 after a miss, 1 after a guided reveal. Set once. */
  award?: 1 | 2 | 3;
}

export interface Progress {
  v: 1;
  /** Index of the case the child is on (0–9). */
  current: number;
  cases: Record<string, CaseRecord>;
}

export interface Store {
  getItem(k: string): string | null;
  setItem(k: string, v: string): void;
}

export const fresh = (): Progress => ({ v: 1, current: 0, cases: {} });

/** Accepts only a well-formed record; anything else starts fresh. */
export function parse(raw: string | null): Progress {
  if (!raw) return fresh();
  try {
    const p = JSON.parse(raw) as Partial<Progress>;
    if (!p || p.v !== 1 || typeof p.cases !== "object" || p.cases === null) return fresh();
    const out = fresh();
    out.current = Number.isInteger(p.current) && p.current! >= 0 && p.current! < CASES.length ? p.current! : 0;
    for (const c of CASES) {
      const r = (p.cases as Record<string, Partial<CaseRecord>>)[c.id];
      if (!r || typeof r !== "object") continue;
      const misses = Number.isInteger(r.misses) && r.misses! >= 0 ? Math.min(r.misses!, 99) : 0;
      const award = r.award === 1 || r.award === 2 || r.award === 3 ? r.award : undefined;
      out.cases[c.id] = { misses, guided: r.guided === true, ...(award ? { award } : {}) };
    }
    return out;
  } catch {
    return fresh();
  }
}

/** localStorage when it works; otherwise a plain in-memory store for this visit. */
export function defaultStore(): Store {
  const mem = new Map<string, string>();
  const memory: Store = { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => void mem.set(k, v) };
  try {
    const ls = globalThis.localStorage;
    const probe = "__clue_probe__";
    ls.setItem(probe, "1");
    ls.removeItem(probe);
    return {
      getItem: (k) => {
        try {
          return ls.getItem(k) ?? mem.get(k) ?? null;
        } catch {
          return mem.get(k) ?? null;
        }
      },
      setItem: (k, v) => {
        mem.set(k, v);
        try {
          ls.setItem(k, v);
        } catch {
          /* full or blocked: the in-memory copy keeps this visit going */
        }
      },
    };
  } catch {
    return memory;
  }
}

export class ClueProgress {
  p: Progress;
  constructor(private store: Store = defaultStore()) {
    let raw: string | null = null;
    try {
      raw = store.getItem(STORE_KEY);
    } catch {
      raw = null;
    }
    this.p = parse(raw);
  }

  private save() {
    try {
      this.store.setItem(STORE_KEY, JSON.stringify(this.p));
    } catch {
      /* ignore */
    }
  }

  rec(id: string): CaseRecord {
    return this.p.cases[id] ?? { misses: 0, guided: false };
  }

  solved(id: string) {
    return this.rec(id).award !== undefined;
  }

  get coins() {
    return Object.values(this.p.cases).reduce((a, r) => a + (r.award ?? 0), 0);
  }

  get solvedCount() {
    return CASES.filter((c) => this.solved(c.id)).length;
  }

  get current() {
    return this.p.current;
  }

  setCurrent(i: number) {
    const n = Math.max(0, Math.min(CASES.length - 1, i));
    if (n === this.p.current) return;
    this.p.current = n;
    this.save();
  }

  /** A confirmed wrong answer. Counts only until the case is solved (replays are just for fun). */
  miss(id: string) {
    const r = this.rec(id);
    if (r.award !== undefined) return;
    this.p.cases[id] = { ...r, misses: r.misses + 1 };
    this.save();
  }

  startGuided(id: string) {
    const r = this.rec(id);
    if (r.award !== undefined || r.guided) return;
    this.p.cases[id] = { ...r, guided: true };
    this.save();
  }

  /** A confirmed right answer. Returns the coins awarded now: 0 if this case already paid out. */
  solve(id: string): number {
    const r = this.rec(id);
    if (r.award !== undefined) return 0;
    const award: 1 | 2 | 3 = r.guided ? 1 : r.misses > 0 ? 2 : 3;
    this.p.cases[id] = { ...r, award };
    this.save();
    return award;
  }
}
