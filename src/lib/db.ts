import { openDB, type DBSchema, type IDBPDatabase } from "idb";
import type { Attempt, BrainGymResult, Certificate, DiaryEntry, Profile } from "./types";
import type { PowerProgress } from "./powers";
import { DEFAULT_PROFILE } from "./types";

/**
 * Local-first storage. Everything lives in this browser's IndexedDB — nothing
 * is sent to a server. The repository functions below are the only way the UI
 * touches storage, which keeps a future (opt-in) sync layer easy to add.
 */
export const DB_NAME = "avianaa";
export const DB_VERSION = 2;

interface MetaRecord { key: string; value: unknown }

interface AvianaaDB extends DBSchema {
  attempts: { key: string; value: Attempt; indexes: { "by-subject-grade": [string, number]; "by-status": string } };
  certificates: { key: string; value: Certificate };
  diary: { key: string; value: DiaryEntry; indexes: { "by-date": string } };
  brainGym: { key: string; value: BrainGymResult; indexes: { "by-date": string } };
  meta: { key: string; value: MetaRecord };
  powers: { key: string; value: PowerProgress };
}

export type StoreName = "attempts" | "certificates" | "diary" | "brainGym" | "meta" | "powers";
export const STORES: StoreName[] = ["attempts", "certificates", "diary", "brainGym", "meta", "powers"];

let dbPromise: Promise<IDBPDatabase<AvianaaDB>> | null = null;

export function db(): Promise<IDBPDatabase<AvianaaDB>> {
  if (typeof indexedDB === "undefined") return Promise.reject(new Error("IndexedDB is not available in this browser."));
  if (!dbPromise) {
    dbPromise = openDB<AvianaaDB>(DB_NAME, DB_VERSION, {
      upgrade(database, oldVersion) {
        // v2 adds Superpower Academy progress; older data is kept as-is.
        if (oldVersion < 2 && !database.objectStoreNames.contains("powers")) database.createObjectStore("powers", { keyPath: "id" });
        if (oldVersion >= 1) return;
        const attempts = database.createObjectStore("attempts", { keyPath: "id" });
        attempts.createIndex("by-subject-grade", ["subject", "grade"]);
        attempts.createIndex("by-status", "status");
        database.createObjectStore("certificates", { keyPath: "id" });
        const diary = database.createObjectStore("diary", { keyPath: "id" });
        diary.createIndex("by-date", "date");
        const gym = database.createObjectStore("brainGym", { keyPath: "id" });
        gym.createIndex("by-date", "date");
        database.createObjectStore("meta", { keyPath: "key" });
      },
      blocking() {
        // Another tab wants to upgrade; close so it can proceed.
        dbPromise?.then((d) => d.close());
        dbPromise = null;
      },
    });
  }
  return dbPromise;
}

/** For tests: drop the cached connection. */
export async function resetConnection() {
  if (dbPromise) (await dbPromise).close();
  dbPromise = null;
}

// ── Attempts ─────────────────────────────────────────────────────────
export async function putAttempt(a: Attempt) { await (await db()).put("attempts", { ...a, updatedAt: Date.now() }); }
export async function getAttempt(id: string) { return (await db()).get("attempts", id); }
export async function listAttempts(): Promise<Attempt[]> {
  return (await (await db()).getAll("attempts")).sort((a, b) => b.startedAt - a.startedAt);
}
export async function listAttemptsFor(subject: string, grade: number): Promise<Attempt[]> {
  return (await (await db()).getAllFromIndex("attempts", "by-subject-grade", [subject, grade])).sort((a, b) => b.startedAt - a.startedAt);
}
export async function deleteAttempt(id: string) { await (await db()).delete("attempts", id); }

// ── Certificates ─────────────────────────────────────────────────────
export async function putCertificate(c: Certificate) { await (await db()).put("certificates", c); }
export async function getCertificate(id: string) { return (await db()).get("certificates", id); }
export async function listCertificates(): Promise<Certificate[]> {
  return (await (await db()).getAll("certificates")).sort((a, b) => b.completedAt.localeCompare(a.completedAt));
}

// ── Diary ────────────────────────────────────────────────────────────
export async function putDiaryEntry(e: DiaryEntry) { await (await db()).put("diary", e); }
export async function getDiaryEntry(id: string) { return (await db()).get("diary", id); }
export async function deleteDiaryEntry(id: string) { await (await db()).delete("diary", id); }
export async function listDiaryEntries(): Promise<DiaryEntry[]> {
  return (await (await db()).getAll("diary")).sort((a, b) => b.date.localeCompare(a.date) || b.updatedAt - a.updatedAt);
}
export async function diaryEntriesOn(date: string): Promise<DiaryEntry[]> {
  return (await db()).getAllFromIndex("diary", "by-date", date);
}

// ── Brain Gym ────────────────────────────────────────────────────────
export async function addBrainGymResult(r: BrainGymResult) { await (await db()).put("brainGym", r); }
export async function listBrainGymResults(): Promise<BrainGymResult[]> {
  return (await (await db()).getAll("brainGym")).sort((a, b) => b.createdAt - a.createdAt);
}

// ── Superpower Academy ──────────────────────────────────────────────
export async function getPowerProgress(id: string) { return (await db()).get("powers", id); }
export async function putPowerProgress(p: PowerProgress) { await (await db()).put("powers", { ...p, updatedAt: Date.now() }); }
export async function listPowerProgress(): Promise<PowerProgress[]> { return (await db()).getAll("powers"); }

// ── Meta / profile ───────────────────────────────────────────────────
export async function getMeta<T>(key: string): Promise<T | undefined> {
  return (await (await db()).get("meta", key))?.value as T | undefined;
}
export async function setMeta(key: string, value: unknown) { await (await db()).put("meta", { key, value }); }

export async function getProfile(): Promise<Profile> {
  const p = await getMeta<Partial<Profile>>("profile");
  return { ...DEFAULT_PROFILE, ...(p ?? {}) };
}
export async function saveProfile(p: Profile) { await setMeta("profile", p); }

// ── Whole-database helpers (backup, delete) ──────────────────────────
export async function dumpAll(): Promise<Record<StoreName, unknown[]>> {
  const d = await db();
  const out = {} as Record<StoreName, unknown[]>;
  for (const s of STORES) out[s] = await d.getAll(s);
  return out;
}

export async function clearAll() {
  const d = await db();
  const tx = d.transaction(STORES, "readwrite");
  await Promise.all([...STORES.map((s) => tx.objectStore(s).clear()), tx.done]);
}

/** Write records into stores in one transaction. `replace` clears first. */
export async function writeAll(data: Partial<Record<StoreName, unknown[]>>, replace: boolean) {
  const d = await db();
  const tx = d.transaction(STORES, "readwrite");
  const ops: Promise<unknown>[] = [];
  for (const s of STORES) {
    const store = tx.objectStore(s);
    if (replace) ops.push(store.clear());
    for (const rec of data[s] ?? []) ops.push(store.put(rec as never));
  }
  await Promise.all([...ops, tx.done]);
}
