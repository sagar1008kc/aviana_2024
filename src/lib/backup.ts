import { dumpAll, writeAll, STORES, type StoreName } from "./db";

export const BACKUP_FORMAT = "avianaa-backup";
export const BACKUP_SCHEMA_VERSION = 1;

export interface Backup {
  format: typeof BACKUP_FORMAT;
  schemaVersion: number;
  exportedAt: string;
  data: Record<StoreName, unknown[]>;
}

export async function createBackup(now = new Date()): Promise<Backup> {
  return { format: BACKUP_FORMAT, schemaVersion: BACKUP_SCHEMA_VERSION, exportedAt: now.toISOString(), data: await dumpAll() };
}

const isObj = (x: unknown): x is Record<string, unknown> => typeof x === "object" && x !== null && !Array.isArray(x);

const REQUIRED_KEYS: Record<StoreName, string[]> = {
  attempts: ["id", "mode", "subject", "grade", "questionIds", "responses", "startedAt", "status"],
  certificates: ["id", "subject", "grade", "scorePercent", "completedAt"],
  diary: ["id", "date", "templateId", "fields"],
  brainGym: ["id", "activity", "date", "score"],
  meta: ["key"],
  powers: ["id"],
};

export type ParseResult = { ok: true; backup: Backup; counts: Record<StoreName, number> } | { ok: false; error: string };

/** Validate an imported backup file before touching the database. */
export function parseBackup(text: string): ParseResult {
  let raw: unknown;
  try { raw = JSON.parse(text); } catch { return { ok: false, error: "This file isn't valid JSON." }; }
  if (!isObj(raw) || raw.format !== BACKUP_FORMAT) return { ok: false, error: "This doesn't look like an Avianaa backup file." };
  if (typeof raw.schemaVersion !== "number" || raw.schemaVersion > BACKUP_SCHEMA_VERSION) {
    return { ok: false, error: "This backup was made by a newer version of Avianaa. Please update the app first." };
  }
  if (!isObj(raw.data)) return { ok: false, error: "The backup has no data section." };
  const data = {} as Record<StoreName, unknown[]>;
  const counts = {} as Record<StoreName, number>;
  for (const s of STORES) {
    const list = (raw.data as Record<string, unknown>)[s] ?? [];
    if (!Array.isArray(list)) return { ok: false, error: `The "${s}" section is damaged.` };
    for (const rec of list) {
      if (!isObj(rec) || REQUIRED_KEYS[s].some((k) => !(k in rec))) return { ok: false, error: `A record in "${s}" is missing required information.` };
    }
    data[s] = list;
    counts[s] = list.length;
  }
  return { ok: true, backup: { format: BACKUP_FORMAT, schemaVersion: raw.schemaVersion, exportedAt: String(raw.exportedAt ?? ""), data }, counts };
}

/** Merge (keep existing, overwrite same ids) or replace everything. */
export async function restoreBackup(backup: Backup, mode: "merge" | "replace") {
  await writeAll(backup.data, mode === "replace");
}

export function downloadJson(filename: string, data: unknown) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
