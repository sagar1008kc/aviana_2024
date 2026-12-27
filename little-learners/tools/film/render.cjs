/**
 * Brave Heart Theater films, step 3: records each story as two videos (up to the choice, and after it).
 * Little Learners runs in headless Chromium in film mode; the game is stepped by hand, one frame at a time,
 * so the animation is smooth and lines up exactly with the recorded narration. ffmpeg mixes in the voices.
 *
 *   node render.cjs --url http://localhost:4173/little-learners/ --work WORK_DIR --out little-learners/public/stories [--only tower]
 * WORK_DIR holds script.json and audio/ (from print-script.ts and narrate.py).
 */
const { chromium } = require("playwright");
const { execFileSync, spawn } = require("child_process");
const fs = require("fs");
const path = require("path");

const arg = (k, d) => { const i = process.argv.indexOf(`--${k}`); return i > 0 ? process.argv[i + 1] : d; };
const URL = arg("url", "http://localhost:4173/little-learners/");
const WORK = arg("work");
const OUT = arg("out");
const ONLY = (arg("only", "") || "").split(",").filter(Boolean);
const FPS = 30;
const W = 1280, H = 720;
const LEAD = 0.25; // a moment's movement starts just before its words
const TAIL = 0.6; // breathing room after each line

const script = JSON.parse(fs.readFileSync(path.join(WORK, "script.json"), "utf8"));
const timing = JSON.parse(fs.readFileSync(path.join(WORK, "audio", "timing.json"), "utf8"));

/** When each thing happens in a part: [time, beat] (-1 = open the curtains), the audio clips, captions and length. */
function plan(ep, part) {
  const t = timing[ep.id];
  const events = [], clips = [], cues = [];
  let now = 0;
  const first = part === 1 ? 0 : ep.choiceAt + 1;
  const last = part === 1 ? ep.choiceAt : ep.beats.length - 1;
  if (part === 1) {
    clips.push({ file: "intro.wav", at: 0.4 });
    cues.push({ from: 0, text: ep.intro[0].text });
    now = 0.4 + t.intro + 0.3;
    events.push([now, -1]);
    now += 1.05;
  } else now = 0.15;
  for (let i = first; i <= last; i++) {
    events.push([now, i]);
    clips.push({ file: `beat-${i}.wav`, at: now + LEAD });
    cues.push({ from: now, text: ep.beats[i].caption });
    now += Math.max(LEAD + t.beats[i] + TAIL, 2.2);
  }
  const end = now + (part === 1 ? 0.6 : 1.4);
  cues.forEach((c, k) => (c.to = k + 1 < cues.length ? cues[k + 1].from : end));
  return { events, clips, cues, end };
}

const vttTime = (s) => { const ms = Math.round(s * 1000); const h = Math.floor(ms / 3600000), m = Math.floor(ms / 60000) % 60, sec = Math.floor(ms / 1000) % 60; return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}.${String(ms % 1000).padStart(3, "0")}`; };

async function record(page, ep, part, idx) {
  const p = plan(ep, part);
  const dir = path.join(WORK, "audio", ep.id);
  const name = `${ep.id}-${part}`;
  const inputs = p.clips.flatMap((c) => ["-i", path.join(dir, c.file)]);
  const delays = p.clips.map((c, k) => `[${k + 1}]adelay=${Math.round(c.at * 1000)}:all=1[a${k}]`).join(";");
  const mix = `${delays};${p.clips.map((_, k) => `[a${k}]`).join("")}amix=inputs=${p.clips.length}:normalize=0,apad[a]`;
  const ff = spawn("ffmpeg", ["-loglevel", "error", "-y", "-f", "image2pipe", "-framerate", String(FPS), "-c:v", "mjpeg", "-i", "-", ...inputs,
    "-filter_complex", mix, "-map", "0:v", "-map", "[a]", "-t", p.end.toFixed(3),
    "-c:v", "libx264", "-preset", "slow", "-tune", "animation", "-crf", "30", "-pix_fmt", "yuv420p", "-vf", "scale=960:540:flags=lanczos",
    "-c:a", "aac", "-b:a", "56k", "-ac", "1", "-ar", "24000", "-movflags", "+faststart", path.join(OUT, `${name}.mp4`)], { stdio: ["pipe", "inherit", "inherit"] });
  const ffDone = new Promise((res, rej) => ff.on("close", (c) => (c === 0 ? res() : rej(new Error(`ffmpeg ${c}`)))));

  await page.evaluate((i) => { const s = window.__game.scene.getScene("Stories"); s.filmStart(i); }, idx);
  const frames = Math.ceil(p.end * FPS);
  let ev = 0;
  for (let f = 0; f < frames; f++) {
    const time = f / FPS;
    while (ev < p.events.length && p.events[ev][0] <= time + 1e-6) {
      const b = p.events[ev][1];
      await page.evaluate((b) => window.__game.scene.getScene("Stories").filmBeat(b), b);
      ev++;
    }
    await page.evaluate((ms) => window.__filmStep(ms), 1000 / FPS);
    const jpg = await page.screenshot({ type: "jpeg", quality: 90 });
    if (part === 1 && f === Math.round(1.0 * FPS)) fs.writeFileSync(path.join(OUT, `${ep.id}.jpg`), jpg);
    if (!ff.stdin.write(jpg)) await new Promise((r) => ff.stdin.once("drain", r));
  }
  ff.stdin.end();
  await ffDone;
  fs.writeFileSync(path.join(OUT, `${name}.vtt`), `WEBVTT\n\n${p.cues.map((c) => `${vttTime(c.from)} --> ${vttTime(c.to)}\n${c.text}`).join("\n\n")}\n`);
  return { duration: +p.end.toFixed(2) };
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  // Use the machine's Chromium when the bundled one is missing (CHROME=/path/to/chrome).
  const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
  const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
  page.on("pageerror", (e) => console.error("page error:", e.message));
  await page.addInitScript(() => {
    localStorage.setItem("avianaa-little-learners-v1", JSON.stringify({ stars: 0, quests: 0, music: false, age: "big", played: {}, progress: {}, player: { kind: "girl", name: "Sagana" } }));
  });
  await page.goto(URL);
  await page.waitForFunction(() => window.__game?.scene.isActive("Hub"), undefined, { timeout: 60000 });
  await page.evaluate(() => window.__game.scene.getScene("Hub").scene.start("Stories"));
  await page.waitForFunction(() => window.__game.scene.isActive("Stories"));
  await page.waitForTimeout(500);
  // From here on the game only moves when the recorder steps it.
  await page.evaluate(() => {
    const g = window.__game;
    g.loop.stop();
    let t = performance.now();
    window.__filmStep = (ms) => { t += ms; g.step(t, ms); };
  });
  const manifestPath = path.join(OUT, "films.json");
  const manifest = fs.existsSync(manifestPath) ? JSON.parse(fs.readFileSync(manifestPath, "utf8")) : {};
  for (const [idx, ep] of script.entries()) {
    if (ONLY.length && !ONLY.includes(ep.id)) continue;
    const t0 = Date.now();
    // The spoken reason for each choice, played by the video player when the child picks it.
    ep.options.forEach((_, k) => execFileSync("ffmpeg", ["-loglevel", "error", "-y", "-i", path.join(WORK, "audio", ep.id, `why-${k}.wav`), "-ac", "1", "-ar", "24000", "-c:a", "libmp3lame", "-b:a", "48k", path.join(OUT, `${ep.id}-why-${k}.mp3`)]));
    const a = await record(page, ep, 1, idx);
    const b = await record(page, ep, 2, idx);
    manifest[ep.id] = { parts: [a.duration, b.duration] };
    fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 1));
    console.log(ep.id, a.duration, b.duration, `${((Date.now() - t0) / 1000).toFixed(0)}s`);
  }
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
