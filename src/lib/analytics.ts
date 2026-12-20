// Anonymous, cookie-free visit statistics (Umami). Shared by the Avianaa site and Little Learners.
// Nothing loads, and nothing is sent, until a website ID is put in analytics.config.json.
// Never pass names or anything a child typed: only game ids, levels, scores, ages and times.
import config from "../../analytics.config.json";

export type EventData = Record<string, string | number | boolean>;
type Umami = { track: (name: string, data?: EventData) => void };

const OPT_OUT = "umami.disabled"; // Umami's own switch: the tracker also checks it.
const queue: [string, EventData | undefined][] = [];

export const analyticsConfigured = () => !!config.umamiWebsiteId;

export function countingThisDevice(): boolean {
  try { return !localStorage.getItem(OPT_OUT); } catch { return true; }
}

export function setCountingThisDevice(on: boolean) {
  try { if (on) localStorage.removeItem(OPT_OUT); else localStorage.setItem(OPT_OUT, "1"); } catch { /* private mode */ }
}

function umami(): Umami | undefined {
  return (window as unknown as { umami?: Umami }).umami;
}

/** Adds the tracker once, only on the live site and only if this device has not opted out. */
export function loadAnalytics() {
  if (typeof document === "undefined" || !config.umamiWebsiteId || !countingThisDevice()) return;
  if (document.querySelector("script[data-website-id]")) return;
  const s = document.createElement("script");
  s.defer = true;
  s.src = config.umamiScript;
  s.dataset.websiteId = config.umamiWebsiteId;
  s.dataset.domains = "avianaa.com,www.avianaa.com";
  s.dataset.doNotTrack = "true";
  s.onload = () => { for (const [n, d] of queue.splice(0)) send(n, d); };
  document.head.appendChild(s);
}

function send(name: string, data?: EventData) {
  try { umami()?.track(name, data); } catch { /* never break the app for stats */ }
}

/** Records one action, e.g. track("game_open", { game: "Meadow" }). */
export function track(name: string, data?: EventData) {
  if (typeof window === "undefined" || !config.umamiWebsiteId || !countingThisDevice()) return;
  if (umami()) send(name, data);
  else if (queue.length < 50) queue.push([name, data]);
}

/** Times how long something is open; call the returned function when it closes. */
export function timer(name: string, data: EventData = {}) {
  const start = Date.now();
  let done = false;
  return () => {
    if (done) return;
    done = true;
    const seconds = Math.round((Date.now() - start) / 1000);
    if (seconds >= 3) track(name, { ...data, seconds, minutes: Math.round(seconds / 6) / 10 });
  };
}
