/**
 * Kid-friendly explanations for Avianaa Chess: how each piece moves, why a move isn't allowed
 * (a guarded square, a pinned piece, check, a blocked path, castling rules), and which squares are risky.
 * The rules themselves live in engine.ts; this only explains them.
 */
import {
  attacked, clone, colorOf, fileOf, inCheck, kindOf, kingSquare, legalMoves, makeMove, NAME, other, POINTS, pseudoMoves, rowOf, sqName,
  type Color, type Kind, type Move, type Position,
} from "./engine";

/** How each piece moves, in one short sentence. */
export const HOW: Record<Kind, string> = {
  p: "A pawn walks straight forward one square (two on its first move) and captures one square diagonally forward.",
  n: "A knight jumps in an L: two squares one way, then one to the side. It can jump over pieces.",
  b: "A bishop slides diagonally as far as it likes, until a piece is in the way.",
  r: "A rook slides straight up, down, left or right, until a piece is in the way.",
  q: "A queen slides in any direction, straight or diagonal, until a piece is in the way.",
  k: "A king steps one square in any direction, but never onto a square where it could be taken.",
};

const colorWord = (c: Color) => (c === "w" ? "white" : "black");
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);

/** Squares of the pieces of colour `by` that attack `sq` (whatever stands on `sq`). */
export function attackers(pos: Position, sq: number, by: Color): number[] {
  const p = clone(pos);
  p.turn = by;
  p.ep = -1;
  p.castling = "";
  const here = p.board[sq];
  // Put something of the other side on the square, so every attack on it shows up as a capture.
  if (!here || colorOf(here) === by) p.board[sq] = by === "w" ? "p" : "P";
  return [...new Set(pseudoMoves(p, true).filter((m) => m.to === sq).map((m) => m.from))];
}

/** "the black bishop on c5" */
function named(pos: Position, sq: number) {
  const x = pos.board[sq]!;
  return `the ${colorWord(colorOf(x))} ${NAME[kindOf(x)]} on ${sqName(sq)}`;
}

/** Who is giving check to the side to move, if anyone. */
export function checkers(pos: Position, c: Color = pos.turn): number[] {
  const k = kingSquare(pos, c);
  return k < 0 ? [] : attackers(pos, k, other(c));
}

/** The first piece standing between two squares on a straight or diagonal line, or -1. */
function blocker(pos: Position, from: number, to: number): number {
  const dr = Math.sign(rowOf(to) - rowOf(from)), df = Math.sign(fileOf(to) - fileOf(from));
  let r = rowOf(from) + dr, f = fileOf(from) + df;
  while (r * 8 + f !== to) {
    if (pos.board[r * 8 + f]) return r * 8 + f;
    r += dr;
    f += df;
  }
  return -1;
}

function onLine(from: number, to: number, kind: Kind) {
  const dr = Math.abs(rowOf(to) - rowOf(from)), df = Math.abs(fileOf(to) - fileOf(from));
  const straight = dr === 0 || df === 0, diagonal = dr === df;
  return kind === "r" ? straight : kind === "b" ? diagonal : kind === "q" ? straight || diagonal : false;
}

function castleWhy(pos: Position, from: number, to: number): string {
  const us = colorOf(pos.board[from]!), them = other(us);
  const side = to > from ? (us === "w" ? "K" : "k") : us === "w" ? "Q" : "q";
  const home = us === "w" ? 60 : 4;
  if (from !== home || !pos.castling.includes(side)) return "You can't castle on that side: your king or that rook has already moved. Castling is only allowed if neither has moved yet.";
  const between = to > from ? [home + 1, home + 2] : [home - 1, home - 2, home - 3];
  if (between.some((s) => pos.board[s])) return "To castle, every square between your king and the rook must be empty. Move those pieces out first!";
  if (inCheck(pos, us)) return "You can't castle while your king is in check. Get out of check first.";
  const path = to > from ? [home + 1, home + 2] : [home - 1, home - 2];
  const hot = path.find((s) => attacked(pos, s, them));
  if (hot !== undefined) {
    const by = attackers(pos, hot, them)[0];
    return `You can't castle there: your king would pass through ${sqName(hot)}, which ${named(pos, by)} is watching. A king can't castle through or into check.`;
  }
  return "Castling isn't allowed right now.";
}

/**
 * Why the piece on `from` can't go to `to` (when that isn't a legal move). Written for a child,
 * and names the piece that causes it ("the black bishop on c5"), so they can see it on the board.
 */
export function whyNot(pos: Position, from: number, to: number): string {
  return explainMove(pos, from, to).text;
}

/** Like whyNot, plus the square of the piece that causes it (a guard, a pinning piece, a blocker), to point at on the board. */
export function explainMove(pos: Position, from: number, to: number): { text: string; at?: number } {
  const said = (text: string, at?: number) => ({ text, at: at !== undefined && at >= 0 ? at : undefined });
  const pc = pos.board[from];
  if (!pc) return said("Pick one of your pieces first.");
  const us = colorOf(pc), them = other(us), k = kindOf(pc), name = NAME[k];
  const target = pos.board[to];
  const p = clone(pos);
  p.turn = us;
  if (legalMoves(clone(p)).some((m) => m.from === from && m.to === to)) return said(`Your ${name} can move to ${sqName(to)}.`);
  if (k === "k" && rowOf(to) === rowOf(from) && Math.abs(to - from) === 2) return said(castleWhy(pos, from, to));
  if (target && colorOf(target) === us) return said(`Your own ${NAME[kindOf(target)]} is on ${sqName(to)}. Pieces never capture their own side.`);
  const move = pseudoMoves(p).find((m) => m.from === from && m.to === to);
  if (!move) {
    if (k === "p") {
      const dir = us === "w" ? -1 : 1, dr = rowOf(to) - rowOf(from), df = Math.abs(fileOf(to) - fileOf(from));
      if (Math.sign(dr) === -dir || dr === 0) return said("Pawns only ever move forward, never backward or sideways.");
      if (df === 1 && dr === dir) return said("A pawn only moves diagonally when it captures. There's nothing to capture there.");
      if (df === 0 && dr === dir && target) return said("A pawn can't capture straight ahead. It captures one square diagonally forward.");
      if (df === 0 && dr === 2 * dir) {
        if (rowOf(from) !== (us === "w" ? 6 : 1)) return said("A pawn can only move two squares on its very first move.");
        return said("Something is in the way. A pawn can't jump over pieces.");
      }
      return said(`Your pawn can't move there. ${HOW.p}`);
    }
    if (onLine(from, to, k)) {
      const b = blocker(pos, from, to);
      if (b >= 0) return said(`${cap(named(pos, b))} is in the way. A ${name} can't jump over pieces (only a knight can).`, b);
    }
    return said(`Your ${name} can't move like that. ${HOW[k]}`);
  }
  // It moves the right way, but would leave the king in check.
  makeMove(p, move);
  const ks = kingSquare(p, us);
  const by = attackers(p, ks, them);
  const guard = by.length ? named(p, by[0]) : "an enemy piece", gsq = by.length ? by[0] : -1;
  if (k === "k") {
    if (target) return said(`Your king can't take that ${NAME[kindOf(target)]}: it's protected by ${guard}. A king can never move to a square where it could be taken.`, gsq);
    return said(`Your king can't go to ${sqName(to)}: ${guard} is watching that square. A king can never move into check.`, gsq);
  }
  if (inCheck(pos, us)) {
    const c = checkers(pos, us);
    return said(`Your king is in check from ${c.length ? named(pos, c[0]) : "an enemy piece"}! First keep your king safe: move it, block the attack, or capture the attacker.`, c[0]);
  }
  return said(`Your ${name} is shielding your king from ${guard}. If it moves there, your king would be in check, so it has to stay.`, gsq);
}

/** Why the piece on `from` has no legal moves at all. */
export function whyStuck(pos: Position, from: number): string {
  return explainStuck(pos, from).text;
}

/** Like whyStuck, plus the square of the piece that causes it. */
export function explainStuck(pos: Position, from: number): { text: string; at?: number } {
  const said = (text: string, at?: number) => ({ text, at: at !== undefined && at >= 0 ? at : undefined });
  const pc = pos.board[from]!;
  const us = colorOf(pc), them = other(us), k = kindOf(pc), name = NAME[k];
  const p = clone(pos);
  p.turn = us;
  const pseudo = pseudoMoves(p).filter((m) => m.from === from);
  if (inCheck(pos, us)) {
    const c = checkers(pos, us);
    const who = c.length ? named(pos, c[0]) : "an enemy piece", at = c.length ? c[0] : -1;
    if (k === "k") return said(`Your king is in check from ${who}, and every square around it is guarded or blocked. Can another piece block or capture the attacker?`, at);
    return said(`Your king is in check from ${who}! This ${name} can't help right now. Move your king, block the attack, or capture the attacker.`, at);
  }
  if (!pseudo.length) return said(`Your ${name} is boxed in: there's no room to move. Move another piece first to make space.`);
  if (k === "k") return said("Every square next to your king is guarded or blocked, so it has nowhere safe to step right now.");
  const m = pseudo[0];
  makeMove(p, m);
  const by = attackers(p, kingSquare(p, us), them);
  return said(`Your ${name} is shielding your king from ${by.length ? named(p, by[0]) : "an enemy piece"}. If it moves, your king would be in check, so it has to stay.`, by.length ? by[0] : -1);
}

/** Can the piece that just landed on `sq` be taken for free (unprotected, or by a cheaper piece)? */
function hanging(pos: Position, sq: number): boolean {
  const x = pos.board[sq];
  if (!x || kindOf(x) === "k") return false;
  const owner = colorOf(x), enemy = other(owner);
  const hits = attackers(pos, sq, enemy);
  if (!hits.length) return false;
  if (!attacked(pos, sq, owner)) return true;
  const cheapest = Math.min(...hits.map((s) => POINTS[kindOf(pos.board[s]!)] || 100));
  return cheapest < POINTS[kindOf(x)];
}

/** After this move, could the opponent take the moved piece for free? (Captures that win more than they risk are fine.) */
export function risky(pos: Position, m: Move): boolean {
  if (kindOf(m.piece) === "k") return false;
  const p = clone(pos);
  makeMove(p, m);
  if (!hanging(p, m.to)) return false;
  const gain = m.captured ? POINTS[kindOf(m.captured)] : 0;
  return gain < POINTS[kindOf(m.promo ?? m.piece)];
}

/** Your pieces that the opponent could take for free right now. */
export function threatened(pos: Position, you: Color): number[] {
  const out: number[] = [];
  for (let sq = 0; sq < 64; sq++) {
    const x = pos.board[sq];
    if (x && colorOf(x) === you && hanging(pos, sq)) out.push(sq);
  }
  return out;
}

/** Every legal move of the side to move, so callers don't need engine imports for a quick check. */
export const movesFrom = (pos: Position, from: number) => legalMoves(clone(pos)).filter((m) => m.from === from);
