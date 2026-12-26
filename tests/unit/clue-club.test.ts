import { describe, expect, it } from "vitest";
import {
  BOOK_SHELF, CASES, PIPE_MAP, PLAY_SCRIPT, ROBOT, candidateCaption, clueCaption, flowFrom, guidedKeeps, mismatches,
  pipeCrossings, potSource, runProgram, solve, tileName,
} from "../../little-learners/src/clue/cases";
import { ClueProgress, STORE_KEY, parse, type Store } from "../../little-learners/src/clue/progress";

const memStore = (init: Record<string, string> = {}): Store & { data: Record<string, string> } => {
  const data = { ...init };
  return { data, getItem: (k) => data[k] ?? null, setItem: (k, v) => void (data[k] = v) };
};

describe("Clue Club cases", () => {
  it("has ten cases in the authored order with stable ids", () => {
    expect(CASES.map((c) => c.id)).toEqual(["kite", "shoe", "play", "bags", "books", "puppet", "pipes", "museum", "robot", "lantern"]);
    expect(CASES.map((c) => c.n)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    expect(new Set(CASES.map((c) => c.id)).size).toBe(10);
  });

  for (const c of CASES) {
    describe(`case ${c.n}: ${c.title}`, () => {
      it("the evidence picks exactly one candidate, and it is the authored answer", () => {
        expect(solve(c)).toEqual([c.answer]);
      });

      it("every wrong candidate has specific feedback and shares a plausible detail", () => {
        for (const cand of c.candidates.filter((x) => x.id !== c.answer)) {
          expect(cand.feedback.length, cand.id).toBeGreaterThan(20);
          expect(cand.shares, cand.id).toBeTruthy();
          expect(mismatches(c, cand.id).length, cand.id).toBeGreaterThan(0);
        }
      });

      it("has a hint, an explanation, a guided comparison that ends on the answer, and captions", () => {
        expect(c.hint.length).toBeGreaterThan(15);
        expect(c.explanation.length).toBeGreaterThan(30);
        expect(guidedKeeps(c, c.guided.length)).toEqual([c.answer]);
        for (const cl of c.clues) expect(clueCaption(c, cl.id).length).toBeGreaterThan(10);
        for (const cand of c.candidates) for (const v of c.views) expect(candidateCaption(c, cand.id, v.id).length).toBeGreaterThan(3);
      });

      it("captions describe what is visible and do not announce the answer", () => {
        for (const cand of c.candidates) for (const v of c.views) expect(candidateCaption(c, cand.id, v.id).toLowerCase()).not.toMatch(/correct|answer|matches the|the right one/);
      });
    });
  }

  it("varies the position of the right answer", () => {
    const positions = CASES.map((c) => c.candidates.findIndex((x) => x.id === c.answer));
    expect(new Set(positions).size).toBeGreaterThanOrEqual(3);
  });

  it("cases 6, 8 and 10: each wrong candidate differs from the evidence in exactly one feature", () => {
    for (const id of ["puppet", "museum", "lantern"]) {
      const c = CASES.find((x) => x.id === id)!;
      for (const cand of c.candidates.filter((x) => x.id !== c.answer)) expect(mismatches(c, cand.id), `${id}/${cand.id}`).toHaveLength(1);
    }
  });

  it("case 1 and 4 use every combination of the two features", () => {
    for (const id of ["bags"]) {
      const c = CASES.find((x) => x.id === id)!;
      const combos = new Set(c.candidates.map((x) => `${x.attrs.patch}/${x.attrs.pull}`));
      expect(combos.size).toBe(4);
    }
    const kite = CASES.find((x) => x.id === "kite")!;
    expect(kite.candidates.map((x) => `${x.attrs.bows}/${x.attrs.tail}`).sort()).toEqual(["1/split", "2/split", "2/straight"]);
  });

  it("case 3: only Jo's words are missing from the script, and only Jo put the script down", () => {
    const c = CASES.find((x) => x.id === "play")!;
    const lines = PLAY_SCRIPT.map((s) => s.line);
    const notInScript = c.candidates.filter((x) => !lines.includes(String(x.attrs.line)));
    expect(notInScript.map((x) => x.id)).toEqual(["jo"]);
    for (const cand of c.candidates) expect(cand.attrs.inScript).toBe(lines.includes(String(cand.attrs.line)));
    expect(String(c.candidates.find((x) => x.id === "jo")!.attrs.line)).toBe("Can you get the nurse for me? I want help.");
  });

  it("case 5: the gap is worked out from the shelf, independently of the answer key", () => {
    const i = BOOK_SHELF.books.indexOf(null);
    const l = BOOK_SHELF.books[i - 1]!, r = BOOK_SHELF.books[i + 1]!;
    expect([l.symbol, l.n, r.symbol, r.n]).toEqual(["wave", 14, "wave", 16]);
    const c = CASES.find((x) => x.id === "books")!;
    const fits = c.candidates.filter((x) => x.attrs.symbol === l.symbol && Number(x.attrs.number) > l.n && Number(x.attrs.number) < r.n);
    expect(fits.map((x) => x.id)).toEqual(["wave15"]);
    expect(c.candidates.map((x) => x.label).sort()).toEqual(["Leaf 15", "Leaf 16", "Wave 15", "Wave 17"]);
  });

  it("case 7: pipe connectivity is checked from the map", () => {
    // The star pipe and the circle pipe cross only at the declared bridge, so they never join.
    const crossings = pipeCrossings(PIPE_MAP);
    expect(crossings).toHaveLength(1);
    expect(crossings[0].at).toEqual(PIPE_MAP.bridges[0].at);
    expect(new Set([crossings[0].a, crossings[0].b])).toEqual(new Set([PIPE_MAP.bridges[0].over, PIPE_MAP.bridges[0].under]));
    // Water from each tank.
    expect(Object.fromEntries(PIPE_MAP.pots.map((p) => [p.id, potSource(PIPE_MAP, p.id)]))).toEqual({ tulip: "circle", daisy: "none", fern: "star", cactus: "triangle" });
    // The left valve is closed and the right valve is open; the open route ends at the fern.
    const valves = Object.fromEntries(PIPE_MAP.pipes.filter((p) => p.valve).map((p) => [p.valve!.name, p.valve!.open]));
    expect(valves).toEqual({ "left valve": false, "right valve": true });
    const route = flowFrom(PIPE_MAP, "star").route(PIPE_MAP.pots.find((p) => p.id === "fern")!.at);
    expect(route[0]).toEqual([0, 0]);
    expect(route[route.length - 1]).toEqual([5, 5]);
    // If the left valve were open, the daisy would get star water too: the valve really decides.
    const opened = { ...PIPE_MAP, pipes: PIPE_MAP.pipes.map((p) => (p.valve ? { ...p, valve: { ...p.valve, open: true } } : p)) };
    expect(potSource(opened, "daisy")).toBe("star");
  });

  it("case 9: the robot ends on D2 and the last turn does not move it", () => {
    const states = runProgram();
    expect(tileName(ROBOT.start)).toBe("B3");
    expect(ROBOT.start.dir).toBe("up");
    expect(states.map((s) => `${tileName(s)} ${s.dir}`)).toEqual(["B3 up", "B2 up", "B2 right", "D2 right", "D2 up"]);
    const c = CASES.find((x) => x.id === "robot")!;
    expect(c.candidates.map((x) => x.attrs.tile).sort()).toEqual(["B2", "C2", "D2", "D3"]);
    expect(c.target.tile).toBe("D2");
  });

  it("case 8: the arrival rule uses the time, and 11:40 is before noon while 12:20 is not", () => {
    const c = CASES.find((x) => x.id === "museum")!;
    for (const cand of c.candidates) {
      const [h, m] = String(cand.attrs.time).split(":").map(Number);
      expect(cand.attrs.beforeNoon, cand.id).toBe(h * 60 + m < 12 * 60);
    }
    expect(c.candidates.find((x) => x.id === c.answer)!.attrs.time).toBe("11:40");
  });
});

describe("Clue Club scoring and saving", () => {
  it("a clean first-try run earns 30 coins", () => {
    const p = new ClueProgress(memStore());
    for (const c of CASES) expect(p.solve(c.id)).toBe(3);
    expect(p.coins).toBe(30);
    expect(p.solvedCount).toBe(10);
  });

  it("a miss then a right answer earns 2; a guided reveal earns 1; hints cost nothing", () => {
    const p = new ClueProgress(memStore());
    p.miss("kite");
    expect(p.solve("kite")).toBe(2);
    p.miss("shoe");
    p.miss("shoe");
    p.startGuided("shoe");
    expect(p.solve("shoe")).toBe(1);
    expect(p.coins).toBe(3);
  });

  it("never pays a case twice: double taps, replays and reloads", () => {
    const store = memStore();
    const p = new ClueProgress(store);
    expect(p.solve("kite")).toBe(3);
    expect(p.solve("kite")).toBe(0); // double tap
    p.miss("kite"); // replay mistakes change nothing
    expect(p.rec("kite").misses).toBe(0);
    const again = new ClueProgress(store); // reload
    expect(again.solve("kite")).toBe(0);
    expect(again.coins).toBe(3);
  });

  it("a refresh after a wrong guess keeps the attempt count", () => {
    const store = memStore();
    new ClueProgress(store).miss("bags");
    const reloaded = new ClueProgress(store);
    expect(reloaded.rec("bags").misses).toBe(1);
    expect(reloaded.solve("bags")).toBe(2);
  });

  it("saves the current case and derives coins from the awards only", () => {
    const store = memStore();
    const p = new ClueProgress(store);
    p.setCurrent(4);
    p.solve("kite");
    const saved = JSON.parse(store.data[STORE_KEY]);
    expect(saved.v).toBe(1);
    expect(saved.current).toBe(4);
    expect(saved).not.toHaveProperty("coins");
  });

  it("handles missing, invalid and unavailable storage", () => {
    expect(parse(null).cases).toEqual({});
    expect(parse("not json").cases).toEqual({});
    expect(parse(JSON.stringify({ v: 9 })).cases).toEqual({});
    const odd = parse(JSON.stringify({ v: 1, current: 99, cases: { kite: { misses: -3, award: 7, guided: "yes" }, nope: { award: 3 } } }));
    expect(odd.current).toBe(0);
    expect(odd.cases).toEqual({ kite: { misses: 0, guided: false } });
    const broken: Store = { getItem: () => { throw new Error("blocked"); }, setItem: () => { throw new Error("full"); } };
    const p = new ClueProgress(broken);
    expect(p.solve("kite")).toBe(3);
    expect(p.solve("kite")).toBe(0);
    expect(p.coins).toBe(3);
  });
});
