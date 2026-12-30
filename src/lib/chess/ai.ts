/**
 * The computer player for Avianaa Chess: alpha-beta search with captures searched to the end (quiescence),
 * piece values and piece-square tables. Three levels, so children aged 8–12 can grow into beating it:
 *  - easy ("Robo Rookie"): for beginners. Looks only at its own move (never at your reply), so it leaves pieces
 *    loose, often misses your loose pieces, and plays a random sensible move about a third of the time;
 *  - medium ("Robo Knight"): looks two moves ahead, follows captures through, small slips;
 *  - hard ("Robo Master"): thinks deeper (up to 5 moves) within a time budget and plays its best.
 */
import { colorOf, inCheck, kindOf, legalMoves, makeMove, type Move, type Position, unmakeMove, clone, positionKey, type Kind } from "./engine";

export type Level = "easy" | "medium" | "hard";

const VALUE: Record<Kind, number> = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 0 };
const MATE = 100000;

// Piece-square tables (White's view, square 0 = a8): small bonuses for good squares.
// Values follow the widely used "simplified evaluation function" idea, written out here.
const PST: Record<Kind, number[]> = {
  p: [
    0, 0, 0, 0, 0, 0, 0, 0,
    50, 50, 50, 50, 50, 50, 50, 50,
    10, 10, 20, 30, 30, 20, 10, 10,
    5, 5, 10, 25, 25, 10, 5, 5,
    0, 0, 0, 20, 20, 0, 0, 0,
    5, -5, -10, 0, 0, -10, -5, 5,
    5, 10, 10, -20, -20, 10, 10, 5,
    0, 0, 0, 0, 0, 0, 0, 0,
  ],
  n: [
    -50, -40, -30, -30, -30, -30, -40, -50,
    -40, -20, 0, 0, 0, 0, -20, -40,
    -30, 0, 10, 15, 15, 10, 0, -30,
    -30, 5, 15, 20, 20, 15, 5, -30,
    -30, 0, 15, 20, 20, 15, 0, -30,
    -30, 5, 10, 15, 15, 10, 5, -30,
    -40, -20, 0, 5, 5, 0, -20, -40,
    -50, -40, -30, -30, -30, -30, -40, -50,
  ],
  b: [
    -20, -10, -10, -10, -10, -10, -10, -20,
    -10, 0, 0, 0, 0, 0, 0, -10,
    -10, 0, 5, 10, 10, 5, 0, -10,
    -10, 5, 5, 10, 10, 5, 5, -10,
    -10, 0, 10, 10, 10, 10, 0, -10,
    -10, 10, 10, 10, 10, 10, 10, -10,
    -10, 5, 0, 0, 0, 0, 5, -10,
    -20, -10, -10, -10, -10, -10, -10, -20,
  ],
  r: [
    0, 0, 0, 0, 0, 0, 0, 0,
    5, 10, 10, 10, 10, 10, 10, 5,
    -5, 0, 0, 0, 0, 0, 0, -5,
    -5, 0, 0, 0, 0, 0, 0, -5,
    -5, 0, 0, 0, 0, 0, 0, -5,
    -5, 0, 0, 0, 0, 0, 0, -5,
    -5, 0, 0, 0, 0, 0, 0, -5,
    0, 0, 0, 5, 5, 0, 0, 0,
  ],
  q: [
    -20, -10, -10, -5, -5, -10, -10, -20,
    -10, 0, 0, 0, 0, 0, 0, -10,
    -10, 0, 5, 5, 5, 5, 0, -10,
    -5, 0, 5, 5, 5, 5, 0, -5,
    0, 0, 5, 5, 5, 5, 0, -5,
    -10, 5, 5, 5, 5, 5, 0, -10,
    -10, 0, 5, 0, 0, 0, 0, -10,
    -20, -10, -10, -5, -5, -10, -10, -20,
  ],
  k: [
    -30, -40, -40, -50, -50, -40, -40, -30,
    -30, -40, -40, -50, -50, -40, -40, -30,
    -30, -40, -40, -50, -50, -40, -40, -30,
    -30, -40, -40, -50, -50, -40, -40, -30,
    -20, -30, -30, -40, -40, -30, -30, -20,
    -10, -20, -20, -20, -20, -20, -20, -10,
    20, 20, 0, 0, 0, 0, 20, 20,
    20, 30, 10, 0, 0, 10, 30, 20,
  ],
};
/** In the endgame the king should come to the middle. */
const KING_END = [
  -50, -40, -30, -20, -20, -30, -40, -50,
  -30, -20, -10, 0, 0, -10, -20, -30,
  -30, -10, 20, 30, 30, 20, -10, -30,
  -30, -10, 30, 40, 40, 30, -10, -30,
  -30, -10, 30, 40, 40, 30, -10, -30,
  -30, -10, 20, 30, 30, 20, -10, -30,
  -30, -30, 0, 0, 0, 0, -30, -30,
  -50, -30, -30, -30, -30, -30, -30, -50,
];

/** Score of the position for the side to move (centipawns). */
export function evaluate(p: Position): number {
  let score = 0, heavy = 0;
  for (const x of p.board) if (x && kindOf(x) !== "p" && kindOf(x) !== "k") heavy += VALUE[kindOf(x)];
  const endgame = heavy <= 1300;
  for (let sq = 0; sq < 64; sq++) {
    const x = p.board[sq];
    if (!x) continue;
    const k = kindOf(x), white = colorOf(x) === "w";
    const idx = white ? sq : (7 - (sq >> 3)) * 8 + (sq & 7);
    const v = VALUE[k] + (k === "k" && endgame ? KING_END[idx] : PST[k][idx]);
    score += white ? v : -v;
  }
  return p.turn === "w" ? score : -score;
}

/** Captures of big pieces by small ones first: they are usually best, so the search can skip more. */
function order(moves: Move[], first?: string, killers?: string[]) {
  const key = (m: Move) => `${m.from}-${m.to}-${m.promo ?? ""}`;
  const s = (m: Move) => {
    const k = key(m);
    if (k === first) return 1e6;
    let v = 0;
    if (m.captured) v += 10 * VALUE[kindOf(m.captured)] - VALUE[kindOf(m.piece)] + 1000;
    if (m.promo) v += VALUE[kindOf(m.promo)];
    if (killers?.includes(k)) v += 500;
    return v;
  };
  return moves.map((m) => [s(m), m] as const).sort((a, b) => b[0] - a[0]).map((x) => x[1]);
}

class Timeout extends Error {}

class Search {
  nodes = 0;
  killers: string[][] = [];
  constructor(private deadline: number, private history: Set<string>) {}

  private tick() {
    if ((++this.nodes & 1023) === 0 && Date.now() > this.deadline) throw new Timeout();
  }

  quiesce(p: Position, alpha: number, beta: number, depth = 0): number {
    this.tick();
    const stand = evaluate(p);
    if (stand >= beta) return beta;
    if (stand > alpha) alpha = stand;
    if (depth > 6) return alpha;
    for (const m of order(legalMoves(p, true))) {
      // Skip captures that can't possibly raise the score (delta pruning).
      if (!m.promo && stand + VALUE[kindOf(m.captured!)] + 200 < alpha) continue;
      const u = makeMove(p, m);
      const v = -this.quiesce(p, -beta, -alpha, depth + 1);
      unmakeMove(p, m, u);
      if (v >= beta) return beta;
      if (v > alpha) alpha = v;
    }
    return alpha;
  }

  negamax(p: Position, depth: number, alpha: number, beta: number, ply: number, qs: boolean): number {
    this.tick();
    if (p.half >= 100) return 0; // the 50-move rule
    // Going back to a position from the game counts as a draw (checked near the top of the search only: it is slow).
    if (ply > 0 && ply <= 3 && p.half >= 4 && this.history.has(positionKey(p))) return 0;
    const check = inCheck(p);
    if (depth <= 0 && !check) return qs ? this.quiesce(p, alpha, beta) : evaluate(p);
    const moves = legalMoves(p);
    if (!moves.length) return check ? -MATE + ply : 0;
    const killers = (this.killers[ply] ??= []);
    let best = -Infinity;
    for (const m of order(moves, undefined, killers)) {
      const u = makeMove(p, m);
      const v = -this.negamax(p, depth - 1, -beta, -alpha, ply + 1, qs);
      unmakeMove(p, m, u);
      if (v > best) best = v;
      if (v > alpha) alpha = v;
      if (alpha >= beta) {
        if (!m.captured) {
          killers.unshift(`${m.from}-${m.to}-${m.promo ?? ""}`);
          killers.length = Math.min(killers.length, 2);
        }
        break;
      }
    }
    return best;
  }
}

export interface Thought {
  move: Move;
  /** Score for the side that moved, in centipawns (mate scores are about ±100000). */
  score: number;
  depth: number;
}

const SETTINGS: Record<Level, { depth: number; ms: number; qs: boolean; noise: number; blunder: number }> = {
  easy: { depth: 1, ms: 300, qs: false, noise: 260, blunder: 0.35 },
  medium: { depth: 2, ms: 900, qs: true, noise: 35, blunder: 0.04 },
  hard: { depth: 5, ms: 1600, qs: true, noise: 0, blunder: 0 },
};

/**
 * Picks the computer's move. `seen` are the positions already played (so it avoids or seeks repeats sensibly).
 * `random` can be passed in for tests.
 */
export function think(position: Position, level: Level, seen: string[] = [], random: () => number = Math.random): Thought | null {
  const p = clone(position);
  const moves = legalMoves(p);
  if (!moves.length) return null;
  const cfg = SETTINGS[level];
  const search = new Search(Date.now() + cfg.ms, new Set(seen));
  // Score every root move at increasing depths until time runs out.
  let scored: { m: Move; v: number }[] = moves.map((m) => ({ m, v: 0 }));
  let reached = 0;
  for (let depth = 1; depth <= cfg.depth; depth++) {
    try {
      const next: { m: Move; v: number }[] = [];
      let alpha = -Infinity;
      const first = scored[0] ? `${scored[0].m.from}-${scored[0].m.to}-${scored[0].m.promo ?? ""}` : undefined;
      for (const m of order(scored.map((s) => s.m), first)) {
        const u = makeMove(p, m);
        // Hard: alpha-beta at the root (a move that can't beat the best so far isn't scored exactly).
        // Easier levels score every move exactly, so a little "noise" picks among the good ones.
        const v = -search.negamax(p, depth - 1, -Infinity, level === "hard" && alpha > -Infinity ? -alpha : Infinity, 1, cfg.qs);
        unmakeMove(p, m, u);
        next.push({ m, v });
        if (v > alpha) alpha = v;
      }
      scored = next.sort((a, b) => b.v - a.v);
      reached = depth;
      if (scored[0].v > MATE - 100) break; // found a mate
    } catch (e) {
      if (!(e instanceof Timeout)) throw e;
      break;
    }
  }
  if (!reached) {
    scored = moves.map((m) => {
      const u = makeMove(p, m);
      const v = -evaluate(p);
      unmakeMove(p, m, u);
      return { m, v };
    }).sort((a, b) => b.v - a.v);
  }
  // Friendlier levels sometimes pick a so-so move, never one that throws the game away completely.
  const best = scored[0];
  if (level === "hard") return { move: best.m, score: best.v, depth: reached };
  if (random() < cfg.blunder) {
    // Easy may skip a free piece; medium only picks among nearly-as-good moves. Neither misses a checkmate.
    const ok = scored.filter((s) => s.v > best.v - (level === "easy" ? 600 : 350));
    const pick = ok[Math.floor(random() * ok.length)];
    return { move: pick.m, score: pick.v, depth: reached };
  }
  const noisy = scored.map((s) => ({ ...s, n: s.v + (random() - 0.5) * 2 * cfg.noise })).sort((a, b) => b.n - a.n);
  return { move: noisy[0].m, score: noisy[0].v, depth: reached };
}

/** A strong suggestion for the child (the hint button): the hard level's choice, a little faster. */
export function hint(position: Position, seen: string[] = []): Move | null {
  const p = clone(position);
  const moves = legalMoves(p);
  if (!moves.length) return null;
  const search = new Search(Date.now() + 700, new Set(seen));
  let best = moves[0], bestV = -Infinity;
  for (let depth = 1; depth <= 4; depth++) {
    try {
      let b = best, bv = -Infinity;
      for (const m of order(moves, `${best.from}-${best.to}-${best.promo ?? ""}`)) {
        const u = makeMove(p, m);
        const v = -search.negamax(p, depth - 1, -Infinity, -bv, 1, true);
        unmakeMove(p, m, u);
        if (v > bv) {
          bv = v;
          b = m;
        }
      }
      best = b;
      bestV = bv;
    } catch (e) {
      if (!(e instanceof Timeout)) throw e;
      break;
    }
  }
  void bestV;
  return best;
}
