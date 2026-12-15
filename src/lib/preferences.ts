/**
 * Simple display preferences live in localStorage (per the architecture:
 * IndexedDB for learning data, localStorage only for simple preferences).
 */
export interface Preferences {
  textSize: "normal" | "large";
  motion: "system" | "on" | "off";
}

const KEY = "avianaa:prefs";
export const DEFAULT_PREFS: Preferences = { textSize: "normal", motion: "system" };

export function readPreferences(): Preferences {
  try {
    const raw = typeof localStorage !== "undefined" ? localStorage.getItem(KEY) : null;
    return raw ? { ...DEFAULT_PREFS, ...JSON.parse(raw) } : DEFAULT_PREFS;
  } catch {
    return DEFAULT_PREFS;
  }
}

export function writePreferences(p: Preferences) {
  try { localStorage.setItem(KEY, JSON.stringify(p)); } catch { /* storage may be disabled */ }
  applyPreferences(p);
}

export function applyPreferences(p: Preferences) {
  if (typeof document === "undefined") return;
  document.documentElement.dataset.textSize = p.textSize;
  if (p.motion === "system") delete document.documentElement.dataset.motion;
  else document.documentElement.dataset.motion = p.motion;
}

export function clearPreferences() {
  try { localStorage.removeItem(KEY); } catch { /* ignore */ }
  applyPreferences(DEFAULT_PREFS);
}
