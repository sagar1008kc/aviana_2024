/**
 * Clue Club: visual detective riddles in an accessible HTML layer over the Little Learners canvas.
 * Levels live in levels.ts, pictures in people.ts / rooms.ts / scene.ts and saved stars in progress.ts.
 */
import "./clue.css";
import { LEVELS, TIERS, describe, isCorrect, parseRoute, truthPatterns, type Level, type Suspect } from "./levels";
import { ClueProgress } from "./progress";
import { buildScene, placeTags, spot, TAG_H, W, H, type Built } from "./scene";
import { CASES, CHIEF, COMMON, clip } from "./story";
import * as voice from "./voice";
import { sfx } from "../audio";
import { track } from "../track";

const REDUCED = () => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
const ZOOM = 3;
/** Lens width as a share of the picture width (matches .cc-lens in clue.css). */
const LENS = 0.34;
/** How long after a solve taps are ignored, so a double tap on "Accuse" can't also press "Next level". */
const GUARD_MS = 800;

export const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

type Phase = "brief" | "pick" | "proof" | "result";

interface Play {
  phase: Phase;
  /** The case film: the line playing (-1 before it starts), whether it is running, and whether it ever ran. */
  film: { i: number; playing: boolean; started: boolean };
  /** Where the camera looks: "room", a suspect id or "prop.<anchor>". */
  cam: string;
  caption: { who: string; text: string } | null;
  /** Detective notes on statement levels: marked true or false. */
  notes: Record<string, "t" | "f">;
  proof: { opts: string[]; out: string[]; misses: number; first: boolean | null };
  level: Level;
  built: Built;
  picked: string | null;
  wrong: string[];
  feedback: { kind: "wrong" | "info"; text: string } | null;
  hint: boolean;
  lens: boolean;
  lensAt: [number, number];
  /** Wrong guesses this attempt. */
  misses: number;
  shown: boolean;
  done: { stars: 1 | 2 | 3; first: boolean; best: number } | null;
}

export interface ClueClubOptions {
  mode: "push" | "navigated" | "direct";
  onClose: () => void;
}

let open: ClueClub | null = null;
/** The child chose to listen (played a case film): later films start by themselves and feedback is spoken. */
let listening = false;

export function isClueRoute(hash = location.hash) {
  return hash === "#clue-club" || hash.startsWith("#clue-club/");
}

export const isClueOpen = () => open !== null;

export function openClueClub(opts: ClueClubOptions) {
  if (open) return open;
  open = new ClueClub(opts);
  return open;
}

const stars = (n: number, of = 3) => `<span class="cc-stars" aria-hidden="true">${"★".repeat(n)}<span class="cc-stars-off">${"★".repeat(of - n)}</span></span>`;

const ICON_PAUSE = `<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><rect x="5" y="4" width="5" height="16" rx="1.5" fill="currentColor"/><rect x="14" y="4" width="5" height="16" rx="1.5" fill="currentColor"/></svg>`;
const ICON_PLAY = `<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M7 4.5v15a1 1 0 0 0 1.5.86l12-7.5a1 1 0 0 0 0-1.72l-12-7.5A1 1 0 0 0 7 4.5z" fill="currentColor"/></svg>`;

/** The number shown for a suspect: their place in the line-up. */
const numOf = (L: Level, id: string) => L.suspects.findIndex((p) => p.id === id) + 1;
/** A suspect's own words: their statement, or what they say in the case film. */
const quoteOf = (L: Level, p: Suspect) => p.says ?? CASES[L.id]?.brief.find((l) => l.who === p.id)?.text ?? "";
const nameOf = (L: Level, who: string) => (who === "chief" ? CHIEF : (L.suspects.find((p) => p.id === who)?.name ?? who));

/** The proof choices in a fixed, level-dependent order (so the right one isn't always first). */
function proofOptions(L: Level) {
  const c = CASES[L.id];
  const all = [c.proof.right, ...c.proof.wrong];
  const k = L.n % 3;
  return [...all.slice(k), ...all.slice(0, k)];
}

class ClueClub {
  root: HTMLDivElement;
  prog = new ClueProgress();
  play: Play | null = null;
  note = "";
  private solvedAt = 0;
  private onPop = () => this.route();
  private onKey = (e: KeyboardEvent) => this.key(e);

  constructor(private opts: ClueClubOptions) {
    this.root = document.createElement("div");
    this.root.id = "clue-club";
    this.root.className = "cc";
    this.root.setAttribute("lang", "en");
    document.body.appendChild(this.root);
    document.getElementById("game")?.setAttribute("aria-hidden", "true");
    this.root.addEventListener("click", (e) => this.click(e));
    this.root.addEventListener("pointerdown", (e) => this.lensPointer(e));
    this.root.addEventListener("pointermove", (e) => this.lensPointer(e));
    window.addEventListener("popstate", this.onPop);
    window.addEventListener("keydown", this.onKey);
    // route() below explains a locked level and moves old or unknown links to the map.
    const hash = isClueRoute() ? location.hash : "#clue-club";
    if (opts.mode === "push") history.pushState({ cc: 1 }, "", hash);
    else history.replaceState(opts.mode === "navigated" ? { cc: 1 } : history.state, "", hash);
    this.route();
  }

  // ───────── routing ─────────

  private route() {
    if (!isClueRoute()) return this.close();
    this.prog = new ClueProgress(); // pick up stars saved since (another tab, an earlier visit)
    const n = parseRoute(location.hash);
    if (n === null) {
      // Old links (#clue-club/case-3, #clue-club/casebook) and unknown ones land on the level map.
      if (location.hash !== "#clue-club") history.replaceState(history.state, "", "#clue-club");
      this.leaveLevel();
      return this.renderMap();
    }
    if (!this.prog.unlocked(n)) {
      this.note = `Solve level ${n - 1} first to open level ${n}.`;
      history.replaceState(history.state, "", "#clue-club");
      this.leaveLevel();
      return this.renderMap();
    }
    if (this.play?.level.n !== n) {
      this.start(n);
      this.renderLevel(true);
      if (listening) this.startFilm();
    } else this.renderLevel(true);
  }

  private leaveLevel() {
    voice.stop();
    this.play = null;
  }

  private start(n: number) {
    voice.stop();
    const level = LEVELS[n - 1];
    this.play = {
      phase: "brief", film: { i: -1, playing: false, started: false }, cam: "room", caption: null, notes: {},
      proof: { opts: proofOptions(level), out: [], misses: 0, first: null },
      level, built: buildScene(level), picked: null, wrong: [], feedback: null, hint: false, lens: false, lensAt: [W / 2, H / 2], misses: 0, shown: false, done: null,
    };
    track("cc_level_start", { level: n });
  }

  /** From the map: a level gets its own history entry, so Back returns to the map. */
  private openLevel(n: number) {
    if (!this.prog.unlocked(n)) return;
    this.note = "";
    history.pushState({ ...(history.state ?? {}), lv: 1 }, "", `#clue-club/level-${n}`);
    this.route();
  }

  private toMap() {
    if (history.state?.lv) history.back();
    else {
      history.replaceState(history.state, "", "#clue-club");
      this.route();
    }
  }

  private nextLevel() {
    const n = this.play!.level.n + 1;
    if (n > LEVELS.length || !this.prog.unlocked(n)) return this.toMap();
    history.replaceState(history.state, "", `#clue-club/level-${n}`);
    this.route();
  }

  exit() {
    if (history.state?.cc && !history.state?.lv) history.back(); // popstate closes the screen
    else {
      history.replaceState(null, "", location.pathname + location.search);
      this.close();
    }
  }

  close() {
    window.removeEventListener("popstate", this.onPop);
    window.removeEventListener("keydown", this.onKey);
    voice.stop();
    this.root.remove();
    document.getElementById("game")?.removeAttribute("aria-hidden");
    open = null;
    this.opts.onClose();
  }

  // ───────── level map ─────────

  private renderMap() {
    const p = this.prog;
    const next = p.next;
    const tiers = TIERS.map((t) => {
      const tiles = LEVELS.filter((l) => l.tier === t.id)
        .map((l) => {
          const open = p.unlocked(l.n);
          const st = p.stars(l.id);
          const proved = p.proved(l.id);
          const isNext = open && !p.solved(l.id) && l.n === next;
          const state = !open ? "Locked" : st ? `${st} of 3 stars${proved ? ", proof found" : ""}` : "Not solved yet";
          return `<li><button class="cc-tile${open ? "" : " is-locked"}${isNext ? " is-next" : ""}" data-act="level" data-n="${l.n}" ${open ? "" : 'aria-disabled="true"'} aria-label="Level ${l.n}: ${esc(l.title)}. ${state}.">
            <span class="cc-tile-n">${l.n}</span>
            <span class="cc-tile-name">${esc(l.title)}</span>
            <span class="cc-tile-foot">${open ? (st ? `${stars(st)}${proved ? '<span class="cc-seal" aria-hidden="true">🔎</span>' : ""}` : isNext ? '<span class="cc-play">Play ▶</span>' : stars(0)) : '<span class="cc-lock" aria-hidden="true">🔒</span>'}</span>
          </button></li>`;
        })
        .join("");
      return `<section class="cc-tier cc-tier-${t.id}" aria-labelledby="tier-${t.id}"><h2 id="tier-${t.id}"><span class="cc-tier-name">${t.name}</span> <span class="cc-tier-blurb">${t.blurb}</span></h2><ol class="cc-tiles">${tiles}</ol></section>`;
    }).join("");
    this.root.innerHTML = `
      <header class="cc-top">
        <button class="cc-btn cc-btn-ghost" data-act="exit">← Little Learners</button>
        <span class="cc-total" aria-label="${p.totalStars} of ${LEVELS.length * 3} stars">★ ${p.totalStars}/${LEVELS.length * 3}</span>
      </header>
      <main class="cc-map">
        <div class="cc-hero">
          <svg viewBox="0 0 120 120" class="cc-hero-icon" aria-hidden="true"><circle cx="50" cy="50" r="32" fill="#e3f2fd" stroke="#263238" stroke-width="7"/><path d="M73 73 L104 104" stroke="#263238" stroke-width="13" stroke-linecap="round"/><path d="M73 73 L104 104" stroke="#ffca28" stroke-width="6" stroke-linecap="round"/><circle cx="40" cy="42" r="8" fill="#fff"/></svg>
          <div>
            <h1 tabindex="-1" id="cc-h">Clue Club</h1>
            <p>Watch each case, listen to the suspects, and look closely. One small detail gives the culprit away. Then prove it!</p>
            <p class="cc-hero-stats"><span>${p.solvedCount}/${LEVELS.length} solved</span><span>🔎 ${p.provedCount}/${LEVELS.length} proofs</span></p>
          </div>
        </div>
        ${this.note ? `<p class="cc-note" role="status">${esc(this.note)}</p>` : ""}
        ${tiers}
        <p class="cc-foot">${p.solvedCount === LEVELS.length ? "You solved every case. Mastermind Detective! Replay any level to win more stars and proofs." : "Each level opens the next. Prove it right the first time to earn a 🔎 seal."}</p>
      </main>`;
    this.root.scrollTop = 0;
    (this.root.querySelector("#cc-h") as HTMLElement | null)?.focus({ preventScroll: true });
  }

  // ───────── camera ─────────

  /** Zoom and offset (as fractions of the picture) that put the camera's subject in the middle. */
  private camera(cam: string): { z: number; tx: number; ty: number } {
    const s = this.play!;
    if (REDUCED() || cam === "room") return { z: 1, tx: 0, ty: 0 };
    let cx = W / 2, cy = H / 2, z = 1;
    if (cam.startsWith("prop.")) {
      const p = s.built.props[cam.slice(5)];
      if (!p) return { z: 1, tx: 0, ty: 0 };
      [cx, cy] = p;
      z = 2.2;
    } else {
      const b = s.built.suspects[cam]?.box;
      if (!b) return { z: 1, tx: 0, ty: 0 };
      cx = b.x + b.w / 2;
      cy = b.y + Math.min(b.h * 0.36, 128);
      z = Math.max(1.6, Math.min(2.2, 560 / b.h));
    }
    const fit = (f: number) => Math.max(1 - z, Math.min(0, 0.5 - z * f));
    return { z, tx: fit(cx / W), ty: fit(cy / H) };
  }

  private camStyle(cam: string) {
    const c = this.camera(cam);
    return `transform:translate(${(c.tx * 100).toFixed(2)}%,${(c.ty * 100).toFixed(2)}%) scale(${c.z.toFixed(3)});--z:${c.z.toFixed(3)}`;
  }

  // ───────── case film ─────────

  private filmLines() {
    return CASES[this.play!.level.id].brief;
  }

  private startFilm() {
    const s = this.play;
    if (!s || s.done) return;
    listening = true;
    s.phase = "brief";
    s.film = { i: 0, playing: true, started: true };
    track("cc_film_play", { level: s.level.n });
    this.renderLevel();
    this.playLine();
  }

  private playLine() {
    const s = this.play!;
    const lines = this.filmLines();
    const line = lines[s.film.i];
    if (!line) return this.endFilm();
    s.cam = line.cam;
    s.caption = { who: line.who, text: line.text };
    this.applyFilm();
    const at = s.film.i;
    voice.play(clip.brief(s.level.id, at), {
      text: line.text,
      onEnd: () => {
        if (this.play !== s || s.film.i !== at || !s.film.playing) return;
        window.setTimeout(() => {
          if (this.play !== s || s.film.i !== at || !s.film.playing) return;
          s.film.i++;
          this.playLine();
        }, 260);
      },
      onBlocked: () => {
        // No sound before a tap (a direct link): show the start button again.
        if (this.play !== s) return;
        s.film = { i: -1, playing: false, started: false };
        s.cam = "room";
        s.caption = null;
        this.renderLevel();
      },
    });
  }

  private pauseFilm() {
    const s = this.play!;
    if (!s.film.playing) return;
    s.film.playing = false;
    voice.pause();
    this.applyFilm();
  }

  private resumeFilm() {
    const s = this.play!;
    if (s.film.playing || s.film.i < 0) return;
    s.film.playing = true;
    if (!voice.resume()) this.playLine();
    this.applyFilm();
  }

  private endFilm(skipped = false) {
    const s = this.play!;
    voice.stop();
    if (skipped && !s.film.started) listening = false;
    else track("cc_film_done", { level: s.level.n, skipped });
    s.film = { i: -1, playing: false, started: s.film.started || !skipped };
    s.cam = "room";
    s.caption = null;
    if (s.phase === "brief") s.phase = "pick";
    this.renderLevel();
    if (!skipped) (this.root.querySelector(".cc-pick-label") as HTMLElement | null)?.focus({ preventScroll: true });
  }

  /** Updates the camera, caption and speaker without redrawing (so the camera glides). */
  private applyFilm() {
    const s = this.play!;
    const cam = this.root.querySelector<HTMLElement>(".cc-cam");
    if (cam) cam.setAttribute("style", this.camStyle(s.cam));
    this.root.querySelectorAll(".cc-badge").forEach((b) => b.classList.toggle("is-talking", !!s.caption && (b as HTMLElement).dataset.id === s.caption.who));
    const cap = this.root.querySelector<HTMLElement>(".cc-caption");
    if (cap) cap.outerHTML = this.captionHtml();
    const stage = this.root.querySelector<HTMLElement>(".cc-stage");
    stage?.classList.toggle("is-film", s.film.playing);
    this.root.querySelector(".cc-filmrow")?.classList.toggle("is-empty", !s.caption);
    const pp = this.root.querySelector<HTMLElement>('[data-act="film-pause"]');
    if (pp) {
      pp.innerHTML = s.film.playing ? ICON_PAUSE : ICON_PLAY;
      pp.setAttribute("aria-label", s.film.playing ? "Pause the case" : "Play the case");
    }
  }

  private captionHtml() {
    const s = this.play!;
    const c = s.caption;
    if (!c) return `<div class="cc-caption" hidden></div>`;
    const n = c.who === "chief" ? "" : numOf(s.level, c.who);
    return `<div class="cc-caption${c.who === "chief" ? " is-chief" : ""}"><span class="cc-cap-who">${n ? `<span class="cc-cap-n">${n}</span>` : "🕵️ "}${esc(nameOf(s.level, c.who))}</span><span class="cc-cap-text">${esc(c.text)}</span></div>`;
  }

  /** A voiced line after the film (feedback, hints, the reveal), only when the child chose to listen. */
  private say(path: string, text: string, onEnd?: () => void) {
    if (!listening) return onEnd?.();
    voice.play(path, { text, onEnd });
  }

  // ───────── level ─────────

  private renderLevel(fresh = false) {
    const s = this.play!;
    const L = s.level;
    const tier = TIERS.find((t) => t.id === L.tier)!;
    const q = esc(L.question).replace(esc(L.keyword), `<mark>${esc(L.keyword)}</mark>`);
    const focusKey = (document.activeElement as HTMLElement | null)?.dataset?.k;
    const solved = s.phase === "result";
    const filmOn = s.phase === "brief" && s.film.i >= 0;
    const badges = L.suspects
      .map((p, i) => {
        const b = s.built.suspects[p.id];
        const out = s.wrong.includes(p.id);
        const isAns = s.done !== null && p.id === L.answer;
        const sel = s.picked === p.id;
        const box = b.box;
        const style = `left:${(box.x / W) * 100}%;top:${(box.y / H) * 100}%;width:${(box.w / W) * 100}%;height:${(Math.min(box.h, H - box.y) / H) * 100}%`;
        const badge = `left:${(b.badge[0] / W) * 100}%;top:${(b.badge[1] / H) * 100}%`;
        const off = solved || out || s.done !== null;
        return `<button class="cc-suspect${sel ? " is-picked" : ""}${out ? " is-out" : ""}${isAns ? " is-answer" : ""}" style="${style}" data-act="pick" data-id="${p.id}" data-k="s-${p.id}" ${off ? 'tabindex="-1"' : ""} aria-pressed="${sel}" aria-label="Suspect ${i + 1}, ${esc(p.name)}${out ? ", ruled out" : ""}: ${esc(describe(p))}"></button>
          <span class="cc-badge${sel ? " is-picked" : ""}${out ? " is-out" : ""}${isAns ? " is-answer" : ""}${s.caption?.who === p.id ? " is-talking" : ""}" data-id="${p.id}" style="${badge}" aria-hidden="true">${out ? "✗" : i + 1}</span>`;
      })
      .join("");
    const startCard =
      s.phase === "brief" && s.film.i < 0
        ? `<div class="cc-start"><div class="cc-start-card">
            <p class="cc-start-kicker">Case ${L.n} · ${esc(tier.name)}</p>
            <p class="cc-start-title">${esc(L.title)}</p>
            <button class="cc-btn cc-btn-main cc-start-play" data-act="film-play" data-k="film-play">▶ Play the case <span class="cc-start-len">${this.filmLength()}</span></button>
            <button class="cc-btn cc-btn-ghost cc-start-skip" data-act="film-skip" data-k="film-skip">Skip, I'll just look</button>
          </div></div>`
        : "";
    const filmRow =
      filmOn || s.caption
        ? `<div class="cc-filmrow">
            ${filmOn ? `<button class="cc-fbtn" data-act="film-pause" data-k="film-pause" aria-label="${s.film.playing ? "Pause the case" : "Play the case"}">${s.film.playing ? ICON_PAUSE : ICON_PLAY}</button>` : ""}
            ${this.captionHtml()}
            ${filmOn ? `<button class="cc-fbtn cc-fbtn-skip" data-act="film-end" data-k="film-end">Skip ⏭</button>` : ""}
          </div>`
        : `<div class="cc-filmrow is-empty">${this.captionHtml()}</div>`;
    const stage = `<div class="cc-stage${s.lens ? " is-lens" : ""}${solved ? " is-solved" : ""}${s.film.playing ? " is-film" : ""}${s.done && !solved ? " is-closing" : ""}" data-k="stage" ${s.lens ? 'tabindex="0" aria-label="Magnifier. Use the arrow keys to move it."' : ""}>
        <div class="cc-cam" style="${this.camStyle(s.cam)}">
          <svg class="cc-scene" viewBox="0 0 ${W} ${H}" aria-hidden="true" focusable="false"><g id="cc-body">${s.built.body}</g></svg>
          <svg class="cc-marks" viewBox="0 0 ${W} ${H}" aria-hidden="true" focusable="false">${this.overlay()}</svg>
          ${badges}
        </div>
        ${s.lens ? this.lensHtml() : ""}
        ${startCard}
      </div>
      ${filmRow}`;
    const below = solved ? this.resultHtml() : s.phase === "proof" ? this.proofHtml() : this.pickHtml();
    this.root.innerHTML = `
      <header class="cc-top">
        <button class="cc-btn cc-btn-ghost" data-act="map" data-k="map">← Levels</button>
        <span class="cc-lvl cc-tier-${L.tier}"><span class="cc-lvl-tier">${tier.name}</span> Level ${L.n} of ${LEVELS.length}</span>
        <span class="cc-total" aria-label="${this.prog.totalStars} stars">★ ${this.prog.totalStars}</span>
      </header>
      <main class="cc-level">
        <h1 class="cc-q" tabindex="-1" id="cc-h">${q}</h1>
        ${L.note ? `<p class="cc-rule"><span aria-hidden="true">⚖️</span> ${esc(L.note)}</p>` : ""}
        ${stage}
        <div class="cc-below">${below}</div>
        <details class="cc-desc"><summary>Describe the picture and read the case</summary><p>${esc(L.scene)}</p><ol>${L.suspects.map((p, i) => `<li>${i + 1}. <b>${esc(p.name)}</b>: ${esc(describe(p))}${p.says ? `. Says: “${esc(p.says)}”` : ""}</li>`).join("")}</ol>
          <p><b>The case:</b></p><ol class="cc-script">${this.filmLines().map((l) => `<li><b>${esc(nameOf(L, l.who))}:</b> ${esc(l.text)}</li>`).join("")}</ol></details>
      </main>`;
    if (fresh) {
      this.root.scrollTop = 0;
      (this.root.querySelector("#cc-h") as HTMLElement | null)?.focus({ preventScroll: true });
    } else if (focusKey) (this.root.querySelector(`[data-k="${focusKey}"]`) as HTMLElement | null)?.focus({ preventScroll: true });
  }

  private filmLength() {
    const L = this.play!.level;
    const sec = Math.round(this.filmLines().reduce((a, l, i) => a + voice.lengthOf(clip.brief(L.id, i), l.text) + 0.26, 0));
    return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}`;
  }

  /** Tools, the answer cards (a picture of each suspect and their words) and Accuse. */
  private pickHtml() {
    const s = this.play!;
    const L = s.level;
    const statements = L.suspects.some((p) => p.says);
    const cards = L.suspects
      .map((p, i) => {
        const out = s.wrong.includes(p.id);
        const sel = s.picked === p.id;
        const face = s.built.suspects[p.id].anchors.face ?? s.built.suspects[p.id].anchors.head;
        const r = p.pet ? 46 : 52;
        const quote = quoteOf(L, p);
        const note = s.notes[p.id];
        return `<li class="cc-card${sel ? " is-picked" : ""}${out ? " is-out" : ""}">
          <button class="cc-card-main" data-act="pick" data-id="${p.id}" data-k="c-${p.id}" aria-pressed="${sel}" ${out ? 'aria-disabled="true"' : ""}>
            <span class="cc-card-pic"><svg viewBox="${face[0] - r} ${face[1] - r} ${r * 2} ${r * 2}" aria-hidden="true" focusable="false"><use href="#cc-body"/></svg></span><span class="cc-card-n" aria-hidden="true">${out ? "✗" : i + 1}</span>
            <span class="cc-card-text"><span class="cc-card-name">${esc(p.name)}${out ? '<span class="cc-sr"> (ruled out)</span>' : ""}</span>
            ${quote ? `<span class="cc-card-quote">“${esc(quote)}”</span>` : ""}</span>
          </button>
          ${statements && p.says ? `<button class="cc-note-btn${note ? ` is-${note}` : ""}" data-act="note" data-id="${p.id}" data-k="n-${p.id}" aria-label="My note on ${esc(p.name)}'s words: ${note === "t" ? "true" : note === "f" ? "false" : "not sure"}. Tap to change.">${note === "t" ? "✓ True" : note === "f" ? "✗ False" : "? Note"}</button>` : ""}
        </li>`;
      })
      .join("");
    const picked = L.suspects.find((p) => p.id === s.picked);
    const canShow = s.misses >= 2 || (this.prog.rec(L.id).misses >= 2 && !this.prog.solved(L.id));
    return `<div class="cc-tools">
        <button class="cc-btn cc-tool" data-act="film-play" data-k="replay" aria-label="${s.film.started ? "Replay" : "Play"} the case">▶ ${s.film.started ? "Replay" : "Play"}<span class="cc-long"> the case</span></button>
        <button class="cc-btn cc-tool${s.lens ? " is-on" : ""}" data-act="lens" data-k="lens" aria-pressed="${s.lens}">🔍 ${s.lens ? "Lens on" : "Magnifier"}</button>
        <button class="cc-btn cc-tool" data-act="hint" data-k="hint" aria-expanded="${s.hint}">💡 Hint</button>
      </div>
      ${s.lens ? `<p class="cc-tip">Tap or drag on the picture to look closer${matchMedia?.("(hover: hover)").matches ? ", or use the arrow keys" : ""}. Turn the magnifier off to pick a suspect in the picture.</p>` : ""}
      ${s.hint ? `<p class="cc-hint" role="note"><b>Hint:</b> ${esc(L.hint)}</p>` : ""}
      <div class="cc-pick" role="group" aria-labelledby="cc-pick-l">
        <p class="cc-pick-label" id="cc-pick-l" tabindex="-1">Who is it? Pick a suspect${statements ? '<span class="cc-long">. Tap “Note” to mark what\'s true</span>' : ""}:</p>
        <ol class="cc-cards" data-n="${L.suspects.length}">${cards}</ol>
      </div>
      <button class="cc-btn cc-accuse" data-act="accuse" data-k="accuse" ${picked ? "" : 'aria-disabled="true"'}>${picked ? `Accuse ${esc(picked.name)}` : "Pick a suspect first"}</button>
      <div class="cc-feedback" role="status" aria-live="polite">${s.feedback ? `<p class="cc-fb cc-fb-${s.feedback.kind}">${s.feedback.kind === "wrong" ? '<span aria-hidden="true">✗ </span>Not quite. ' : ""}${esc(s.feedback.text)}</p>` : ""}</div>
      ${canShow ? `<button class="cc-btn cc-btn-ghost cc-show" data-act="show" data-k="show">Show me the answer</button>` : ""}`;
  }

  /** "Prove it!": after the right accusation, which clue proves it? */
  private proofHtml() {
    const s = this.play!;
    const L = s.level;
    const culprit = L.suspects.find((p) => p.id === L.answer)!;
    const reply = CASES[L.id].reply;
    const opts = s.proof.opts
      .map((o, i) => {
        const out = s.proof.out.includes(o);
        return `<li><button class="cc-proof-opt${out ? " is-out" : ""}" data-act="proof" data-i="${i}" data-k="p-${i}" ${out ? 'aria-disabled="true"' : ""}><span class="cc-proof-l" aria-hidden="true">${out ? "✗" : "ABC"[i]}</span>${esc(o)}${out ? '<span class="cc-sr"> (not the proof)</span>' : ""}</button></li>`;
      })
      .join("");
    return `<section class="cc-proof" aria-labelledby="cc-proof-h">
        <p class="cc-got"><span aria-hidden="true">🎯</span> You caught ${esc(culprit.name)}!</p>
        <p class="cc-reply"><b>${esc(nameOf(L, reply.who))}:</b> “${esc(reply.text)}”</p>
        <h2 id="cc-proof-h" tabindex="-1">Prove it! Which clue proves it?</h2>
        <ol class="cc-proof-opts">${opts}</ol>
        <div class="cc-feedback" role="status" aria-live="polite">${s.feedback ? `<p class="cc-fb cc-fb-${s.feedback.kind}">${esc(s.feedback.text)}</p>` : ""}</div>
      </section>`;
  }

  /** Dimmed suspects who were ruled out, and the spotlight reveal once the case is closed. */
  private overlay() {
    const s = this.play!;
    let out = "";
    for (const id of s.wrong) {
      const b = s.built.suspects[id].box;
      out += `<rect x="${b.x}" y="${b.y}" width="${b.w}" height="${Math.min(b.h, H - b.y)}" rx="14" fill="#fff" opacity=".55"/>`;
    }
    if (s.phase !== "result") return out;
    const pts = s.level.reveal.map((r) => ({ ...r, p: spot(s.built, r.at)! })).filter((r) => r.p);
    const R = 30;
    out += `<defs><mask id="cc-spot"><rect width="${W}" height="${H}" fill="#fff"/>${pts.map((r) => `<circle cx="${r.p[0]}" cy="${r.p[1]}" r="${R}" fill="#000"/>`).join("")}</mask></defs>`;
    out += `<rect width="${W}" height="${H}" fill="#0d1b2a" opacity=".58" mask="url(#cc-spot)"/>`;
    out += pts.map((r) => `<circle class="cc-ring" cx="${r.p[0]}" cy="${r.p[1]}" r="${R}" fill="none" stroke="#ffd54f" stroke-width="6"/>`).join("");
    for (const t of placeTags(pts.map((r) => ({ p: r.p, label: r.label })), R))
      out += `<g class="cc-tag"><rect x="${t.x}" y="${t.y}" width="${t.w}" height="${TAG_H}" rx="14" fill="#ffd54f" stroke="#263238" stroke-width="2.5"/><text x="${t.x + t.w / 2}" y="${t.y + 19}" text-anchor="middle" font-size="17" font-weight="700" fill="#263238" font-family="Fredoka Variable, system-ui, sans-serif">${esc(t.label)}</text></g>`;
    return out;
  }

  private lensHtml() {
    const s = this.play!;
    const [x, y] = s.lensAt;
    const v = (LENS * W) / ZOOM;
    return `<div class="cc-lens" style="left:${(x / W) * 100}%;top:${(y / H) * 100}%" aria-hidden="true"><svg viewBox="${x - v / 2} ${y - v / 2} ${v} ${v}"><use href="#cc-body"/></svg></div>`;
  }

  /** For statement levels: which statements are true, now that we know who did it. */
  private truthTable() {
    const L = this.play!.level;
    if (!L.suspects.some((p) => p.says)) return "";
    let truth: Record<string, boolean>;
    if (L.rule.truths !== undefined) {
      const t = truthPatterns(L, L.answer).find((t) => t.filter(Boolean).length === L.rule.truths);
      if (!t) return "";
      truth = Object.fromEntries(L.suspects.map((p, i) => [p.id, t[i]]));
    } else truth = Object.fromEntries(L.suspects.map((p) => [p.id, L.rule.truthful ? p.id === L.answer : p.id !== L.answer]));
    return `<ol class="cc-truth" aria-label="Who told the truth">${L.suspects
      .filter((p) => p.says)
      .map((p) => `<li class="${truth[p.id] ? "is-t" : "is-f"}"><span class="cc-truth-mark">${truth[p.id] ? "✓ True" : "✗ False"}</span><span><b>${esc(p.name)}:</b> “${esc(p.says!)}”</span></li>`)
      .join("")}</ol>`;
  }

  private resultHtml() {
    const s = this.play!;
    const d = s.done!;
    const L = s.level;
    const last = L.n === LEVELS.length;
    const praise = d.stars === 3 ? "Brilliant detective work!" : d.stars === 2 ? "Case closed. Good thinking!" : s.shown ? "Now you know the trick for next time." : "You got there. Great persistence!";
    const better = !d.first && d.best > d.stars ? `<p class="cc-small">Your best for this level is still ${d.best} stars.</p>` : "";
    const proof = s.shown ? "" : s.proof.first ? `<p class="cc-seal-line"><span aria-hidden="true">🔎</span> Proof found on the first try!</p>` : `<p class="cc-small">You found the proof. Get it first try next time for a 🔎 seal.</p>`;
    return `<section class="cc-result" aria-labelledby="cc-res-h">
        <h2 id="cc-res-h" tabindex="-1">Case closed! <span class="cc-sr">${d.stars} of 3 stars.</span></h2>
        <p class="cc-result-stars">${stars(d.stars)}</p>
        <p class="cc-praise">${praise}</p>
        ${proof}
        <p class="cc-explain">${esc(L.explain)}</p>
        ${this.truthTable()}
        ${better}
        <div class="cc-result-btns">
          ${last ? `<button class="cc-btn cc-btn-main" data-act="map" data-k="map2">See all levels</button>` : `<button class="cc-btn cc-btn-main" data-act="next" data-k="next">Next case ▶</button>`}
          <button class="cc-btn cc-btn-ghost" data-act="again" data-k="again">Play again</button>
        </div>
      </section>`;
  }

  // ───────── actions ─────────

  private click(e: MouseEvent) {
    const el = (e.target as HTMLElement).closest<HTMLElement>("[data-act]");
    if (!el || !this.root.contains(el)) {
      // A tap on the picture pauses or carries on the case film.
      const s = this.play;
      if (s?.phase === "brief" && s.film.i >= 0 && (e.target as HTMLElement).closest?.(".cc-stage")) s.film.playing ? this.pauseFilm() : this.resumeFilm();
      return;
    }
    const act = el.dataset.act!;
    if (Date.now() - this.solvedAt < GUARD_MS && (act === "next" || act === "again" || act === "map")) return;
    switch (act) {
      case "exit":
        return this.exit();
      case "level":
        return this.openLevel(Number(el.dataset.n));
      case "map":
        return this.toMap();
      case "next":
        return this.nextLevel();
      case "again":
        this.start(this.play!.level.n);
        this.renderLevel(true);
        if (listening) this.startFilm();
        return;
      case "film-play":
        this.play!.lens = false;
        this.root.querySelector(".cc-stage")?.scrollIntoView?.({ block: "nearest", behavior: REDUCED() ? "auto" : "smooth" });
        return this.startFilm();
      case "film-skip":
        return this.endFilm(true);
      case "film-end":
        return this.endFilm(false);
      case "film-pause":
        return this.play!.film.playing ? this.pauseFilm() : this.resumeFilm();
      case "pick":
        return this.pick(el.dataset.id!);
      case "note": {
        const s = this.play!;
        const id = el.dataset.id!;
        const n = s.notes[id];
        if (n === "t") s.notes[id] = "f";
        else if (n === "f") delete s.notes[id];
        else s.notes[id] = "t";
        return this.renderLevel();
      }
      case "accuse":
        return this.accuse();
      case "hint": {
        const s = this.play!;
        this.stopFilmFor();
        s.hint = !s.hint;
        if (s.hint) {
          track("cc_hint", { level: s.level.n });
          this.say(clip.hint(s.level.id), s.level.hint);
        }
        return this.renderLevel();
      }
      case "lens":
        this.stopFilmFor();
        this.play!.lens = !this.play!.lens;
        return this.renderLevel();
      case "proof":
        return this.answerProof(Number(el.dataset.i));
      case "show":
        return this.showMe();
    }
  }

  /** Leaves the film (if it is playing) for the line-up. */
  private stopFilmFor() {
    const s = this.play!;
    if (s.phase !== "brief") return;
    voice.stop();
    s.film = { i: -1, playing: false, started: s.film.started };
    s.cam = "room";
    s.caption = null;
    s.phase = "pick";
  }

  private pick(id: string) {
    const s = this.play!;
    if (s.done || s.wrong.includes(id)) return;
    this.stopFilmFor();
    s.picked = s.picked === id ? null : id;
    sfx.pop();
    this.renderLevel();
  }

  private accuse() {
    const s = this.play!;
    if (s.done || !s.picked) return;
    this.stopFilmFor();
    const L = s.level;
    if (isCorrect(L, s.picked)) return this.caught();
    const who = s.picked;
    s.wrong.push(who);
    s.misses++;
    this.prog.miss(L.id);
    s.feedback = { kind: "wrong", text: L.wrong[who] ?? "Look again." };
    s.picked = null;
    sfx.tryAgain();
    track("cc_miss", { level: L.n });
    this.renderLevel();
    this.say(clip.wrong(L.id, who), s.feedback.text);
    (this.root.querySelector(".cc-fb") as HTMLElement | null)?.scrollIntoView?.({ block: "nearest", behavior: REDUCED() ? "auto" : "smooth" });
  }

  /** The right accusation: stars are saved now; then the culprit speaks and the child proves it. */
  private caught() {
    const s = this.play!;
    const L = s.level;
    s.picked = null;
    s.lens = false;
    s.feedback = null;
    s.done = this.prog.solve(L.id, { misses: s.misses, shown: false });
    this.solvedAt = Date.now();
    sfx.success();
    track("cc_solve", { level: L.n, stars: s.done.stars, first: s.done.first });
    s.phase = "proof";
    const reply = CASES[L.id].reply;
    s.cam = reply.who === "chief" ? L.answer : reply.who;
    s.caption = { who: reply.who, text: reply.text };
    this.renderLevel();
    (this.root.querySelector("#cc-proof-h") as HTMLElement | null)?.focus({ preventScroll: true });
    this.root.querySelector(".cc-stage")?.scrollIntoView?.({ block: "start", behavior: REDUCED() ? "auto" : "smooth" });
    this.say(clip.reply(L.id), reply.text, () => {
      if (this.play !== s || s.phase !== "proof") return;
      this.say(clip.common("proofAsk"), COMMON.proofAsk);
    });
  }

  private answerProof(i: number) {
    const s = this.play!;
    if (s.phase !== "proof") return;
    const o = s.proof.opts[i];
    if (!o || s.proof.out.includes(o)) return;
    const L = s.level;
    if (o !== CASES[L.id].proof.right) {
      s.proof.out.push(o);
      s.proof.misses++;
      s.feedback = { kind: "wrong", text: "That's true, but it doesn't prove it. Look at the picture again." };
      sfx.tryAgain();
      this.renderLevel();
      this.say(clip.common("proofWrong"), COMMON.proofWrong);
      return;
    }
    s.proof.first = s.proof.misses === 0;
    this.prog.prove(L.id, s.proof.first);
    track("cc_proof", { level: L.n, first: s.proof.first });
    sfx.success();
    this.reveal();
    this.say(clip.common("proofRight"), COMMON.proofRight, () => {
      if (this.play === s && s.phase === "result") this.say(clip.explain(L.id), L.explain);
    });
  }

  private showMe() {
    const s = this.play!;
    if (s.done) return;
    this.stopFilmFor();
    s.shown = true;
    this.prog.show(s.level.id);
    track("cc_show", { level: s.level.n });
    s.done = this.prog.solve(s.level.id, { misses: s.misses, shown: true });
    this.solvedAt = Date.now();
    this.reveal();
    this.say(clip.explain(s.level.id), s.level.explain);
  }

  /** The spotlight reveal and the result. */
  private reveal() {
    const s = this.play!;
    s.phase = "result";
    s.picked = null;
    s.lens = false;
    s.feedback = null;
    s.cam = "room";
    s.caption = null;
    this.solvedAt = Date.now();
    this.renderLevel();
    this.root.querySelector<HTMLElement>("#cc-res-h")?.focus({ preventScroll: true });
    // On phones the result sits under the picture: bring the picture (with its spotlights) into view first.
    this.root.querySelector(".cc-stage")?.scrollIntoView?.({ block: "start", behavior: REDUCED() ? "auto" : "smooth" });
  }

  // ───────── magnifier ─────────

  private lensPointer(e: PointerEvent) {
    const s = this.play;
    if (!s?.lens || s.phase === "result") return;
    if (e.type === "pointermove" && e.pointerType !== "mouse" && e.buttons === 0) return;
    const stage = (e.target as HTMLElement).closest?.(".cc-stage") as HTMLElement | null;
    if (!stage) return;
    const r = stage.getBoundingClientRect();
    s.lensAt = [Math.max(0, Math.min(W, ((e.clientX - r.left) / r.width) * W)), Math.max(0, Math.min(H, ((e.clientY - r.top) / r.height) * H))];
    this.moveLens();
  }

  private moveLens() {
    const s = this.play!;
    const lens = this.root.querySelector<HTMLElement>(".cc-lens");
    if (!lens) return;
    const [x, y] = s.lensAt;
    lens.style.left = `${(x / W) * 100}%`;
    lens.style.top = `${(y / H) * 100}%`;
    const v = (LENS * W) / ZOOM;
    lens.querySelector("svg")?.setAttribute("viewBox", `${x - v / 2} ${y - v / 2} ${v} ${v}`);
  }

  private key(e: KeyboardEvent) {
    const s = this.play;
    if (!s || e.altKey || e.ctrlKey || e.metaKey) return;
    const t = e.target as HTMLElement;
    if (s.lens && t.closest?.(".cc-stage") && e.key.startsWith("Arrow")) {
      e.preventDefault();
      const d = e.shiftKey ? 60 : 24;
      const [x, y] = s.lensAt;
      s.lensAt = [Math.max(0, Math.min(W, x + (e.key === "ArrowLeft" ? -d : e.key === "ArrowRight" ? d : 0))), Math.max(0, Math.min(H, y + (e.key === "ArrowUp" ? -d : e.key === "ArrowDown" ? d : 0)))];
      return this.moveLens();
    }
    if (e.key === "Escape" && s.lens) {
      s.lens = false;
      this.renderLevel();
      (this.root.querySelector('[data-k="lens"]') as HTMLElement | null)?.focus();
      return;
    }
    // Space or K pauses the case film (when a button isn't focused).
    if (s.phase === "brief" && s.film.i >= 0 && (e.key === "k" || (e.key === " " && t.tagName !== "BUTTON"))) {
      e.preventDefault();
      return s.film.playing ? this.pauseFilm() : this.resumeFilm();
    }
    if (/INPUT|TEXTAREA/.test(t.tagName) || !/^[1-9]$/.test(e.key)) return;
    // Number keys pick a suspect; on "Prove it!" 1–3 pick a clue.
    if (s.phase === "proof") {
      const i = Number(e.key) - 1;
      if (i < s.proof.opts.length) {
        e.preventDefault();
        this.answerProof(i);
      }
      return;
    }
    if (!s.done) {
      const p = s.level.suspects[Number(e.key) - 1];
      if (p && !s.wrong.includes(p.id)) {
        e.preventDefault();
        this.pick(p.id);
        (this.root.querySelector(`[data-k="c-${p.id}"]`) as HTMLElement | null)?.focus({ preventScroll: true });
      }
    }
  }
}
