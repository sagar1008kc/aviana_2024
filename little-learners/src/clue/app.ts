/**
 * Clue Club: visual detective riddles in an accessible HTML layer over the Little Learners canvas.
 * Levels live in levels.ts, pictures in people.ts / rooms.ts / scene.ts and saved stars in progress.ts.
 */
import "./clue.css";
import { LEVELS, TIERS, describe, isCorrect, parseRoute, type Level } from "./levels";
import { ClueProgress } from "./progress";
import { buildScene, placeTags, spot, TAG_H, W, H, type Built } from "./scene";
import { readAloud, sfx } from "../audio";
import { track } from "../track";

const REDUCED = () => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
const ZOOM = 3;
/** Lens width as a share of the picture width (matches .cc-lens in clue.css). */
const LENS = 0.34;
/** How long after a solve taps are ignored, so a double tap on "Accuse" can't also press "Next level". */
const GUARD_MS = 800;

export const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

interface Play {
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
      this.play = null;
      return this.renderMap();
    }
    if (!this.prog.unlocked(n)) {
      this.note = `Solve level ${n - 1} first to open level ${n}.`;
      history.replaceState(history.state, "", "#clue-club");
      this.play = null;
      return this.renderMap();
    }
    if (this.play?.level.n !== n) this.start(n);
    this.renderLevel(true);
  }

  private start(n: number) {
    const level = LEVELS[n - 1];
    this.play = { level, built: buildScene(level), picked: null, wrong: [], feedback: null, hint: false, lens: false, lensAt: [W / 2, H / 2], misses: 0, shown: false, done: null };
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
    try {
      speechSynthesis.cancel();
    } catch {
      /* no speech */
    }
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
          const isNext = open && !p.solved(l.id) && l.n === next;
          const state = !open ? "Locked" : st ? `${st} of 3 stars` : "Not solved yet";
          return `<li><button class="cc-tile${open ? "" : " is-locked"}${isNext ? " is-next" : ""}" data-act="level" data-n="${l.n}" ${open ? "" : 'aria-disabled="true"'} aria-label="Level ${l.n}: ${esc(l.title)}. ${state}.">
            <span class="cc-tile-n">${l.n}</span>
            <span class="cc-tile-name">${esc(l.title)}</span>
            <span class="cc-tile-foot">${open ? (st ? stars(st) : isNext ? '<span class="cc-play">Play ▶</span>' : stars(0)) : '<span class="cc-lock" aria-hidden="true">🔒</span>'}</span>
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
            <p>Look closely at each picture. One small detail gives the culprit away. Can you spot it?</p>
          </div>
        </div>
        ${this.note ? `<p class="cc-note" role="status">${esc(this.note)}</p>` : ""}
        ${tiers}
        <p class="cc-foot">${p.solvedCount === LEVELS.length ? "You solved every case. Master Detective! Replay any level to win more stars." : `${p.solvedCount} of ${LEVELS.length} cases solved. Each level opens the next.`}</p>
      </main>`;
    this.root.scrollTop = 0;
    (this.root.querySelector("#cc-h") as HTMLElement | null)?.focus({ preventScroll: true });
  }

  // ───────── level ─────────

  private renderLevel(fresh = false) {
    const s = this.play!;
    const L = s.level;
    const tier = TIERS.find((t) => t.id === L.tier)!;
    const q = esc(L.question).replace(esc(L.keyword), `<mark>${esc(L.keyword)}</mark>`);
    const focusKey = (document.activeElement as HTMLElement | null)?.dataset?.k;
    const solved = s.done !== null;
    const badges = L.suspects
      .map((p, i) => {
        const b = s.built.suspects[p.id];
        const out = s.wrong.includes(p.id);
        const isAns = solved && p.id === L.answer;
        const sel = s.picked === p.id;
        const box = b.box;
        const style = `left:${(box.x / W) * 100}%;top:${(box.y / H) * 100}%;width:${(box.w / W) * 100}%;height:${(Math.min(box.h, H - box.y) / H) * 100}%`;
        const badge = `left:${(b.badge[0] / W) * 100}%;top:${(b.badge[1] / H) * 100}%`;
        return `<button class="cc-suspect${sel ? " is-picked" : ""}${out ? " is-out" : ""}${isAns ? " is-answer" : ""}" style="${style}" data-act="pick" data-id="${p.id}" data-k="s-${p.id}" ${solved || out ? 'tabindex="-1"' : ""} aria-pressed="${sel}" aria-label="Suspect ${i + 1}, ${esc(p.name)}${out ? ", ruled out" : ""}: ${esc(describe(p))}"></button>
          <span class="cc-badge${sel ? " is-picked" : ""}${out ? " is-out" : ""}${isAns ? " is-answer" : ""}" style="${badge}" aria-hidden="true">${out ? "✗" : i + 1}</span>`;
      })
      .join("");
    const marks = this.overlay();
    const says = L.suspects.some((p) => p.says)
      ? `<ol class="cc-says" aria-label="What they say">${L.suspects.map((p, i) => (p.says ? `<li class="${s.wrong.includes(p.id) ? "is-out" : ""}"><span class="cc-says-n" aria-hidden="true">${i + 1}</span><span><b>${esc(p.name)}:</b> “${esc(p.says)}”</span></li>` : "")).join("")}</ol>`
      : "";
    const chips = L.suspects
      .map((p, i) => {
        const out = s.wrong.includes(p.id);
        const sel = s.picked === p.id;
        return `<button class="cc-chip${sel ? " is-picked" : ""}${out ? " is-out" : ""}" data-act="pick" data-id="${p.id}" data-k="c-${p.id}" aria-pressed="${sel}" ${out ? 'aria-disabled="true"' : ""}><span class="cc-chip-n" aria-hidden="true">${out ? "✗" : i + 1}</span>${esc(p.name)}${out ? '<span class="cc-sr"> (ruled out)</span>' : ""}</button>`;
      })
      .join("");
    const picked = L.suspects.find((p) => p.id === s.picked);
    const canShow = s.misses >= 2 || (this.prog.rec(L.id).misses >= 2 && !this.prog.solved(L.id));
    const side = solved
      ? this.resultHtml()
      : `<div class="cc-tools">
          <button class="cc-btn cc-tool${s.lens ? " is-on" : ""}" data-act="lens" data-k="lens" aria-pressed="${s.lens}">🔍 ${s.lens ? "Magnifier on" : "Magnifier"}</button>
          <button class="cc-btn cc-tool" data-act="hint" data-k="hint" aria-expanded="${s.hint}">💡 Hint</button>
          <button class="cc-btn cc-tool cc-tool-icon" data-act="read" data-k="read" aria-label="Read the question aloud">🔊</button>
        </div>
        ${s.lens ? `<p class="cc-tip">Tap or drag on the picture to look closer${matchMedia?.("(hover: hover)").matches ? ", or use the arrow keys" : ""}. Turn the magnifier off to pick a suspect in the picture.</p>` : ""}
        ${s.hint ? `<p class="cc-hint" role="note"><b>Hint:</b> ${esc(L.hint)}</p>` : ""}
        ${says}
        <div class="cc-pick" role="group" aria-label="Pick a suspect">
          <p class="cc-pick-label">Who is it? Pick a suspect:</p>
          <div class="cc-chips">${chips}</div>
        </div>
        <button class="cc-btn cc-accuse" data-act="accuse" data-k="accuse" ${picked ? "" : 'aria-disabled="true"'}>${picked ? `Accuse ${esc(picked.name)}` : "Pick a suspect first"}</button>
        <div class="cc-feedback" role="status" aria-live="polite">${s.feedback ? `<p class="cc-fb cc-fb-${s.feedback.kind}">${s.feedback.kind === "wrong" ? '<span aria-hidden="true">✗ </span>Not quite. ' : ""}${esc(s.feedback.text)}</p>` : ""}</div>
        ${canShow ? `<button class="cc-btn cc-btn-ghost cc-show" data-act="show" data-k="show">Show me the answer</button>` : ""}`;
    this.root.innerHTML = `
      <header class="cc-top">
        <button class="cc-btn cc-btn-ghost" data-act="map" data-k="map">← Levels</button>
        <span class="cc-lvl cc-tier-${L.tier}"><span class="cc-lvl-tier">${tier.name}</span> Level ${L.n} of ${LEVELS.length}</span>
        <span class="cc-total" aria-label="${this.prog.totalStars} stars">★ ${this.prog.totalStars}</span>
      </header>
      <main class="cc-level">
        <h1 class="cc-q" tabindex="-1" id="cc-h">${q}</h1>
        <div class="cc-board">
          <div class="cc-stage${s.lens ? " is-lens" : ""}${solved ? " is-solved" : ""}" data-k="stage" ${s.lens ? 'tabindex="0" aria-label="Magnifier. Use the arrow keys to move it."' : ""}>
            <svg class="cc-scene" viewBox="0 0 ${W} ${H}" aria-hidden="true" focusable="false">${s.built.body}</svg>
            <svg class="cc-marks" viewBox="0 0 ${W} ${H}" aria-hidden="true" focusable="false">${marks}</svg>
            ${badges}
            ${s.lens ? this.lensHtml() : ""}
          </div>
          <div class="cc-side">${side}</div>
        </div>
        <details class="cc-desc"><summary>Describe the picture</summary><p>${esc(L.scene)}</p><ol>${L.suspects.map((p, i) => `<li>${i + 1}. <b>${esc(p.name)}</b>: ${esc(describe(p))}${p.says ? `. Says: “${esc(p.says)}”` : ""}</li>`).join("")}</ol></details>
      </main>`;
    if (fresh) {
      this.root.scrollTop = 0;
      (this.root.querySelector("#cc-h") as HTMLElement | null)?.focus({ preventScroll: true });
    } else if (focusKey) (this.root.querySelector(`[data-k="${focusKey}"]`) as HTMLElement | null)?.focus({ preventScroll: true });
  }

  /** Dimmed suspects who were ruled out, and the spotlight reveal once the case is closed. */
  private overlay() {
    const s = this.play!;
    let out = "";
    for (const id of s.wrong) {
      const b = s.built.suspects[id].box;
      out += `<rect x="${b.x}" y="${b.y}" width="${b.w}" height="${Math.min(b.h, H - b.y)}" rx="14" fill="#fff" opacity=".55"/>`;
    }
    if (!s.done) return out;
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
    return `<div class="cc-lens" style="left:${(x / W) * 100}%;top:${(y / H) * 100}%" aria-hidden="true"><svg viewBox="${x - v / 2} ${y - v / 2} ${v} ${v}">${s.built.body}</svg></div>`;
  }

  private resultHtml() {
    const s = this.play!;
    const d = s.done!;
    const L = s.level;
    const last = L.n === LEVELS.length;
    const praise = d.stars === 3 ? "Brilliant detective work!" : d.stars === 2 ? "Case closed. Good thinking!" : s.shown ? "Now you know the trick for next time." : "You got there. Great persistence!";
    const better = !d.first && d.best > d.stars ? `<p class="cc-small">Your best for this level is still ${d.best} stars.</p>` : "";
    return `<section class="cc-result" aria-labelledby="cc-res-h">
        <h2 id="cc-res-h" tabindex="-1">Case closed! <span class="cc-sr">${d.stars} of 3 stars.</span></h2>
        <p class="cc-result-stars">${stars(d.stars)}</p>
        <p class="cc-praise">${praise}</p>
        <p class="cc-explain">${esc(L.explain)}</p>
        ${better}
        <div class="cc-result-btns">
          ${last ? `<button class="cc-btn cc-btn-main" data-act="map" data-k="map2">See all levels</button>` : `<button class="cc-btn cc-btn-main" data-act="next" data-k="next">Next level ▶</button>`}
          <button class="cc-btn cc-btn-ghost" data-act="again" data-k="again">Play again</button>
        </div>
      </section>`;
  }

  // ───────── actions ─────────

  private click(e: MouseEvent) {
    const el = (e.target as HTMLElement).closest<HTMLElement>("[data-act]");
    if (!el || !this.root.contains(el)) return;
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
        return this.renderLevel(true);
      case "pick":
        return this.pick(el.dataset.id!);
      case "accuse":
        return this.accuse();
      case "hint":
        this.play!.hint = !this.play!.hint;
        if (this.play!.hint) track("cc_hint", { level: this.play!.level.n });
        return this.renderLevel();
      case "lens":
        this.play!.lens = !this.play!.lens;
        return this.renderLevel();
      case "read":
        readAloud(this.play!.level.question);
        return;
      case "show":
        return this.showMe();
    }
  }

  private pick(id: string) {
    const s = this.play!;
    if (s.done || s.wrong.includes(id)) return;
    s.picked = s.picked === id ? null : id;
    sfx.pop();
    this.renderLevel();
  }

  private accuse() {
    const s = this.play!;
    if (s.done || !s.picked) return;
    const L = s.level;
    if (isCorrect(L, s.picked)) return this.solve(false);
    s.wrong.push(s.picked);
    s.misses++;
    this.prog.miss(L.id);
    s.feedback = { kind: "wrong", text: L.wrong[s.picked] ?? "Look again." };
    s.picked = null;
    sfx.tryAgain();
    track("cc_miss", { level: L.n });
    this.renderLevel();
    (this.root.querySelector(".cc-fb") as HTMLElement | null)?.scrollIntoView?.({ block: "nearest", behavior: REDUCED() ? "auto" : "smooth" });
  }

  private showMe() {
    const s = this.play!;
    if (s.done) return;
    s.shown = true;
    this.prog.show(s.level.id);
    track("cc_show", { level: s.level.n });
    this.solve(true);
  }

  private solve(shown: boolean) {
    const s = this.play!;
    s.picked = null;
    s.lens = false;
    s.done = this.prog.solve(s.level.id, { misses: s.misses, shown });
    this.solvedAt = Date.now();
    if (!shown) sfx.success();
    track("cc_solve", { level: s.level.n, stars: s.done.stars, first: s.done.first });
    this.renderLevel();
    const res = this.root.querySelector<HTMLElement>("#cc-res-h");
    res?.focus({ preventScroll: true });
    // On phones the result sits under the picture: bring the picture (with its spotlights) into view first.
    this.root.querySelector(".cc-stage")?.scrollIntoView?.({ block: "start", behavior: REDUCED() ? "auto" : "smooth" });
  }

  // ───────── magnifier ─────────

  private lensPointer(e: PointerEvent) {
    const s = this.play;
    if (!s?.lens || s.done) return;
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
    // Number keys pick a suspect (when not typing anywhere).
    if (!s.done && /^[1-9]$/.test(e.key) && !/INPUT|TEXTAREA/.test(t.tagName)) {
      const p = s.level.suspects[Number(e.key) - 1];
      if (p && !s.wrong.includes(p.id)) {
        e.preventDefault();
        this.pick(p.id);
        (this.root.querySelector(`[data-k="c-${p.id}"]`) as HTMLElement | null)?.focus({ preventScroll: true });
      }
    }
  }
}
