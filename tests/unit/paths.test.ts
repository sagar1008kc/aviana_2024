import { describe, expect, it } from "vitest";
import { PATHS, levelName } from "../../little-learners/src/paths";

describe("Little Learners learning paths", () => {
  it("names all ten levels of every game, for both ages", () => {
    for (const [game, ages] of Object.entries(PATHS)) {
      for (const age of ["little", "big"] as const) {
        expect(ages[age].length, `${game}:${age}`).toBe(10);
        for (const n of ages[age]) expect(n.trim().length, `${game}:${age}`).toBeGreaterThan(2);
      }
    }
  });

  it("gives the last name past the end, and nothing for games without a path", () => {
    expect(levelName("Orchard", "big", 0)).toBe("Add & subtract to 20");
    expect(levelName("Orchard", "big", 99)).toBe(PATHS.Orchard.big[9]);
    expect(levelName("Sky", "big", 0)).toBe("");
  });
});
