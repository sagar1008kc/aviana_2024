import { describe, expect, it } from "vitest";
import { fromFen, legalMoves, makeMove, perft, positionKey, result, san, sqFromName, START_FEN, toFen, uci, unmakeMove } from "@/lib/chess/engine";
import { evaluate, hint, think, type Level } from "@/lib/chess/ai";

const play = (fen: string, id: string) => {
  const p = fromFen(fen);
  const m = legalMoves(p).find((x) => uci(x) === id)!;
  return { p, m };
};

describe("chess rules", () => {
  it("matches the published move counts (perft), including castling, en passant and promotion", () => {
    expect(perft(fromFen(START_FEN), 3)).toBe(8902);
    expect(perft(fromFen("r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1"), 2)).toBe(2039);
    expect(perft(fromFen("8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - - 0 1"), 4)).toBe(43238);
    expect(perft(fromFen("r3k2r/Pppp1ppp/1b3nbN/nP6/BBP1P3/q4N2/Pp1P2PP/R2Q1RK1 w kq - 0 1"), 3)).toBe(9467);
    expect(perft(fromFen("rnbq1k1r/pp1Pbppp/2p5/8/2B5/8/PPP1NnPP/RNBQK2R w KQ - 1 8"), 3)).toBe(62379);
  });

  it("reads and writes positions, and takes moves back exactly", () => {
    const fen = "r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1";
    const p = fromFen(fen);
    expect(toFen(p)).toBe(fen);
    for (const m of legalMoves(p)) {
      const u = makeMove(p, m);
      unmakeMove(p, m, u);
      expect(toFen(p)).toBe(fen);
    }
  });

  it("names moves in standard notation", () => {
    const s = (fen: string, id: string) => {
      const { p, m } = play(fen, id);
      return san(p, m);
    };
    expect(s(START_FEN, "e2e4")).toBe("e4");
    expect(s(START_FEN, "g1f3")).toBe("Nf3");
    expect(s("r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1", "e1g1")).toBe("O-O");
    expect(s("r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1", "e1c1")).toBe("O-O-O");
    expect(s("4k3/1P6/8/8/8/8/8/4K3 w - - 0 1", "b7b8q")).toBe("b8=Q+");
    expect(s("r1bqkbnr/pppp1ppp/2n5/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 0 1", "h5f7")).toBe("Qxf7#");
    expect(s("4k3/8/8/8/8/8/8/R4RK1 w - - 0 1", "a1d1")).toBe("Rad1");
    expect(s("4k3/8/8/8/R7/8/8/R3K3 w - - 0 1", "a1a2")).toBe("R1a2");
    expect(s("rnbqkbnr/ppp1p1pp/8/3pPp2/8/8/PPPP1PPP/RNBQKBNR w KQkq f6 0 3", "e5f6")).toBe("exf6");
  });

  it("knows checkmate, stalemate and draws", () => {
    expect(result(fromFen("rnb1kbnr/pppp1ppp/8/4p3/6Pq/5P2/PPPPP2P/RNBQKBNR w KQkq - 1 3"))).toEqual({ over: true, winner: "b", reason: "checkmate" });
    expect(result(fromFen("7k/5Q2/6K1/8/8/8/8/8 b - - 0 1"))).toEqual({ over: true, winner: null, reason: "stalemate" });
    expect(result(fromFen("8/8/4k3/8/8/3NK3/8/8 w - - 0 1"))).toMatchObject({ over: true, reason: "material" });
    expect(result(fromFen("8/8/4k3/8/8/3RK3/8/8 w - - 100 80"))).toMatchObject({ over: true, reason: "fifty" });
    const p = fromFen(START_FEN);
    const k = positionKey(p);
    expect(result(p, [k, k, k])).toMatchObject({ over: true, reason: "repetition" });
    expect(result(p, [k, k])).toEqual({ over: false });
  });

  it("only allows castling through safe, empty squares", () => {
    const ids = (fen: string) => legalMoves(fromFen(fen)).map(uci);
    expect(ids("r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1")).toEqual(expect.arrayContaining(["e1g1", "e1c1"]));
    expect(ids("r3k2r/8/8/8/8/8/5r2/R3K2R w KQkq - 0 1")).not.toContain("e1g1"); // f1? no: f2 rook attacks f1
    expect(ids("4k3/8/8/8/8/8/8/R3K2R w - - 0 1")).not.toContain("e1g1"); // rights lost
    expect(ids("4k3/8/8/8/8/8/8/RN2K2R w KQ - 0 1")).not.toContain("e1c1"); // b1 blocked
  });
});

describe("Robo, the computer player", () => {
  const mateIn1 = "r1bqkbnr/pppp1ppp/2n5/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 0 1";
  it("always spots a checkmate in one, at every level", () => {
    for (const level of ["easy", "medium", "hard"] as Level[]) for (let i = 0; i < 4; i++) expect(uci(think(fromFen(mateIn1), level)!.move)).toBe("h5f7");
  });

  it("on hard, finds a checkmate in two and wins free material", () => {
    // King and rook against a cornered king: a quiet rook move (Rc1), Kb8, then Rc8#.
    const p = fromFen("k7/8/1K6/8/8/8/8/1R6 w - - 0 1");
    const t = think(p, "hard")!;
    expect(t.score).toBeGreaterThan(90_000);
    makeMove(p, t.move);
    expect(legalMoves(p).length).toBeGreaterThan(0); // not a stalemate
    for (const reply of legalMoves(p)) {
      const u = makeMove(p, reply);
      expect(legalMoves(p).some((m) => { const v = makeMove(p, m); const mate = result(p).over; unmakeMove(p, m, v); return mate; })).toBe(true);
      unmakeMove(p, reply, u);
    }
    // A hanging queen is taken.
    expect(uci(think(fromFen("4k3/8/8/3q4/8/8/3R4/4K3 w - - 0 1"), "hard")!.move)).toBe("d2d5");
  });

  it("on medium, doesn't leave its queen where a pawn can take it", () => {
    for (let i = 0; i < 5; i++) {
      const p = fromFen("4k3/8/2p5/4q3/3P4/8/8/4K3 b - - 0 1");
      makeMove(p, think(p, "medium")!.move);
      expect(p.board[sqFromName("e5")]).not.toBe("q");
    }
  });

  it("gets stronger with each level", () => {
    const game = (w: Level, b: Level, seed: number) => {
      let s = seed;
      const rand = () => ((s = (s * 16807) % 2147483647) / 2147483647);
      const p = fromFen(START_FEN);
      const keys = [positionKey(p)];
      for (let i = 0; i < 160; i++) {
        const r = result(p, keys);
        if (r.over) return r.winner;
        makeMove(p, think(p, p.turn === "w" ? w : b, keys, rand)!.move);
        keys.push(positionKey(p));
      }
      return evaluate(p) * (p.turn === "w" ? 1 : -1) > 200 ? "w" : evaluate(p) * (p.turn === "w" ? 1 : -1) < -200 ? "b" : null;
    };
    expect(game("medium", "easy", 7)).toBe("w");
    expect(game("easy", "medium", 11)).toBe("b");
  }, 60_000);

  it("gives a hint that is a legal, sensible move", () => {
    const m = hint(fromFen(mateIn1))!;
    expect(uci(m)).toBe("h5f7");
    const start = hint(fromFen(START_FEN))!;
    expect(legalMoves(fromFen(START_FEN)).map(uci)).toContain(uci(start));
  });
});
