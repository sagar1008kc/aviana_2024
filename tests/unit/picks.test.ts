import { describe, expect, it } from "vitest";
import { PICKS, todaysPick } from "@/content/picks";
import { GAMES } from "@/content/games";
import { TOOLS } from "@/content/tools";

describe("Today's pick", () => {
  it("is the same all day and changes the next day", () => {
    const morning = todaysPick(new Date(2026, 11, 27, 7));
    expect(todaysPick(new Date(2026, 11, 27, 23, 59))).toEqual(morning);
    expect(todaysPick(new Date(2026, 11, 28, 7))).not.toEqual(morning);
  });

  it("visits every pick before repeating", () => {
    const seen = new Set(Array.from({ length: PICKS.length }, (_, i) => todaysPick(new Date(2027, 0, 1 + i)).title));
    expect(seen.size).toBe(PICKS.length);
  });

  it("only links to pages that exist", () => {
    const pages = new Set(["/little-learners/", "/watch/", "/brain-gym/", "/powers/", "/learn/", ...GAMES.map((g) => `/games/${g.slug}/`), ...TOOLS.map((t) => `/tools/${t.slug}/`)]);
    for (const p of PICKS) expect(pages, p.title).toContain(p.href);
    for (const p of PICKS) expect(!!p.external, p.title).toBe(p.href.startsWith("/little-learners/"));
  });
});
