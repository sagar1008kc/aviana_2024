// Render PNG icons from the SVG sources: node scripts/brand/render_icons.mjs
import { chromium } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";

const dir = path.resolve("public/brand");
const jobs = [
  ["src-icon.svg", "icon-512.png", 512], ["src-icon.svg", "icon-192.png", 192],
  ["src-maskable.svg", "icon-maskable-512.png", 512], ["src-apple.svg", "apple-touch-icon.png", 180],
  ["src-og.svg", "og-image.png", 1200, 630],
];
const browser = await chromium.launch(fs.existsSync("/usr/bin/google-chrome") ? { executablePath: "/usr/bin/google-chrome" } : {});
for (const [src, out, w, h = w] of jobs) {
  const page = await browser.newPage({ viewport: { width: w, height: h } });
  const svg = fs.readFileSync(path.join(dir, src), "utf8").replace(/width="\d+" height="\d+"/, `width="${w}" height="${h}"`);
  await page.setContent(`<html><body style="margin:0;background:transparent">${svg}</body></html>`);
  await page.screenshot({ path: path.join(dir, out), omitBackground: true, clip: { x: 0, y: 0, width: w, height: h } });
  await page.close();
}
await browser.close();
console.log("rendered", jobs.map((j) => j[1]).join(", "));
