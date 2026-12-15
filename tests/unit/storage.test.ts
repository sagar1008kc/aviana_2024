import "fake-indexeddb/auto";
import { beforeEach, describe, expect, it } from "vitest";
import { clearAll, getAttempt, getProfile, listAttempts, listCertificates, listDiaryEntries, putAttempt, putCertificate, putDiaryEntry, saveProfile, diaryEntriesOn, getDiaryEntry } from "@/lib/db";
import { createBackup, parseBackup, restoreBackup } from "@/lib/backup";
import { searchDiary, newDiaryEntry, DIARY_TEMPLATES } from "@/content/diary";
import { addDays, isValidDateKey, localDateKey, monthGrid } from "@/lib/dates";
import { DEFAULT_PROFILE, type Certificate } from "@/lib/types";
import { makeAttempt } from "./helpers";

beforeEach(async () => { await clearAll(); });

describe("local persistence", () => {
  it("saves and restores an in-progress attempt with answers (refresh recovery)", async () => {
    const { attempt } = makeAttempt("math", 1);
    attempt.responses[attempt.questionIds[0]] = { kind: "number", value: "7" };
    attempt.currentIndex = 4;
    attempt.flagged = [attempt.questionIds[2]];
    await putAttempt(attempt);
    const back = await getAttempt(attempt.id);
    expect(back?.responses[attempt.questionIds[0]]).toEqual({ kind: "number", value: "7" });
    expect(back?.currentIndex).toBe(4);
    expect(back?.flagged).toEqual([attempt.questionIds[2]]);
    expect(back?.startedAt).toBe(attempt.startedAt);
    expect(await listAttempts()).toHaveLength(1);
  });

  it("stores the profile with defaults", async () => {
    expect(await getProfile()).toEqual(DEFAULT_PROFILE);
    await saveProfile({ ...DEFAULT_PROFILE, displayName: "Aviana", timeMultiplier: 1.5 });
    expect((await getProfile()).displayName).toBe("Aviana");
  });
});

describe("diary", () => {
  it("creates, edits and finds entries by date", async () => {
    const e = newDiaryEntry("daily", "2026-12-15", 1);
    e.fields["learned"] = "How magnets repel";
    await putDiaryEntry(e);
    await putDiaryEntry({ ...e, fields: { ...e.fields, thankful: "Grandpa's garden" }, updatedAt: 2 });
    const saved = await getDiaryEntry(e.id);
    expect(saved?.fields.thankful).toBe("Grandpa's garden");
    expect(saved?.fields.learned).toBe("How magnets repel");
    expect(await diaryEntriesOn("2026-12-15")).toHaveLength(1);
  });

  it("searches across fields, free writing and tags, and filters by template", async () => {
    const a = { ...newDiaryEntry("daily", "2026-12-14", 1), freeWrite: "We built a volcano!" };
    const b = { ...newDiaryEntry("weekend", "2026-12-13", 2), tags: ["science"] };
    b.fields[DIARY_TEMPLATES.find((t) => t.id === "weekend")!.fields[0].id] = "Explored the park";
    await putDiaryEntry(a); await putDiaryEntry(b);
    const all = await listDiaryEntries();
    expect(searchDiary(all, "volcano", "all").map((x) => x.id)).toEqual([a.id]);
    expect(searchDiary(all, "science", "all").map((x) => x.id)).toEqual([b.id]);
    expect(searchDiary(all, "", "weekend").map((x) => x.id)).toEqual([b.id]);
    expect(searchDiary(all, "PARK", "all").map((x) => x.id)).toEqual([b.id]);
  });
});

describe("backup export / import", () => {
  const cert: Certificate = { id: "AVY-MTH-L01-ABCDEF", attemptId: "x", subject: "math", grade: 1, level: 1, displayName: "A", scorePercent: 90, completedAt: "2026-12-15T00:00:00.000Z", blueprintId: "math-1@1.0.0", issuedAt: "2026-12-15T00:00:00.000Z" };

  it("round-trips all data", async () => {
    const { attempt } = makeAttempt("math", 3);
    await putAttempt(attempt);
    await putCertificate(cert);
    await putDiaryEntry(newDiaryEntry("daily", "2026-12-15", 1));
    await saveProfile({ ...DEFAULT_PROFILE, displayName: "Aviana" });
    const backup = await createBackup();
    const text = JSON.stringify(backup);

    await clearAll();
    expect(await listAttempts()).toHaveLength(0);

    const parsed = parseBackup(text);
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;
    expect(parsed.counts).toMatchObject({ attempts: 1, certificates: 1, diary: 1, meta: 1 });
    await restoreBackup(parsed.backup, "replace");
    expect(await listAttempts()).toHaveLength(1);
    expect((await listCertificates())[0].id).toBe(cert.id);
    expect((await getProfile()).displayName).toBe("Aviana");
  });

  it("merge keeps existing records", async () => {
    await putDiaryEntry(newDiaryEntry("daily", "2026-12-01", 1));
    const backup = await createBackup();
    await clearAll();
    await putDiaryEntry(newDiaryEntry("daily", "2026-12-02", 1));
    const parsed = parseBackup(JSON.stringify(backup));
    if (!parsed.ok) throw new Error(parsed.error);
    await restoreBackup(parsed.backup, "merge");
    expect(await listDiaryEntries()).toHaveLength(2);
  });

  it("rejects invalid, foreign, damaged or newer backups", () => {
    expect(parseBackup("not json").ok).toBe(false);
    expect(parseBackup(JSON.stringify({ hello: 1 })).ok).toBe(false);
    expect(parseBackup(JSON.stringify({ format: "avianaa-backup", schemaVersion: 99, data: {} })).ok).toBe(false);
    expect(parseBackup(JSON.stringify({ format: "avianaa-backup", schemaVersion: 1, data: { diary: [{ nope: 1 }] } })).ok).toBe(false);
    expect(parseBackup(JSON.stringify({ format: "avianaa-backup", schemaVersion: 1, data: { attempts: "x" } })).ok).toBe(false);
  });

  it("delete-all clears every store", async () => {
    await putCertificate(cert);
    await clearAll();
    expect(await listCertificates()).toHaveLength(0);
  });
});

describe("dates", () => {
  it("uses local calendar dates", () => {
    expect(localDateKey(new Date(2026, 0, 5))).toBe("2026-01-05");
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(isValidDateKey("2026-02-30")).toBe(false);
    expect(isValidDateKey("2026-02-28")).toBe(true);
  });
  it("builds a Sunday-first month grid", () => {
    const g = monthGrid(2026, 11); // December 2026 starts on a Tuesday
    expect(g[0].slice(0, 2)).toEqual([null, null]);
    expect(g[0][2]).toBe("2026-12-01");
    expect(g.flat().filter(Boolean)).toHaveLength(31);
  });
});
