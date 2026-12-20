import { describe, expect, it } from "vitest";
import { EPISODES, FEEL_QUESTS, MOOD_EMOJI, SCENES, SIZE_ITEMS, UNITS, fill, unitOf } from "../../little-learners/src/stories";

const ANIMALS = ["goat", "chicken", "cow", "sheep", "duck", "bunny", "frog"];

describe("Brave Heart Theater stories (big explorers)", () => {
  it("has sixteen stories with unique ids", () => {
    expect(EPISODES.length).toBe(16);
    expect(new Set(EPISODES.map((e) => e.id)).size).toBe(EPISODES.length);
  });

  it("puts every story in exactly one learning unit, in unit order", () => {
    const ids = UNITS.flatMap((u) => u.ids);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids).toEqual(EPISODES.map((e) => e.id));
    for (const ep of EPISODES) expect(UNITS[unitOf(ep.id)].ids).toContain(ep.id);
  });

  it("sets each story in a known scene", () => {
    for (const ep of EPISODES) if (ep.scene) expect(SCENES, ep.id).toContain(ep.scene);
  });

  it("every story has one choice with exactly one good answer, and the choice is not the last beat", () => {
    for (const ep of EPISODES) {
      const choices = ep.beats.filter((b) => b.choice);
      expect(choices.length, ep.id).toBe(1);
      const opts = choices[0].choice!.options;
      expect(opts.length, ep.id).toBeGreaterThanOrEqual(2);
      expect(opts.filter((o) => o.good).length, ep.id).toBe(1);
      for (const o of opts) expect(o.why.length, ep.id).toBeGreaterThan(10);
      expect(ep.beats.findIndex((b) => b.choice), ep.id).toBeLessThan(ep.beats.length - 1);
    }
  });

  it("uses real animals, known moods and actions", () => {
    const acts = new Set(["hop", "angry", "breathe", "talk", "shake", "nod", "cry", "fall", "bump", "race", "rain", "sun", "hearts", "sparkle", "ring", "kick"]);
    for (const ep of EPISODES) {
      expect([...ANIMALS, "kid"]).toContain(ep.pal);
      if (ep.pal2) expect([...ANIMALS, "kid"]).toContain(ep.pal2);
      for (const b of ep.beats) {
        for (const m of [b.hero, b.pal, b.pal2]) if (m) expect(MOOD_EMOJI[m], ep.id).toBeTruthy();
        for (const a of (b.act ?? "").split(" ").filter(Boolean)) expect(acts.has(a.split(":")[0]), `${ep.id}: ${a}`).toBe(true);
        if (b.act?.includes(":pal2")) expect(ep.pal2, ep.id).toBeTruthy();
      }
    }
  });

  it("practice questions have a valid answer", () => {
    for (const ep of EPISODES) {
      const p = ep.practice;
      if (p.kind === "sort") {
        expect(p.bins.length, ep.id).toBeGreaterThanOrEqual(2);
        expect(p.items.length, ep.id).toBeGreaterThanOrEqual(6);
        for (const it of p.items) expect(p.bins[it.bin], it.name).toBeTruthy();
        // Each bin gets something to sort into it.
        p.bins.forEach((_, i) => expect(p.items.some((it) => it.bin === i), ep.id).toBe(true));
        continue;
      }
      if (p.kind !== "pick" && p.kind !== "turtle") continue;
      expect(p.qs.length, ep.id).toBeGreaterThanOrEqual(3);
      for (const q of p.qs) {
        expect(q.ok, q.q).toBeGreaterThanOrEqual(0);
        expect(q.ok, q.q).toBeLessThan(q.options.length);
      }
    }
    expect(SIZE_ITEMS.filter((s) => s.big).length).toBeGreaterThanOrEqual(2);
    expect(SIZE_ITEMS.filter((s) => !s.big).length).toBeGreaterThanOrEqual(3);
  });

  it("fills in the player's name and pronouns, with no placeholders left over", () => {
    expect(fill("{N} tied {his} laces by {self}. {He} smiled.", "Aviana", "girl")).toBe("Aviana tied her laces by herself. She smiled.");
    expect(fill("{N} tied {his} laces by {self}.", "", "boy")).toBe("Explorer tied his laces by himself.");
    for (const ep of EPISODES) {
      for (const b of ep.beats) {
        const texts = [b.say, b.choice?.ask ?? "", ...(b.choice?.options.flatMap((o) => [o.t, o.why]) ?? [])];
        for (const t of texts) expect(fill(t, "Sam", "girl"), ep.id).not.toMatch(/[{}]/);
      }
    }
  });
});

describe("Magic Meadow helping quests", () => {
  it("each friend has one kind answer", () => {
    expect(FEEL_QUESTS.length).toBeGreaterThanOrEqual(6);
    for (const f of FEEL_QUESTS) {
      expect(ANIMALS).toContain(f.animal);
      expect(f.options.filter((o) => o.good).length, f.animal).toBe(1);
      expect(MOOD_EMOJI[f.mood]).toBeTruthy();
    }
  });
});
