import { describe, expect, it } from "vitest";
import { buildScript, HERO, VOICES } from "../../little-learners/tools/film/script";
import { EPISODES } from "../../little-learners/src/stories";

// The narration script for the Brave Heart Theater videos (little-learners/tools/film).
const script = buildScript();

describe("Brave Heart film script", () => {
  it("has every story, each stopping at its one choice", () => {
    expect(script.map((s) => s.id)).toEqual(EPISODES.map((e) => e.id));
    for (const s of script) {
      expect(s.choiceAt).toBeGreaterThan(0);
      expect(s.choiceAt).toBeLessThan(s.beats.length - 1);
      expect(s.options.filter((o) => o.good)).toHaveLength(1);
    }
  });

  it("uses made-up names only, with every placeholder filled", () => {
    expect(HERO.name).toBe("Sagana");
    const all = JSON.stringify(script);
    expect(all).not.toMatch(/\{[A-Za-z]+\}/);
    expect(all).not.toMatch(/Aviana|Explorer\b/);
    expect(all).toContain("Starring Sagana");
    // Sagana is a girl: she / her.
    expect(script.find((s) => s.id === "picnic")!.beats.map((b) => b.caption).join(" ")).toMatch(/stomped her feet/);
  });

  it("gives every line a known voice, and quotes to the right speaker", () => {
    const voices = new Set(Object.values(VOICES));
    for (const s of script) for (const seg of [...s.intro, ...s.beats.flatMap((b) => b.segs), ...s.options.flatMap((o) => o.segs)]) {
      expect(voices.has(seg.voice), `${s.id}: ${seg.text}`).toBe(true);
      expect(seg.text.trim()).toBe(seg.text);
      expect(seg.text.length).toBeGreaterThan(0);
    }
    const who = (id: string, start: string) => script.find((s) => s.id === id)!.beats.flatMap((b) => b.segs).find((g) => g.text.startsWith(start))!.who;
    expect(who("volcano", "I win!")).toBe("Sam");
    expect(who("volcano", "Good game, Sam")).toBe("hero");
    expect(who("tower", "I'm sorry! It was an accident")).toBe("Gigi");
    expect(who("worries", "Feeling nervous means you care")).toBe("Dad");
    expect(who("messy", "Please tidy your room")).toBe("Mom");
    expect(who("friend", "Yes, please!")).toBe("Chip");
    expect(who("laces", "You never gave up!")).toBe("Finn");
  });

  it("keeps captions the same words the voices say", () => {
    for (const s of script) for (const b of s.beats) expect(b.segs.map((g) => g.text).join(" ").replace(/\s+/g, " ")).toBe(b.caption.replace(/"/g, "").replace(/\s+/g, " ").trim());
  });
});
