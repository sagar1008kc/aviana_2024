// Renders the SVG tiles from game_tiles.py to WebP (needs Chrome; run from the repo root).
import { chromium } from "@playwright/test";
import { readFileSync, readdirSync } from "node:fs";
import { execFileSync } from "node:child_process";
const dir = "/tmp/avianaa-tiles";
const font = "data:font/woff2;base64," + readFileSync(new URL("../../node_modules/@fontsource-variable/fredoka/files/fredoka-latin-wght-normal.woff2", import.meta.url)).toString("base64");
const b = await chromium.launch({ executablePath: "/usr/bin/google-chrome" });
const p = await b.newPage({ viewport: { width: 320, height: 320 } });
for (const f of readdirSync(dir).filter((x) => x.endsWith(".svg"))) {
  const svg = readFileSync(`${dir}/${f}`, "utf8");
  await p.setContent(`<style>@font-face{font-family:Fredoka;font-weight:300 700;src:url(${font}) format('woff2')}body{margin:0}</style>${svg}`);
  await p.evaluate(() => document.fonts.ready);
  await p.waitForTimeout(100);
  await p.screenshot({ path: `${dir}/${f.replace(".svg", ".png")}` });
}
await b.close();
execFileSync("python3", ["-c", `
from PIL import Image; import glob, os
for f in glob.glob('${dir}/*.png'):
    Image.open(f).convert('RGB').save('public/images/games/' + os.path.basename(f)[:-4] + '.webp', quality=86)
`]);
console.log("rendered");
