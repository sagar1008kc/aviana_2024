import { describe, expect, it } from "vitest";
import { calculate } from "@/components/tools/Calculator";
import { computerMove as c4Move, drop as c4Drop, winner as c4Winner, ROWS, COLS, type Board } from "@/components/games/ConnectFour";
import { countSolutions, makePuzzle as makeSudoku, SIZES } from "@/components/games/PictureSudoku";
import { convert } from "@/components/tools/Converter";
import { fmt } from "@/components/tools/Timer";
import { TOOLS } from "@/content/tools";
import { computerMove, winnerOf } from "@/components/games/TicTacToe";
import { makePuzzle } from "@/components/games/PuzzleMaster";
import { GAMES } from "@/content/games";
import { BOOKS } from "@/content/books";
import fs from "node:fs";
import path from "node:path";

describe("calculator (no eval)", () => {
  it("does arithmetic with precedence, decimals and brackets", () => {
    expect(calculate("7×8")).toBe(56);
    expect(calculate("2+3*4")).toBe(14);
    expect(calculate("(2+3)*4")).toBe(20);
    expect(calculate("0.1+0.2")).toBe(0.3);
    expect(calculate("−5+2")).toBe(-3);
    expect(calculate("9÷3")).toBe(3);
  });
  it("rejects nonsense and code", () => {
    expect(calculate("")).toBeNull();
    expect(calculate("2++")).toBeNull();
    expect(calculate("1/0")).toBeNull();
    expect(calculate("alert(1)")).toBeNull();
  });
});

describe("game rules", () => {
  it("connect four: wins, blocks and spots four in a row", () => {
    const empty: Board = Array(ROWS * COLS).fill(null);
    let b = empty;
    for (const c of [0, 1, 2]) b = c4Drop(b, c, "R")!;
    expect(c4Move(b, "easy")).toBe(3); // complete its own row
    let y = empty;
    for (const c of [0, 1, 2]) y = c4Drop(y, c, "Y")!;
    expect(c4Move(y, "hard")).toBe(3); // block yours
    expect(c4Winner(c4Drop(y, 3, "Y")!)?.who).toBe("Y");
    let v = empty;
    for (let k = 0; k < 4; k++) v = c4Drop(v, 6, "R")!;
    expect(c4Winner(v)?.who).toBe("R");
  });
  it("picture sudoku puzzles have exactly one solution", () => {
    for (const size of [4, 6] as const) for (let k = 0; k < 5; k++) {
      const { puzzle, solution } = makeSudoku(size);
      expect(countSolutions([...puzzle], size)).toBe(1);
      expect(solution.every(Boolean)).toBe(true);
      expect(puzzle.filter(Boolean).length).toBeGreaterThanOrEqual(SIZES[size].keep);
    }
  });
  it("tic-tac-toe computer wins when it can and blocks when it must", () => {
    expect(winnerOf(["O", "O", "O", null, null, null, null, null, null])?.who).toBe("O");
    expect(computerMove(["X", "X", null, "O", "O", null, null, null, null])).toBe(2); // win
    expect(computerMove(["O", "O", null, null, "X", null, null, null, null])).toBe(2); // block
  });
  it("puzzles never go negative", () => {
    for (let level = 1; level <= 6; level++) for (let i = 0; i < 200; i++) expect(makePuzzle(level).answer).toBeGreaterThanOrEqual(0);
  });
});

describe("games catalog", () => {
  it("has unique slugs and every tile image exists", () => {
    expect(new Set(GAMES.map((g) => g.slug)).size).toBe(GAMES.length);
    for (const g of GAMES) expect(fs.existsSync(path.resolve(__dirname, "../../public", g.image.slice(1))), g.image).toBe(true);
  });
});

describe("tools", () => {
  it("converts units", () => {
    expect(convert(10, "length", "cm", "in")).toBeCloseTo(3.937, 3);
    expect(convert(100, "temperature", "c", "f")).toBeCloseTo(212, 6);
    expect(convert(32, "temperature", "f", "c")).toBeCloseTo(0, 6);
    expect(convert(1, "weight", "kg", "lb")).toBeCloseTo(2.2046, 4);
    expect(convert(2, "time", "h", "min")).toBe(120);
  });
  it("formats timer values", () => {
    expect(fmt(65000)).toBe("01:05");
    expect(fmt(1234, true)).toBe("00:01.2");
    expect(fmt(-5)).toBe("00:00");
  });
  it("tool slugs are unique", () => {
    expect(new Set(TOOLS.map((t) => t.slug)).size).toBe(TOOLS.length);
  });
});

describe("books", () => {
  it("every cover exists and links are https", () => {
    for (const b of BOOKS) {
      expect(fs.existsSync(path.resolve(__dirname, "../../public", b.image.slice(1))), b.image).toBe(true);
      if (b.link) expect(b.link.startsWith("https://")).toBe(true);
    }
  });
});
