import { describe, expect, it } from "vitest";
import { calculate } from "@/components/games/Calculator";
import { rpsWinner } from "@/components/games/RockPaperScissors";
import { spinPoints } from "@/components/games/SpinnerGame";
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
  it("rock paper scissors", () => {
    expect(rpsWinner("Rock", "Scissors")).toBe("you");
    expect(rpsWinner("Rock", "Paper")).toBe("ai");
    expect(rpsWinner("Paper", "Paper")).toBe("draw");
  });
  it("spinner points", () => {
    expect(spinPoints(["💎", "💎", "💎"])).toBe(1000);
    expect(spinPoints(["🍒", "🍒", "🍒"])).toBe(200);
    expect(spinPoints(["💎", "🍒", "💎"])).toBe(100);
    expect(spinPoints(["🍒", "🍋", "🍒"])).toBe(50);
    expect(spinPoints(["🍒", "🍋", "🍉"])).toBe(0);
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

describe("books", () => {
  it("every cover exists and links are https", () => {
    for (const b of BOOKS) {
      expect(fs.existsSync(path.resolve(__dirname, "../../public", b.image.slice(1))), b.image).toBe(true);
      if (b.link) expect(b.link.startsWith("https://")).toBe(true);
    }
  });
});
