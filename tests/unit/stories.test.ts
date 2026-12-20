import { describe, expect, it } from "vitest";
import { EPISODES, FEEL_QUESTS, MOOD_EMOJI, SIZE_ITEMS, fill } from "../../little-learners/src/stories";

const ANIMALS = ["goat", "chicken", "cow", "sheep", "duck", "bunny", "frog"];

describe("Brave Heart Theater stories (big explorers)", () => {
  it("has ten stories with unique ids", () => {
    expect(EPISODES.length).toBe(10);
    expect(new Set(EPISODES.map((e) => e.id)).size).toBe(EPISODES.length);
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
      expect(ANIMALS).toContain(ep.pal);
      if (ep.pal2) expect(ANIMALS).toContain(ep.pal2);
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
      if (p.kind !== "pick") continue;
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
