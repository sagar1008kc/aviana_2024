// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import realConfig from "../../analytics.config.json";

type Sent = [string, Record<string, unknown> | undefined][];

async function load(websiteId: string) {
  vi.resetModules();
  vi.doMock("../../analytics.config.json", () => ({ default: { umamiWebsiteId: websiteId, umamiScript: "https://cloud.umami.is/script.js" } }));
  return import("@/lib/analytics");
}

function fakeUmami(): Sent {
  const sent: Sent = [];
  (window as unknown as { umami: unknown }).umami = { track: (n: string, d?: Record<string, unknown>) => sent.push([n, d]) };
  return sent;
}

beforeEach(() => {
  document.head.innerHTML = "";
  localStorage.clear();
  delete (window as unknown as { umami?: unknown }).umami;
});
afterEach(() => { vi.doUnmock("../../analytics.config.json"); vi.useRealTimers(); });

describe("analytics", () => {
  it("the configured website ID is empty or a valid Umami ID", () => {
    expect(realConfig.umamiWebsiteId).toMatch(/^$|^[0-9a-f-]{36}$/);
  });

  it("does nothing at all without a website ID", async () => {
    const a = await load("");
    const sent = fakeUmami();
    a.loadAnalytics();
    a.track("game_open", { game: "Meadow" });
    expect(document.querySelector("script")).toBeNull();
    expect(sent).toEqual([]);
    expect(a.analyticsConfigured()).toBe(false);
  });

  it("adds the cookie-free tracker once, only for avianaa.com, honouring Do Not Track", async () => {
    const a = await load("abc-123");
    a.loadAnalytics();
    a.loadAnalytics();
    const s = document.querySelectorAll("script");
    expect(s).toHaveLength(1);
    expect(s[0].src).toBe("https://cloud.umami.is/script.js");
    expect(s[0].dataset.websiteId).toBe("abc-123");
    expect(s[0].dataset.domains).toBe("avianaa.com,www.avianaa.com");
    expect(s[0].dataset.doNotTrack).toBe("true");
  });

  it("queues events until the tracker loads, then sends them", async () => {
    const a = await load("abc-123");
    a.loadAnalytics();
    a.track("ll_age", { age: "big" });
    const sent = fakeUmami();
    document.querySelector("script")!.dispatchEvent(new Event("load"));
    expect(sent).toEqual([["ll_age", { age: "big" }]]);
    a.track("ll_game_open", { game: "Orchard" });
    expect(sent).toHaveLength(2);
  });

  it("a device that opted out is never counted", async () => {
    const a = await load("abc-123");
    a.setCountingThisDevice(false);
    expect(localStorage.getItem("umami.disabled")).toBe("1");
    const sent = fakeUmami();
    a.loadAnalytics();
    a.track("ll_age", { age: "big" });
    expect(document.querySelector("script")).toBeNull();
    expect(sent).toEqual([]);
    a.setCountingThisDevice(true);
    expect(a.countingThisDevice()).toBe(true);
  });

  it("times play and sends it once, skipping blips under 3 seconds", async () => {
    vi.useFakeTimers();
    const a = await load("abc-123");
    const sent = fakeUmami();
    const quick = a.timer("ll_play_time", { game: "Clock" });
    vi.advanceTimersByTime(1000);
    quick();
    const end = a.timer("ll_play_time", { game: "Spell" });
    vi.advanceTimersByTime(95_000);
    end();
    end();
    expect(sent).toEqual([["ll_play_time", { game: "Spell", seconds: 95, minutes: 1.6 }]]);
  });
});
