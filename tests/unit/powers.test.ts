import "fake-indexeddb/auto";
import { describe, expect, it } from "vitest";
import { openDB } from "idb";
import { CHARACTERS, POWERS, REALMS, getPower } from "@/content/powers";
import { bossScore, emptyProgress, isChampion, nextUp, points, rankFor, reviewAvailable, tierOf, whatsNext } from "@/lib/powers";
import { DB_NAME, getPowerProgress, listAttempts, putPowerProgress, resetConnection } from "@/lib/db";
import { createBackup, parseBackup } from "@/lib/backup";

const day = 24 * 3600_000;
const noon = new Date(2026, 11, 15, 12).getTime();

describe("Superpower Academy content", () => {
  it("has 18 powers across 6 realms, with unique ids and badges", () => {
    expect(POWERS).toHaveLength(18);
    expect(new Set(POWERS.map((p) => p.id)).size).toBe(18);
    expect(new Set(POWERS.map((p) => p.badge)).size).toBe(18);
    for (const r of REALMS) expect(POWERS.some((p) => p.realm === r.id), r.id).toBe(true);
  });

  it("adapts all 12 book chapters", () => {
    expect(POWERS.filter((p) => p.chapter).map((p) => p.chapter).sort((a, b) => a! - b!)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
  });

  it.each(POWERS.map((p) => [p.id, p] as const))("%s is complete and every question has exactly one right answer", (_, p) => {
    expect(p.story.length).toBeGreaterThanOrEqual(2);
    for (const panel of p.story) expect(CHARACTERS[panel.who], panel.who).toBeTruthy();
    expect(p.check).toHaveLength(4);
    for (const q of p.check) {
      expect(q.options.filter((o) => o.correct), q.prompt).toHaveLength(1);
      expect(new Set(q.options.map((o) => o.text)).size).toBe(q.options.length);
      for (const o of q.options) expect(o.feedback.length).toBeGreaterThan(5);
    }
    expect(p.iCan).toHaveLength(3);
    expect(p.mission.text.length).toBeGreaterThan(10);
    expect(p.grownUps.sources.length).toBeGreaterThan(0);
    const a = p.activity;
    if (a.kind === "swap") for (const it of a.items) expect(it.options).toContain(it.best);
    if (a.kind === "sort") expect(a.groups.length).toBeGreaterThanOrEqual(2);
    if (a.kind === "budget") {
      const needs = a.items.filter((i) => i.need);
      expect(needs).toHaveLength(a.mustHave);
      expect(needs.reduce((s, i) => s + i.price, 0)).toBeLessThanOrEqual(a.budget);
    }
  });

  it("marks the sensitive safety topics to be done with a grown-up", () => {
    expect(["body-boss", "safety-star", "brave-heart"].every((id) => getPower(id)?.withGrownUp)).toBe(true);
  });
});

describe("badge tiers", () => {
  const base = emptyProgress("calm-turtle", noon);
  it("bronze needs the scene AND training", () => {
    expect(tierOf(undefined)).toBe("none");
    expect(tierOf({ ...base, sceneDone: true })).toBe("none");
    expect(tierOf({ ...base, sceneDone: true, activityDone: true })).toBe("bronze");
  });
  it("silver needs the boss challenge; gold needs the mission and a later-day review", () => {
    const silver = { ...base, sceneDone: true, activityDone: true, bossPassedAt: noon };
    expect(tierOf(silver)).toBe("silver");
    expect(tierOf({ ...silver, missionDoneAt: noon })).toBe("silver");
    expect(tierOf({ ...silver, missionDoneAt: noon, reviewPassedAt: noon + day })).toBe("gold");
  });
  it("only opens the review on a later calendar day", () => {
    const silver = { ...base, sceneDone: true, activityDone: true, bossPassedAt: noon };
    expect(reviewAvailable(silver, noon + 3600_000)).toBe(false);
    expect(reviewAvailable(silver, noon + day)).toBe(true);
    expect(whatsNext(silver, noon)).toMatch(/tomorrow/);
    expect(whatsNext(silver, noon + day)).toMatch(/Power-Up review/);
  });
  it("boss challenge: 3 of 4 first-try answers pass", () => {
    expect(bossScore([true, true, true, true])).toEqual({ score: 4, stars: 3, passed: true });
    expect(bossScore([true, true, false, true])).toEqual({ score: 3, stars: 2, passed: true });
    expect(bossScore([true, false, false, true]).passed).toBe(false);
  });
  it("adds up points and ranks", () => {
    const gold = { ...base, sceneDone: true, activityDone: true, bossPassedAt: noon, missionDoneAt: noon, reviewPassedAt: noon + day };
    expect(points([gold, { ...emptyProgress("kind-words"), sceneDone: true, activityDone: true }])).toBe(60);
    expect(rankFor(0).name).toBe("Rookie");
    expect(rankFor(160)).toMatchObject({ name: "Hero", next: { name: "Super Hero", needed: 240 } });
  });
  it("champion needs every power at silver or better", () => {
    const silverAll = POWERS.map((p) => ({ ...emptyProgress(p.id), sceneDone: true, activityDone: true, bossPassedAt: noon }));
    expect(isChampion(silverAll)).toBe(true);
    expect(isChampion(silverAll.slice(1))).toBe(false);
  });
  it("recommends due reviews before new powers", () => {
    expect(nextUp([], noon).power.id).toBe(POWERS[0].id);
    const p = { ...emptyProgress("upstander"), sceneDone: true, activityDone: true, bossPassedAt: noon };
    expect(nextUp([p], noon + day).power.id).toBe("upstander");
    expect(nextUp([p], noon).power.id).toBe(POWERS[0].id);
  });
});

describe("storage upgrade", () => {
  it("upgrades an existing v1 database without losing progress, and backs up powers", async () => {
    await resetConnection();
    indexedDB.deleteDatabase(DB_NAME);
    const v1 = await openDB(DB_NAME, 1, {
      upgrade(d) {
        const a = d.createObjectStore("attempts", { keyPath: "id" });
        a.createIndex("by-subject-grade", ["subject", "grade"]);
        a.createIndex("by-status", "status");
        d.createObjectStore("certificates", { keyPath: "id" });
        d.createObjectStore("diary", { keyPath: "id" }).createIndex("by-date", "date");
        d.createObjectStore("brainGym", { keyPath: "id" }).createIndex("by-date", "date");
        d.createObjectStore("meta", { keyPath: "key" });
      },
    });
    await v1.put("attempts", { id: "att_old", mode: "explore", subject: "math", grade: 1, questionIds: [], responses: {}, startedAt: 1, status: "submitted" });
    v1.close();

    expect((await listAttempts()).map((a) => a.id)).toEqual(["att_old"]);
    await putPowerProgress({ ...emptyProgress("calm-turtle"), sceneDone: true });
    expect((await getPowerProgress("calm-turtle"))?.sceneDone).toBe(true);

    const parsed = parseBackup(JSON.stringify(await createBackup()));
    expect(parsed.ok && parsed.counts.powers).toBe(1);
    // A backup made before the Academy existed still imports.
    const old = parseBackup(JSON.stringify({ format: "avianaa-backup", schemaVersion: 1, data: { attempts: [] } }));
    expect(old.ok).toBe(true);
  });
});
