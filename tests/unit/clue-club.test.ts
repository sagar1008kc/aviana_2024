import { describe, expect, it } from "vitest";
import { LEVELS, TIERS, describe as describeSuspect, isCorrect, parseRoute, solve, suspectFeatures } from "../../little-learners/src/clue/levels";
import { ClueProgress, STORE_KEY, parse, starsFor, type Store } from "../../little-learners/src/clue/progress";
import { H, W, buildScene, placeTags, spot } from "../../little-learners/src/clue/scene";

const memStore = (init: Record<string, string> = {}): Store & { data: Record<string, string> } => {
  const data = { ...init };
  return { data, getItem: (k) => data[k] ?? null, setItem: (k, v) => void (data[k] = v) };
};

/** Words the picture description must use for each kind of giveaway, so screen-reader players can solve it too. */
const SAYS: Record<string, RegExp> = {
  crumbs: /crumbs/, chocolate: /smudge/, wetHair: /wet hair/, puddle: /puddle/, paintBlue: /blue paint/, soilPaws: /soil/, leafHead: /leaf/,
  shinGuards: /shin guards/, hamsterHood: /hamster/, gapTooth: /gap/, pollen: /yellow dust/, mittenGreenLeft: /one green mitten/,
  "hold:bookUpside": /upside down/, cast: /cast/, flourHands: /flour on both hands/, tall: /tall/, glitterPink: /pink glitter/,
  ribbonShoe: /striped green ribbon/, goldDust: /gold dust/, wetShoes: /wet, dripping shoes/,
};

describe("Clue Club levels", () => {
  it("has fifteen levels, five per tier, in order with unique ids", () => {
    expect(LEVELS).toHaveLength(15);
    expect(LEVELS.map((l) => l.n)).toEqual(Array.from({ length: 15 }, (_, i) => i + 1));
    expect(new Set(LEVELS.map((l) => l.id)).size).toBe(15);
    for (const t of TIERS) expect(LEVELS.filter((l) => l.tier === t.id), t.id).toHaveLength(5);
    expect(LEVELS.slice(0, 5).every((l) => l.tier === "rookie")).toBe(true);
    expect(LEVELS.slice(10).every((l) => l.tier === "master")).toBe(true);
  });

  for (const L of LEVELS) {
    describe(`level ${L.n}: ${L.title}`, () => {
      it("the picture's clues point to exactly one suspect, the authored answer", () => {
        expect(solve(L)).toEqual([L.answer]);
        expect(isCorrect(L, L.answer)).toBe(true);
        for (const s of L.suspects.filter((s) => s.id !== L.answer)) expect(isCorrect(L, s.id), s.id).toBe(false);
      });

      it("has 4 or 5 named suspects, and every innocent one gets a specific reason", () => {
        expect(L.suspects.length).toBeGreaterThanOrEqual(4);
        expect(L.suspects.length).toBeLessThanOrEqual(5);
        expect(new Set(L.suspects.map((s) => s.id)).size).toBe(L.suspects.length);
        for (const s of L.suspects) {
          expect(s.look || s.pet, s.id).toBeTruthy();
          if (s.id !== L.answer) expect(L.wrong[s.id]?.length ?? 0, s.id).toBeGreaterThan(25);
        }
        expect(Object.keys(L.wrong).sort()).toEqual(L.suspects.filter((s) => s.id !== L.answer).map((s) => s.id).sort());
      });

      it("the question names its keyword, and the hint and explanation are written", () => {
        expect(L.question).toContain(L.keyword);
        expect(L.question.endsWith("?")).toBe(true);
        expect(L.hint.length).toBeGreaterThan(20);
        expect(L.explain.length).toBeGreaterThan(40);
        expect(L.scene.length).toBeGreaterThan(30);
      });

      it("every reveal spotlight points at something drawn in the picture", () => {
        const b = buildScene(L);
        expect(L.reveal.length).toBeGreaterThan(0);
        expect(L.reveal.some((r) => r.at.startsWith(`${L.answer}.`))).toBe(true);
        for (const r of L.reveal) {
          const p = spot(b, r.at);
          expect(p, r.at).toBeDefined();
          expect(p![0]).toBeGreaterThanOrEqual(0);
          expect(p![0]).toBeLessThanOrEqual(W);
          expect(p![1]).toBeGreaterThanOrEqual(0);
          expect(p![1]).toBeLessThanOrEqual(H);
        }
      });

      it("suspects stand apart, with number badges inside the picture", () => {
        const b = buildScene(L);
        const xs = L.suspects.map((s) => s.x).sort((a, c) => a - c);
        for (let i = 1; i < xs.length; i++) expect(xs[i] - xs[i - 1]).toBeGreaterThanOrEqual(100);
        for (const s of L.suspects) {
          const { badge } = b.suspects[s.id];
          expect(badge[0]).toBeGreaterThan(15);
          expect(badge[0]).toBeLessThan(W - 15);
          expect(badge[1]).toBeGreaterThan(15);
        }
      });

      it("the spotlight labels never cover each other", () => {
        const b = buildScene(L);
        const tags = placeTags(L.reveal.map((r) => ({ p: spot(b, r.at)!, label: r.label })), 30);
        for (let i = 0; i < tags.length; i++)
          for (let j = i + 1; j < tags.length; j++) {
            const [a, c] = [tags[i], tags[j]];
            expect(a.x < c.x + c.w && c.x < a.x + a.w && a.y < c.y + c.h && c.y < a.y + a.h, `${a.label} / ${c.label}`).toBe(false);
          }
      });

      it("the picture description gives away the same clue the picture does", () => {
        const answer = L.suspects.find((s) => s.id === L.answer)!;
        const text = describeSuspect(answer);
        for (const f of L.rule.all.filter((f) => !f.startsWith("says:"))) {
          expect(SAYS[f], `no wording check for ${f}`).toBeDefined();
          expect(text, f).toMatch(SAYS[f]);
        }
        // Every suspect gets a different description.
        expect(new Set(L.suspects.map(describeSuspect)).size).toBe(L.suspects.length);
      });
    });
  }

  it("Master levels need more than one clue: someone innocent matches part of the rule", () => {
    for (const L of LEVELS.filter((l) => l.tier === "master" && l.rule.all.length + (l.rule.none?.length ?? 0) > 1)) {
      const partial = L.suspects.filter((s) => s.id !== L.answer && L.rule.all.some((f) => suspectFeatures(s).includes(f)));
      expect(partial.length, L.id).toBeGreaterThan(0);
    }
  });

  it("red herrings: in most levels an innocent suspect looks suspicious at first glance", () => {
    // e.g. Rookie 3 has red paint, Detective 9 has green mittens. Checked by hand: the wrong-answer text names the trap.
    const traps = LEVELS.filter((L) => Object.values(L.wrong).some((t) => /but|close|trick|good guess/i.test(t)));
    expect(traps.length).toBeGreaterThanOrEqual(12);
  });

  it("reads level links and ignores anything else", () => {
    expect(parseRoute("#clue-club/level-1")).toBe(1);
    expect(parseRoute("#clue-club/level-15")).toBe(15);
    expect(parseRoute("#clue-club/level-16")).toBeNull();
    expect(parseRoute("#clue-club/level-0")).toBeNull();
    expect(parseRoute("#clue-club")).toBeNull();
    expect(parseRoute("#clue-club/case-3")).toBeNull();
  });
});

describe("Clue Club progress", () => {
  it("stars: 3 first try, 2 after one miss, 1 after two misses or Show me", () => {
    expect(starsFor(0, false)).toBe(3);
    expect(starsFor(1, false)).toBe(2);
    expect(starsFor(2, false)).toBe(1);
    expect(starsFor(0, true)).toBe(1);
  });

  it("starts fresh from missing, broken or old records", () => {
    for (const raw of [null, "", "nope", "[]", "null", JSON.stringify({ v: 1, cases: {} }), JSON.stringify({ v: 2, levels: null })]) expect(parse(raw)).toEqual({ v: 2, levels: {} });
  });

  it("cleans up bad values and drops unknown levels", () => {
    const p = parse(JSON.stringify({ v: 2, levels: { cookies: { misses: -3, shown: "yes", stars: 7 }, rain: { misses: 2.5, shown: true, stars: 2 }, ghost: { stars: 3 } } }));
    expect(p.levels).toEqual({ cookies: { misses: 0, shown: false }, rain: { misses: 0, shown: true, stars: 2 } });
  });

  it("levels open one after another", () => {
    const pr = new ClueProgress(memStore());
    expect(pr.unlocked(1)).toBe(true);
    expect(pr.unlocked(2)).toBe(false);
    expect(pr.next).toBe(1);
    pr.solve("cookies", { misses: 0, shown: false });
    expect(pr.unlocked(2)).toBe(true);
    expect(pr.unlocked(3)).toBe(false);
    expect(pr.next).toBe(2);
  });

  it("first solve uses the saved misses, so leaving and coming back does not reset them", () => {
    const store = memStore();
    const a = new ClueProgress(store);
    a.miss("cookies");
    const b = new ClueProgress(store); // a refresh
    expect(b.solve("cookies", { misses: 0, shown: false })).toEqual({ stars: 2, first: true, best: 2 });
    expect(JSON.parse(store.data[STORE_KEY]).levels.cookies.stars).toBe(2);
  });

  it("Show me gives 1 star; misses after solving change nothing", () => {
    const pr = new ClueProgress(memStore());
    pr.show("rain");
    expect(pr.solve("rain", { misses: 0, shown: true }).stars).toBe(1);
    pr.miss("rain");
    expect(pr.rec("rain").misses).toBe(0);
  });

  it("replays can raise the best stars but never lower them, and never count twice", () => {
    const pr = new ClueProgress(memStore());
    pr.miss("cookies");
    pr.miss("cookies");
    expect(pr.solve("cookies", { misses: 2, shown: false })).toEqual({ stars: 1, first: true, best: 1 });
    expect(pr.solve("cookies", { misses: 1, shown: false })).toEqual({ stars: 2, first: false, best: 2 });
    expect(pr.solve("cookies", { misses: 3, shown: false })).toEqual({ stars: 1, first: false, best: 2 });
    expect(pr.solve("cookies", { misses: 0, shown: false })).toEqual({ stars: 3, first: false, best: 3 });
    expect(pr.totalStars).toBe(3);
    expect(pr.solvedCount).toBe(1);
  });

  it("keeps working when storage throws", () => {
    const bad: Store = { getItem: () => { throw new Error("blocked"); }, setItem: () => { throw new Error("full"); } };
    const pr = new ClueProgress(bad);
    expect(pr.solve("cookies", { misses: 0, shown: false }).stars).toBe(3);
    expect(pr.totalStars).toBe(3);
  });
});
