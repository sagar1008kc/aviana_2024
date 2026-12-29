import { describe, expect, it } from "vitest";
import { existsSync, readFileSync } from "node:fs";
import { LEVELS, TIERS, describe as describeSuspect, isCorrect, parseRoute, solve, storyFits, suspectFeatures, truthPatterns } from "../../little-learners/src/clue/levels";
import { CASES, COMMON, clip } from "../../little-learners/src/clue/story";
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
  ribbonShoe: /striped green ribbon/, goldDust: /gold dust/, wetShoes: /wet, dripping shoes/, paintGreen: /green paint/,
};

describe("Clue Club levels", () => {
  it("has twenty levels, five per tier, in order with unique ids", () => {
    expect(LEVELS).toHaveLength(20);
    expect(TIERS.map((t) => t.id)).toEqual(["rookie", "detective", "master", "mastermind"]);
    expect(LEVELS.map((l) => l.n)).toEqual(Array.from({ length: 20 }, (_, i) => i + 1));
    expect(new Set(LEVELS.map((l) => l.id)).size).toBe(20);
    for (const t of TIERS) expect(LEVELS.filter((l) => l.tier === t.id), t.id).toHaveLength(5);
    expect(LEVELS.slice(0, 5).every((l) => l.tier === "rookie")).toBe(true);
    expect(LEVELS.slice(10, 15).every((l) => l.tier === "master")).toBe(true);
    expect(LEVELS.slice(15).every((l) => l.tier === "mastermind")).toBe(true);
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
    expect(parseRoute("#clue-club/level-20")).toBe(20);
    expect(parseRoute("#clue-club/level-21")).toBeNull();
    expect(parseRoute("#clue-club/level-0")).toBeNull();
    expect(parseRoute("#clue-club")).toBeNull();
    expect(parseRoute("#clue-club/case-3")).toBeNull();
  });
});


describe("Clue Club Mastermind logic", () => {
  const logic = LEVELS.filter((l) => l.rule.truths !== undefined);

  it("solves self-referring statements: X is lying is true exactly when X's statement is false", () => {
    const L = LEVELS.find((l) => l.id === "vase")!;
    // If Dion broke it: Hana (Felix did it) false, Felix (Cara did it) false, Cara (Felix is lying) true, Dion false.
    expect(truthPatterns(L, "dion")).toEqual([[false, false, true, false]]);
  });

  for (const L of logic) {
    it(`${L.title}: one consistent way to read the statements, and the rule picks out one culprit`, () => {
      for (const s of L.suspects) {
        expect(s.says, s.id).toBeTruthy();
        expect(s.stmt, s.id).toBeTruthy();
        expect(truthPatterns(L, s.id).length, s.id).toBe(1);
      }
      const fits = L.suspects.filter((s) => truthPatterns(L, s.id)[0].filter(Boolean).length === L.rule.truths).map((s) => s.id);
      expect(fits).toContain(L.answer);
      // When the statements alone leave more than one suspect, the picture must settle it.
      if (fits.length > 1) expect(L.rule.all.length, L.id).toBeGreaterThan(0);
      // The last two cases need both: the statements alone leave two suspects, the picture alone leaves two.
      if (L.id === "wetprints" || L.id === "cup") {
        expect(fits.length, L.id).toBeGreaterThan(1);
        expect(L.suspects.filter((s) => L.rule.all.every((f) => suspectFeatures(s).includes(f))).length, L.id).toBeGreaterThan(1);
      }
    });
  }

  it("Mixed-up Stories: exactly one story fits the picture", () => {
    const L = LEVELS.find((l) => l.id === "stories")!;
    expect(L.suspects.filter(storyFits).map((s) => s.id)).toEqual([L.answer]);
  });

  it("every rule is written on screen for logic levels", () => {
    for (const L of logic) expect(L.note, L.id).toMatch(L.rule.truths === 1 ? /ONE/ : /TWO/);
  });
});

describe("Clue Club case files (the voiced films)", () => {
  for (const L of LEVELS) {
    it(`${L.title}: every line is spoken by the Chief or a suspect, and the camera points at something real`, () => {
      const c = CASES[L.id];
      expect(c, L.id).toBeDefined();
      const ids = new Set(L.suspects.map((s) => s.id));
      const b = buildScene(L);
      expect(c.brief.length).toBeGreaterThanOrEqual(5);
      for (const line of c.brief) {
        expect(line.who === "chief" || ids.has(line.who), line.who).toBe(true);
        if (line.cam.startsWith("prop.")) expect(b.props[line.cam.slice(5)], line.cam).toBeDefined();
        else expect(line.cam === "room" || ids.has(line.cam), line.cam).toBe(true);
        expect(line.text.trim().length).toBeGreaterThan(3);
      }
      // Every person in the line-up speaks (dogs are introduced by the Chief), on statement levels word for word.
      for (const s of L.suspects) {
        const said = c.brief.filter((l) => l.who === s.id);
        if (s.pet) expect(said, s.id).toHaveLength(0);
        else expect(said.length, s.id).toBe(1);
        if (s.says) expect(said[0].text).toBe(s.says);
      }
      // It ends by asking the level's question (or its words).
      const last = c.brief[c.brief.length - 1];
      expect(last.who).toBe("chief");
      expect(last.text).toContain(L.question.replace("?", "").split(" ").slice(-1)[0]);
      expect(c.reply.who === "chief" || c.reply.who === L.answer).toBe(true);
      expect(new Set([c.proof.right, ...c.proof.wrong]).size).toBe(3);
    });
  }

  it("uses made-up names only", () => {
    const text = JSON.stringify(CASES) + JSON.stringify(LEVELS);
    expect(text).not.toMatch(/Aviana|Aviyan|Avianaa/);
  });

  it("every line has a recording, with its length noted for timing captions", () => {
    const root = "little-learners/public/clue/";
    const lengths = JSON.parse(readFileSync("little-learners/src/clue/voice-lengths.json", "utf8")) as Record<string, number>;
    const paths = [...(Object.keys(COMMON) as (keyof typeof COMMON)[]).map(clip.common)];
    for (const L of LEVELS) {
      CASES[L.id].brief.forEach((_, i) => paths.push(clip.brief(L.id, i)));
      paths.push(clip.reply(L.id), clip.hint(L.id), clip.explain(L.id), ...Object.keys(L.wrong).map((id) => clip.wrong(L.id, id)));
    }
    for (const p of paths) {
      expect(existsSync(root + p), p).toBe(true);
      expect(lengths[p], p).toBeGreaterThan(0.5);
    }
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

  it("the 🔎 proof seal: only after solving, only on the first try, and kept on reload", () => {
    const store = memStore();
    const pr = new ClueProgress(store);
    expect(pr.prove("cookies", true)).toBe(false); // not solved yet
    pr.solve("cookies", { misses: 0, shown: false });
    expect(pr.prove("cookies", false)).toBe(false);
    expect(pr.prove("cookies", true)).toBe(true);
    expect(pr.prove("cookies", true)).toBe(false); // only once
    expect(new ClueProgress(store).proved("cookies")).toBe(true);
    expect(new ClueProgress(store).provedCount).toBe(1);
    expect(parse(JSON.stringify({ v: 2, levels: { rain: { misses: 0, shown: false, proved: true } } })).levels.rain).toEqual({ misses: 0, shown: false });
  });

  it("keeps working when storage throws", () => {
    const bad: Store = { getItem: () => { throw new Error("blocked"); }, setItem: () => { throw new Error("full"); } };
    const pr = new ClueProgress(bad);
    expect(pr.solve("cookies", { misses: 0, shown: false }).stars).toBe(3);
    expect(pr.totalStars).toBe(3);
  });
});
