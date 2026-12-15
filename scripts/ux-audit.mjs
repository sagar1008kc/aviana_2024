// Mobile UX audit: node scripts/ux-audit.mjs [width] [shots]  (serve ./out on :4173 first)
// Flags horizontal overflow, tap targets under 44px and text under 13px on every main screen.
import { chromium } from "@playwright/test";
import fs from "node:fs";
const base = "http://localhost:4173";
const width = +(process.argv[2] || 390);
const shoot = process.argv[3] === "shots";
const browser = await chromium.launch({ executablePath: "/usr/bin/google-chrome" });
const ctx = await browser.newContext({ viewport: { width, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
const page = await ctx.newPage();
const errs = []; page.on("pageerror", (e) => errs.push(e.message));
// Seed state through real flows.
await page.goto(base + "/quest/play/?new=explore&subject=math&grade=1"); await page.waitForURL(/id=att_/);
for (let i = 0; i < 12; i++) { const b = page.getByRole("button", { name: /^(Skip|Finish)$/ }); if (!(await b.count())) break; await b.first().click(); await page.waitForTimeout(120); }
await page.waitForURL(/results/); const results = new URL(page.url()).pathname + new URL(page.url()).search;
await page.evaluate(async () => {
  const db = await new Promise((res) => { const r = indexedDB.open("avianaa", 2); r.onsuccess = () => res(r.result); });
  const tx = db.transaction(["certificates", "diary", "powers"], "readwrite");
  tx.objectStore("certificates").put({ id: "AVY-MTH-L01-K7P2QX", attemptId: "x", subject: "math", grade: 1, level: 1, displayName: "Aviana", scorePercent: 91, completedAt: "2026-12-15T10:00:00Z", blueprintId: "math-1@1.0.0", issuedAt: "2026-12-15T10:00:00Z" });
  tx.objectStore("diary").put({ id: "dia_TEST", date: "2026-12-15", templateId: "daily", fields: { learned: "How magnets work" }, mood: "happy", freeWrite: "", tags: ["science"], stickers: ["⭐"], createdAt: 1, updatedAt: 1 });
  tx.objectStore("powers").put({ id: "calm-turtle", sceneDone: true, cardsDone: true, activityDone: true, bossBest: 3, bossPassedAt: Date.now(), iCan: [0], updatedAt: Date.now() });
  await new Promise((r) => (tx.oncomplete = r));
});
const pages = ["/", "/quest/", "/quest/briefing/?subject=math&grade=3", "/quest/briefing/?subject=ela&grade=4", "/quest/play/?new=challenge&subject=math&grade=5", results, "/learn/", "/learn/skill/?id=g3.fractions", "/powers/", "/powers/play/?id=calm-turtle", "/powers/play/?id=saving-superstar", "/brain-gym/", "/brain-gym/?play=words", "/diary/", "/diary/entry/?id=dia_TEST", "/progress/", "/certificates/view/?id=AVY-MTH-L01-K7P2QX", "/grown-ups/", "/powers/certificate/"];
const report = {};
for (const p of pages) {
  await page.goto(base + p); await page.waitForLoadState("networkidle"); await page.waitForTimeout(500);
  if (p === "/grown-ups/" && await page.getByLabel("What is 7 × 8?").count()) { await page.getByLabel("What is 7 × 8?").fill("56"); await page.getByRole("button", { name: "Continue" }).click(); await page.waitForTimeout(400); }
  if (p.startsWith("/quest/play/?new")) await page.waitForURL(/id=att_/);
  const r = await page.evaluate(() => {
    const W = window.innerWidth;
    const scrollX = document.documentElement.scrollWidth - W;
    const inScroller = (el) => { for (let e = el.parentElement; e; e = e.parentElement) { const o = getComputedStyle(e).overflowX; if (o === "auto" || o === "scroll" || o === "hidden" || o === "clip") return true; } return false; };
    const overflow = [...document.querySelectorAll("body *")].filter((el) => { const b = el.getBoundingClientRect(); return b.width && (b.right > W + 1 || b.left < -1) && !inScroller(el) && getComputedStyle(el).position !== "fixed"; }).slice(0, 6).map((el) => `${el.tagName.toLowerCase()}.${String(el.className).slice(0, 50)} (${Math.round(el.getBoundingClientRect().right)})`);
    const label = (el) => (el.getAttribute("aria-label") || el.textContent || el.getAttribute("placeholder") || "").trim().replace(/\s+/g, " ").slice(0, 40);
    const isInlineTextLink = (el) => el.tagName === "A" && el.closest("p, li") && el.closest("p, li").textContent.trim().length > el.textContent.trim().length + 10;
    const small = [...document.querySelectorAll("a, button, select, input:not([type=hidden]):not(.sr-only), textarea, [role=button], [role=radio], [role=tab], summary")]
      .filter((el) => { const s = getComputedStyle(el); if (s.visibility === "hidden" || s.display === "none" || el.closest(".sr-only, [aria-hidden=true]")) return false; const b = el.getBoundingClientRect(); return b.width > 0 && (b.width < 44 || b.height < 44) && !isInlineTextLink(el) && el.type !== "checkbox" && el.type !== "radio" && el.type !== "range"; })
      .map((el) => { const b = el.getBoundingClientRect(); return `${el.tagName.toLowerCase()} "${label(el)}" ${Math.round(b.width)}x${Math.round(b.height)}`; });
    const tiny = new Set();
    for (const el of document.querySelectorAll("body *")) {
      if (el.closest("svg, .sr-only, .print-only")) continue;
      const direct = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
      if (!direct) continue;
      const fs = parseFloat(getComputedStyle(el).fontSize);
      if (fs < 13 && el.getBoundingClientRect().width) tiny.add(`${fs}px "${el.textContent.trim().slice(0, 30)}"`);
    }
    return { scrollX, overflow, small: [...new Set(small)].slice(0, 15), smallCount: small.length, tiny: [...tiny].slice(0, 10), tinyCount: tiny.size };
  });
  report[p] = r;
  if (shoot) await page.screenshot({ path: `screenshots/a${width}-${p.replace(/[^a-z0-9]+/gi, "_").slice(0, 60) || "home"}.png`, fullPage: true });
}
fs.writeFileSync(`/tmp/audit-${width}.json`, JSON.stringify(report, null, 1));
for (const [p, r] of Object.entries(report)) console.log(`${p.slice(0, 45).padEnd(46)} overflow:${r.scrollX > 0 ? r.scrollX + "px " + r.overflow.join(" | ") : "none"}  small-targets:${r.smallCount}  tiny-text:${r.tinyCount}`);
console.log("errors", errs);
await browser.close();
