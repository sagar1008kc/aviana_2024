/**
 * Chess rules for Avianaa Chess: legal moves (castling, en passant, promotion), check, checkmate, draws and move names.
 * Squares are 0–63, row by row from the top-left as White sees the board: 0 = a8, 7 = h8, 56 = a1, 63 = h1.
 */
export type Color = "w" | "b";
export type Kind = "p" | "n" | "b" | "r" | "q" | "k";
/** White pieces are upper case, black lower case. */
export type Piece = "P" | "N" | "B" | "R" | "Q" | "K" | "p" | "n" | "b" | "r" | "q" | "k";

export interface Move {
  from: number;
  to: number;
  piece: Piece;
  captured?: Piece;
  /** The piece a pawn becomes. */
  promo?: Piece;
  flag?: "ep" | "castle" | "double";
}

export interface Position {
  board: (Piece | null)[];
  turn: Color;
  /** Castling rights still allowed, a subset of "KQkq". */
  castling: string;
  /** En passant target square, or -1. */
  ep: number;
  /** Half-moves since the last capture or pawn move (for the 50-move rule). */
  half: number;
  full: number;
}

export interface Undo {
  castling: string;
  ep: number;
  half: number;
}

export const START_FEN = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";
const FILES = "abcdefgh";

export const colorOf = (p: Piece): Color => (p === p.toUpperCase() ? "w" : "b");
export const kindOf = (p: Piece) => p.toLowerCase() as Kind;
export const other = (c: Color): Color => (c === "w" ? "b" : "w");
export const fileOf = (sq: number) => sq & 7;
export const rowOf = (sq: number) => sq >> 3;
export const sqName = (sq: number) => `${FILES[fileOf(sq)]}${8 - rowOf(sq)}`;
export const sqFromName = (n: string) => (8 - Number(n[1])) * 8 + FILES.indexOf(n[0]);
const make = (kind: Kind, c: Color) => (c === "w" ? kind.toUpperCase() : kind) as Piece;

export function fromFen(fen: string): Position {
  const [rows, turn, castling, ep, half, full] = fen.trim().split(/\s+/);
  const board: (Piece | null)[] = [];
  for (const ch of rows.replace(/\//g, "")) {
    if (/\d/.test(ch)) for (let i = 0; i < Number(ch); i++) board.push(null);
    else board.push(ch as Piece);
  }
  if (board.length !== 64) throw new Error(`Bad FEN: ${fen}`);
  return { board, turn: turn as Color, castling: castling === "-" ? "" : castling, ep: ep && ep !== "-" ? sqFromName(ep) : -1, half: Number(half ?? 0), full: Number(full ?? 1) };
}

export function toFen(p: Position): string {
  const rows: string[] = [];
  for (let r = 0; r < 8; r++) {
    let s = "", gap = 0;
    for (let f = 0; f < 8; f++) {
      const x = p.board[r * 8 + f];
      if (!x) gap++;
      else {
        if (gap) s += gap;
        gap = 0;
        s += x;
      }
    }
    rows.push(gap ? s + gap : s);
  }
  return `${rows.join("/")} ${p.turn} ${p.castling || "-"} ${p.ep >= 0 ? sqName(p.ep) : "-"} ${p.half} ${p.full}`;
}

export const clone = (p: Position): Position => ({ ...p, board: p.board.slice() });

/** What repeats for the threefold rule: pieces, side to move, castling and en passant. */
export const positionKey = (p: Position) => toFen(p).split(" ").slice(0, 4).join(" ");

const KNIGHT = [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]];
const KING = [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]];
const ROOK_DIRS = [[-1, 0], [1, 0], [0, -1], [0, 1]];
const BISHOP_DIRS = [[-1, -1], [-1, 1], [1, -1], [1, 1]];

/** Is `sq` attacked by any piece of colour `by`? */
export function attacked(p: Position, sq: number, by: Color): boolean {
  const b = p.board, r = rowOf(sq), f = fileOf(sq);
  const at = (rr: number, ff: number) => (rr >= 0 && rr < 8 && ff >= 0 && ff < 8 ? b[rr * 8 + ff] : undefined);
  // Pawns attack diagonally forwards (white upwards, to lower rows).
  const pr = by === "w" ? r + 1 : r - 1, pawn = make("p", by);
  if (at(pr, f - 1) === pawn || at(pr, f + 1) === pawn) return true;
  const knight = make("n", by), king = make("k", by);
  for (const [dr, df] of KNIGHT) if (at(r + dr, f + df) === knight) return true;
  for (const [dr, df] of KING) if (at(r + dr, f + df) === king) return true;
  const rook = make("r", by), bishop = make("b", by), queen = make("q", by);
  for (const [dr, df] of ROOK_DIRS) {
    for (let k = 1; ; k++) {
      const x = at(r + dr * k, f + df * k);
      if (x === undefined) break;
      if (x) {
        if (x === rook || x === queen) return true;
        break;
      }
    }
  }
  for (const [dr, df] of BISHOP_DIRS) {
    for (let k = 1; ; k++) {
      const x = at(r + dr * k, f + df * k);
      if (x === undefined) break;
      if (x) {
        if (x === bishop || x === queen) return true;
        break;
      }
    }
  }
  return false;
}

export const kingSquare = (p: Position, c: Color) => p.board.indexOf(make("k", c));
export const inCheck = (p: Position, c: Color = p.turn) => attacked(p, kingSquare(p, c), other(c));

/** Moves that follow how each piece moves, before checking that the mover's own king is safe. */
export function pseudoMoves(p: Position, capturesOnly = false): Move[] {
  const out: Move[] = [];
  const b = p.board, us = p.turn, them = other(us);
  const add = (from: number, to: number, extra: Partial<Move> = {}) => {
    const captured = b[to] ?? undefined;
    out.push({ from, to, piece: b[from]!, ...(captured ? { captured } : {}), ...extra });
  };
  for (let sq = 0; sq < 64; sq++) {
    const pc = b[sq];
    if (!pc || colorOf(pc) !== us) continue;
    const r = rowOf(sq), f = fileOf(sq), kind = kindOf(pc);
    if (kind === "p") {
      const dir = us === "w" ? -1 : 1, startRow = us === "w" ? 6 : 1, lastRow = us === "w" ? 0 : 7;
      const pushPawn = (to: number, extra: Partial<Move> = {}) => {
        if (rowOf(to) === lastRow) for (const k of ["q", "r", "b", "n"] as Kind[]) add(sq, to, { ...extra, promo: make(k, us) });
        else add(sq, to, extra);
      };
      const one = sq + dir * 8;
      if (!capturesOnly || rowOf(one) === lastRow) {
        if (r + dir >= 0 && r + dir < 8 && !b[one]) {
          pushPawn(one);
          const two = sq + dir * 16;
          if (!capturesOnly && r === startRow && !b[two]) add(sq, two, { flag: "double" });
        }
      }
      for (const df of [-1, 1]) {
        const ff = f + df, rr = r + dir;
        if (ff < 0 || ff > 7 || rr < 0 || rr > 7) continue;
        const to = rr * 8 + ff, t = b[to];
        if (t && colorOf(t) === them) pushPawn(to);
        else if (to === p.ep) out.push({ from: sq, to, piece: pc, captured: make("p", them), flag: "ep" });
      }
      continue;
    }
    if (kind === "n" || kind === "k") {
      for (const [dr, df] of kind === "n" ? KNIGHT : KING) {
        const rr = r + dr, ff = f + df;
        if (rr < 0 || rr > 7 || ff < 0 || ff > 7) continue;
        const to = rr * 8 + ff, t = b[to];
        if (t ? colorOf(t) === them : !capturesOnly) add(sq, to);
      }
      if (kind === "k" && !capturesOnly) castles(p, sq, out);
      continue;
    }
    const dirs = kind === "r" ? ROOK_DIRS : kind === "b" ? BISHOP_DIRS : [...ROOK_DIRS, ...BISHOP_DIRS];
    for (const [dr, df] of dirs) {
      for (let k = 1; ; k++) {
        const rr = r + dr * k, ff = f + df * k;
        if (rr < 0 || rr > 7 || ff < 0 || ff > 7) break;
        const to = rr * 8 + ff, t = b[to];
        if (!t) {
          if (!capturesOnly) add(sq, to);
          continue;
        }
        if (colorOf(t) === them) add(sq, to);
        break;
      }
    }
  }
  return out;
}

function castles(p: Position, sq: number, out: Move[]) {
  const b = p.board, us = p.turn, them = other(us);
  const home = us === "w" ? 60 : 4;
  if (sq !== home || attacked(p, home, them)) return;
  const king = b[sq]!;
  const [kSide, qSide] = us === "w" ? ["K", "Q"] : ["k", "q"];
  const rook = make("r", us);
  if (p.castling.includes(kSide) && b[home + 3] === rook && !b[home + 1] && !b[home + 2] && !attacked(p, home + 1, them) && !attacked(p, home + 2, them)) out.push({ from: home, to: home + 2, piece: king, flag: "castle" });
  if (p.castling.includes(qSide) && b[home - 4] === rook && !b[home - 1] && !b[home - 2] && !b[home - 3] && !attacked(p, home - 1, them) && !attacked(p, home - 2, them)) out.push({ from: home, to: home - 2, piece: king, flag: "castle" });
}

const RIGHTS_LOST: Record<number, string> = { 0: "q", 7: "k", 4: "kq", 56: "Q", 63: "K", 60: "KQ" };

/** Plays a move on the position in place; returns what `unmakeMove` needs to take it back. */
export function makeMove(p: Position, m: Move): Undo {
  const undo: Undo = { castling: p.castling, ep: p.ep, half: p.half };
  const b = p.board;
  b[m.to] = m.promo ?? m.piece;
  b[m.from] = null;
  if (m.flag === "ep") b[m.to + (colorOf(m.piece) === "w" ? 8 : -8)] = null;
  if (m.flag === "castle") {
    if (m.to > m.from) {
      b[m.from + 1] = b[m.from + 3];
      b[m.from + 3] = null;
    } else {
      b[m.from - 1] = b[m.from - 4];
      b[m.from - 4] = null;
    }
  }
  if (p.castling) for (const sq of [m.from, m.to]) if (RIGHTS_LOST[sq]) for (const ch of RIGHTS_LOST[sq]) p.castling = p.castling.replace(ch, "");
  p.ep = m.flag === "double" ? (m.from + m.to) / 2 : -1;
  p.half = m.captured || kindOf(m.piece) === "p" ? 0 : p.half + 1;
  if (p.turn === "b") p.full++;
  p.turn = other(p.turn);
  return undo;
}

export function unmakeMove(p: Position, m: Move, u: Undo) {
  const b = p.board;
  p.turn = other(p.turn);
  if (p.turn === "b") p.full--;
  p.castling = u.castling;
  p.ep = u.ep;
  p.half = u.half;
  b[m.from] = m.piece;
  b[m.to] = m.flag === "ep" ? null : (m.captured ?? null);
  if (m.flag === "ep") b[m.to + (colorOf(m.piece) === "w" ? 8 : -8)] = m.captured!;
  if (m.flag === "castle") {
    if (m.to > m.from) {
      b[m.from + 3] = b[m.from + 1];
      b[m.from + 1] = null;
    } else {
      b[m.from - 4] = b[m.from - 1];
      b[m.from - 1] = null;
    }
  }
}

/** Every legal move for the side to move. */
export function legalMoves(p: Position, capturesOnly = false): Move[] {
  const us = p.turn;
  return pseudoMoves(p, capturesOnly).filter((m) => {
    const u = makeMove(p, m);
    const ok = !inCheck(p, us);
    unmakeMove(p, m, u);
    return ok;
  });
}

/** Neither side can possibly checkmate: kings alone, or with one knight or bishop. */
export function insufficient(p: Position): boolean {
  const rest = p.board.filter((x) => x && kindOf(x) !== "k") as Piece[];
  if (rest.length === 0) return true;
  if (rest.length === 1 && (kindOf(rest[0]) === "n" || kindOf(rest[0]) === "b")) return true;
  return false;
}

export const LETTER: Record<Kind, string> = { p: "", n: "N", b: "B", r: "R", q: "Q", k: "K" };
export const NAME: Record<Kind, string> = { p: "pawn", n: "knight", b: "bishop", r: "rook", q: "queen", k: "king" };
/** Points children learn for each piece. */
export const POINTS: Record<Kind, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };

/** The move's name in standard notation (e4, Nxf3, O-O, e8=Q+, Qh5#), from the position before it. */
export function san(p: Position, m: Move, legal = legalMoves(p)): string {
  let s: string;
  const kind = kindOf(m.piece);
  if (m.flag === "castle") s = m.to > m.from ? "O-O" : "O-O-O";
  else {
    const cap = m.captured ? "x" : "";
    if (kind === "p") s = `${cap ? FILES[fileOf(m.from)] : ""}${cap}${sqName(m.to)}${m.promo ? `=${LETTER[kindOf(m.promo)]}` : ""}`;
    else {
      const rivals = legal.filter((o) => o.piece === m.piece && o.to === m.to && o.from !== m.from);
      let dis = "";
      if (rivals.length) {
        const sameFile = rivals.some((o) => fileOf(o.from) === fileOf(m.from));
        const sameRow = rivals.some((o) => rowOf(o.from) === rowOf(m.from));
        if (!sameFile) dis = FILES[fileOf(m.from)];
        else if (!sameRow) dis = String(8 - rowOf(m.from));
        else dis = sqName(m.from);
      }
      s = `${LETTER[kind]}${dis}${cap}${sqName(m.to)}`;
    }
  }
  const u = makeMove(p, m);
  if (inCheck(p)) s += legalMoves(p).length ? "+" : "#";
  unmakeMove(p, m, u);
  return s;
}

/** Long-algebraic id of a move (e2e4, e7e8q), used to save games. */
export const uci = (m: Move) => `${sqName(m.from)}${sqName(m.to)}${m.promo ? kindOf(m.promo) : ""}`;

export type Result =
  | { over: false }
  | { over: true; winner: Color | null; reason: "checkmate" | "stalemate" | "fifty" | "repetition" | "material" };

/** Whether the game has ended. `keys` are the position keys of the game so far (for threefold repetition). */
export function result(p: Position, keys: string[] = []): Result {
  if (legalMoves(p).length === 0) return inCheck(p) ? { over: true, winner: other(p.turn), reason: "checkmate" } : { over: true, winner: null, reason: "stalemate" };
  if (insufficient(p)) return { over: true, winner: null, reason: "material" };
  if (p.half >= 100) return { over: true, winner: null, reason: "fifty" };
  const k = positionKey(p);
  if (keys.filter((x) => x === k).length >= 3) return { over: true, winner: null, reason: "repetition" };
  return { over: false };
}

/** Counts move paths to a depth (to check the rules against known numbers). */
export function perft(p: Position, depth: number): number {
  if (depth === 0) return 1;
  let n = 0;
  for (const m of legalMoves(p)) {
    const u = makeMove(p, m);
    n += depth === 1 ? 1 : perft(p, depth - 1);
    unmakeMove(p, m, u);
  }
  return n;
}
