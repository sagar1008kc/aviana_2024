/**
 * Avianaa life-skill cartoons, step 3b: records each cartoon as a video, with captions and a picture.
 *
 *   node content-tools/cartoons/render.cjs --work WORK_DIR --out public/videos [--only hands] [--posters]
 * WORK_DIR holds audio/ from narrate.py. The engine is bundled into WORK_DIR/stage first, then headless
 * Chromium draws every frame (30 a second) and ffmpeg joins the frames with the recorded voices.
 */
const { chromium } = require("playwright");
const { execFileSync, spawn } = require("child_process");
const fs = require("fs");
const path = require("path");

const arg = (k, d) => { const i = process.argv.indexOf(`--${k}`); return i > 0 ? process.argv[i + 1] : d; };
const WORK = arg("work");
const OUT = arg("out", "public/videos");
const ONLY = (arg("only", "") || "").split(",").filter(Boolean);
const STILLS = arg("stills", "");
const POSTERS = process.argv.includes("--posters"); // only remake the pictures shown before each video plays // comma-separated seconds: save these frames as PNGs instead of making a video
const FPS = 30;
const ROOT = path.resolve(__dirname, "../..");
const HERE = __dirname;

const vttTime = (s) => { const ms = Math.round(s * 1000); const h = Math.floor(ms / 3600000), m = Math.floor(ms / 60000) % 60, sec = Math.floor(ms / 1000) % 60; return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}.${String(ms % 1000).padStart(3, "0")}`; };
const NAMES = { narrator: "", sagana: "Sagana", sam: "Sam", quizzy: "Quizzy", mom: "Mom" };

function bundle() {
  const stage = path.join(WORK, "stage");
  fs.mkdirSync(stage, { recursive: true });
  execFileSync(path.join(ROOT, "node_modules/.bin/esbuild"), [path.join(HERE, "engine.jsx"), "--bundle", "--minify", "--jsx=automatic", "--define:process.env.NODE_ENV=\"production\"", `--outfile=${path.join(stage, "engine.js")}`], { stdio: "inherit", cwd: ROOT });
  fs.copyFileSync(path.join(HERE, "page.html"), path.join(stage, "index.html"));
  fs.copyFileSync(path.join(ROOT, "node_modules/@fontsource-variable/fredoka/files/fredoka-latin-wght-normal.woff2"), path.join(stage, "fredoka.woff2"));
  return stage;
}

async function record(page, id, timing) {
  const p = await page.evaluate(([id, timing]) => window.__plan(id, timing), [id, timing]);
  const lines = p.beats.flatMap((b) => b.lines);
  const dir = path.join(WORK, "audio", id);
  if (STILLS) {
    const times = STILLS === "beats" ? p.beats.map((b) => (b.lines[0] ? b.lines[0].at + Math.min(1.2, b.lines[0].dur / 2) : (b.start + b.end) / 2).toFixed(2)) : STILLS.split(",");
    if (STILLS === "beats") console.log(id, "beats at", times.join(","));
    for (const s of times) {
      await page.evaluate(([id, t]) => window.__seek(id, t), [id, +s]);
      await page.screenshot({ path: path.join(OUT, `${id}-still-${s}.png`) });
    }
    return { duration: p.end };
  }
  // The picture shown before the video plays: the beat marked poster: true, characters' eyes open.
  const pb = p.beats.find((b) => b.poster) ?? p.beats[Math.min(2, p.beats.length - 1)];
  await page.evaluate(([id, t]) => { window.__poster = true; window.__seek(id, t); window.__poster = false; }, [id, Math.min(pb.start + 2.6, pb.end - 0.2)]);
  execFileSync("ffmpeg", ["-loglevel", "error", "-y", "-f", "image2pipe", "-i", "-", "-vf", "scale=640:360:flags=lanczos", "-q:v", "4", path.join(OUT, `${id}.jpg`)], { input: await page.screenshot({ type: "jpeg", quality: 92 }) });
  if (POSTERS) return { duration: +p.end.toFixed(2) };
  const inputs = lines.flatMap((l) => ["-i", path.join(dir, l.file)]);
  const delays = lines.map((l, k) => `[${k + 1}]adelay=${Math.round(l.at * 1000)}:all=1[a${k}]`).join(";");
  const mix = `${delays};${lines.map((_, k) => `[a${k}]`).join("")}amix=inputs=${lines.length}:normalize=0,apad[a]`;
  const ff = spawn("ffmpeg", ["-loglevel", "error", "-y", "-f", "image2pipe", "-framerate", String(FPS), "-c:v", "mjpeg", "-i", "-", ...inputs,
    "-filter_complex", mix, "-map", "0:v", "-map", "[a]", "-t", p.end.toFixed(3),
    "-c:v", "libx264", "-preset", "slow", "-tune", "animation", "-crf", "27", "-pix_fmt", "yuv420p", "-vf", "scale=960:540:flags=lanczos",
    "-c:a", "aac", "-b:a", "64k", "-ac", "1", "-ar", "24000", "-movflags", "+faststart", path.join(OUT, `${id}.mp4`)], { stdio: ["pipe", "inherit", "inherit"] });
  const ffDone = new Promise((res, rej) => ff.on("close", (c) => (c === 0 ? res() : rej(new Error(`ffmpeg ${c}`)))));
  const frames = Math.ceil(p.end * FPS);
  // The picture shown before the video plays: a moment from the middle with the characters in view.
  for (let f = 0; f < frames; f++) {
    const t = f / FPS;
    await page.evaluate(([id, t]) => window.__seek(id, t), [id, t]);
    const jpg = await page.screenshot({ type: "jpeg", quality: 90 });
    if (!ff.stdin.write(jpg)) await new Promise((r) => ff.stdin.once("drain", r));
  }
  ff.stdin.end();
  await ffDone;
  const cues = lines.map((l) => ({ from: l.at, to: l.at + l.dur + 0.2, text: `${NAMES[l.who] ? `${NAMES[l.who]}: ` : ""}${l.text}` }));
  fs.writeFileSync(path.join(OUT, `${id}.vtt`), `WEBVTT\n\n${cues.map((c) => `${vttTime(c.from)} --> ${vttTime(c.to)}\n${c.text}`).join("\n\n")}\n`);
  return { duration: +p.end.toFixed(2) };
}

/** The site shows each video's length; keep src/content/powers/videos.ts in step with the files. */
function writeLengths(manifest) {
  const ids = Object.keys(manifest).filter((id) => fs.existsSync(path.join(OUT, `${id}.mp4`))).sort();
  const body = ids.map((id) => `  ${JSON.stringify(id)}: ${Math.round(manifest[id].duration * 10) / 10},`).join("\n");
  fs.writeFileSync(path.join(__dirname, "..", "..", "src", "content", "powers", "videos.ts"),
    `/** Video lengths in seconds, written by content-tools/cartoons/render.cjs. */\nexport const VIDEO_SECONDS: Record<string, number> = {\n${body}\n};\n`);
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const stage = bundle();
  const timing = JSON.parse(fs.readFileSync(path.join(WORK, "audio", "timing.json"), "utf8"));
  const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
  page.on("pageerror", (e) => console.error("page error:", e.message));
  page.on("console", (m) => m.type() === "error" && console.error("console:", m.text()));
  await page.goto(`file://${path.join(stage, "index.html")}`);
  await page.waitForFunction(() => typeof window.__seek === "function");
  await page.evaluate(() => document.fonts.load('700 40px "Fredoka Variable"'));
  const manifestPath = path.join(WORK, "cartoons.json");
  const manifest = fs.existsSync(manifestPath) ? JSON.parse(fs.readFileSync(manifestPath, "utf8")) : {};
  for (const id of Object.keys(timing)) {
    if (ONLY.length && !ONLY.includes(id)) continue;
    const t0 = Date.now();
    const r = await record(page, id, timing[id]);
    if (!STILLS && !POSTERS) { manifest[id] = r; fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 1)); }
    console.log(id, r.duration, `${((Date.now() - t0) / 1000).toFixed(0)}s`);
  }
  await browser.close();
  if (!STILLS && !POSTERS) writeLengths(manifest);
})().catch((e) => { console.error(e); process.exit(1); });
