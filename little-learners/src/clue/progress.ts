/**
 * Clue Club progress: a small versioned record in localStorage, with an in-memory copy when storage is
 * missing, broken or full. Stars are kept per level: replays can raise them but never lower them, and
 * a level counts as solved only once, so double taps, reloads and Back can never pay twice.
 */
import { LEVELS } from "./levels";

export const STORE_KEY = "avianaa-clue-club-v2";

export interface LevelRecord {
  /** Wrong guesses checked before the first solve. */
  misses: number;
  /** "Show me" was used before the first solve. */
  shown: boolean;
  /** Best stars so far: 3 first try, 2 after one miss, 1 after more misses or "Show me". */
  stars?: 1 | 2 | 3;
  /** The "Prove it!" question was answered right the first time (a magnifier seal on the map). */
  proved?: boolean;
}

export interface Progress {
  v: 2;
  levels: Record<string, LevelRecord>;
}

export interface Store {
  getItem(k: string): string | null;
  setItem(k: string, v: string): void;
}

export const fresh = (): Progress => ({ v: 2, levels: {} });

/** Accepts only a well-formed record; anything else starts fresh. */
export function parse(raw: string | null): Progress {
  if (!raw) return fresh();
  try {
    const p = JSON.parse(raw) as Partial<Progress>;
    if (!p || p.v !== 2 || typeof p.levels !== "object" || p.levels === null) return fresh();
    const out = fresh();
    for (const l of LEVELS) {
      const r = (p.levels as Record<string, Partial<LevelRecord>>)[l.id];
      if (!r || typeof r !== "object") continue;
      const misses = Number.isInteger(r.misses) && r.misses! >= 0 ? Math.min(r.misses!, 99) : 0;
      const stars = r.stars === 1 || r.stars === 2 || r.stars === 3 ? r.stars : undefined;
      out.levels[l.id] = { misses, shown: r.shown === true, ...(stars ? { stars } : {}), ...(stars && r.proved === true ? { proved: true } : {}) };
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

/** Stars for a solve, from how it went. */
export const starsFor = (misses: number, shown: boolean): 1 | 2 | 3 => (shown || misses >= 2 ? 1 : misses === 1 ? 2 : 3);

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

  rec(id: string): LevelRecord {
    return this.p.levels[id] ?? { misses: 0, shown: false };
  }

  solved(id: string) {
    return this.rec(id).stars !== undefined;
  }

  stars(id: string) {
    return this.rec(id).stars ?? 0;
  }

  get totalStars() {
    return LEVELS.reduce((a, l) => a + this.stars(l.id), 0);
  }

  proved(id: string) {
    return this.rec(id).proved === true;
  }

  get provedCount() {
    return LEVELS.filter((l) => this.proved(l.id)).length;
  }

  /** The "Prove it!" answer: a right answer on the first try earns the seal (once solved, and never taken away). */
  prove(id: string, firstTry: boolean) {
    const r = this.rec(id);
    if (!firstTry || r.stars === undefined || r.proved) return false;
    this.p.levels[id] = { ...r, proved: true };
    this.save();
    return true;
  }

  get solvedCount() {
    return LEVELS.filter((l) => this.solved(l.id)).length;
  }

  /** Level n (1-based) is open when it is the first one or the one before it is solved. */
  unlocked(n: number) {
    if (n <= 1) return true;
    const prev = LEVELS[n - 2];
    return !!prev && this.solved(prev.id);
  }

  /** The first unsolved level, or the last level when everything is solved. */
  get next(): number {
    const i = LEVELS.findIndex((l) => !this.solved(l.id));
    return i < 0 ? LEVELS.length : i + 1;
  }

  /** A checked wrong guess. Counts only before the first solve. */
  miss(id: string) {
    const r = this.rec(id);
    if (r.stars !== undefined) return;
    this.p.levels[id] = { ...r, misses: r.misses + 1 };
    this.save();
  }

  show(id: string) {
    const r = this.rec(id);
    if (r.stars !== undefined || r.shown) return;
    this.p.levels[id] = { ...r, shown: true };
    this.save();
  }

  /**
   * A checked right answer. `play` describes this attempt (misses and "Show me" this time), so a replay can
   * raise the stars. Returns the stars for this attempt, whether it was the first solve, and the saved best.
   */
  solve(id: string, play: { misses: number; shown: boolean }): { stars: 1 | 2 | 3; first: boolean; best: 1 | 2 | 3 } {
    const r = this.rec(id);
    const first = r.stars === undefined;
    const stars = first ? starsFor(r.misses, r.shown) : starsFor(play.misses, play.shown);
    const best = Math.max(stars, r.stars ?? 0) as 1 | 2 | 3;
    if (best !== r.stars) {
      this.p.levels[id] = { ...r, stars: best };
      this.save();
    }
    return { stars, first, best };
  }
}
