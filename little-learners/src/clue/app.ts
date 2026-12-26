/**
 * Clue Club screen: an accessible HTML layer over the Little Learners canvas. Content lives in
 * cases.ts, saved progress in progress.ts and pictures in art.ts; this file is the game loop.
 */
import "./clue.css";
import {
  CASES, PIPE_MAP, ROBOT, applyMove, candidateCaption, clueCaption, flowFrom, guidedKeeps, isCorrect, mismatches,
  moveText, pipeCrossings, pipeGraph, runProgram, tileName, type CaseDef, type Pt, type RobotState,
} from "./cases";
import { ClueProgress } from "./progress";
import { candZoomSvg, clueZoomSvg, esc, pipeExampleSvg, revealSvg, robotBoardSvg, sceneSvg, stampSvg, type SceneState } from "./art";
import { readAloud, sfx } from "../audio";
import { track } from "../track";

type Inspect = { kind: "clue" | "cand"; id: string } | null;

interface Session {
  idx: number;
  inspect: Inspect;
  view: Record<string, string>;
  pinned: string[];
  seen: string[];
  wrong: string[];
  feedback: { cand: string; text: string } | null;
  hint: boolean;
  guided: number | null;
  solved: { coins: number; replay: boolean } | null;
  /** Wrong answers this visit (used for replays; first plays use the saved count). */
  misses: number;
  intro: boolean;
  traceNote: string;
  robotNote: string;
  scene: SceneState;
}

const REDUCED = () => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

const newScene = (): SceneState => ({ lifted: false, unfolded: false, lamp: false, trace: [], practice: null, chosen: null, crossed: [] });

function newSession(idx: number): Session {
  const c = CASES[idx];
  return {
    idx, inspect: null, view: {}, pinned: c.kind === "pipes" ? ["rules"] : [], seen: [], wrong: [], feedback: null, hint: false,
    guided: null, solved: null, misses: 0, intro: c.kind === "pipes", traceNote: "", robotNote: "", scene: newScene(),
  };
}

const DIR_NAME: Record<string, string> = { "0,-1": "up", "1,0": "right", "0,1": "down", "-1,0": "left" };
const ARROW: Record<string, string> = { up: "↑", down: "↓", left: "←", right: "→" };

export interface ClueClubOptions {
  /** Called after the screen closes (Little Learners shows its games again). */
  onClose: () => void;
  /**
   * push: Little Learners opened it, so it adds a history entry and Back returns to the games.
   * navigated: the address changed to a Clue Club link inside an open page (the entry already exists).
   * direct: the page loaded on a Clue Club link (a shared link or a refresh).
   */
  mode: "push" | "navigated" | "direct";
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

class ClueClub {
  root: HTMLDivElement;
  prog = new ClueProgress();
  s: Session;
  book = false;
  /** When the last case was solved: a double tap on Check must not also press Next, which appears in its place. */
  private solvedAt = 0;
  private timers: number[] = [];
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
    window.addEventListener("popstate", this.onPop);
    window.addEventListener("keydown", this.onKey);
    const r = this.parse(location.hash);
    this.s = newSession(r.idx ?? this.prog.current);
    this.book = r.book;
    if (opts.mode === "push") history.pushState({ cc: 1 }, "", this.hashFor());
    else history.replaceState(opts.mode === "navigated" ? { cc: 1 } : history.state, "", this.hashFor());
    this.render(true);
  }

  // ───────── routing ─────────

  private parse(hash: string): { idx: number | null; book: boolean } {
    if (hash === "#clue-club/casebook") return { idx: null, book: true };
    const m = /^#clue-club\/case-(\d+)$/.exec(hash);
    if (m) {
      const n = Number(m[1]);
      if (n >= 1 && n <= CASES.length) return { idx: n - 1, book: false };
    }
    return { idx: null, book: false };
  }

  private hashFor() {
    return this.book ? "#clue-club/casebook" : `#clue-club/case-${this.s.idx + 1}`;
  }

  private route() {
    if (!isClueRoute()) return this.close(false);
    const r = this.parse(location.hash);
    this.book = r.book;
    if (r.idx !== null && r.idx !== this.s.idx) this.s = newSession(r.idx);
    this.render(true);
  }

  private go(idx: number) {
    this.clearTimers();
    this.book = false;
    this.s = newSession(idx);
    this.prog.setCurrent(idx);
    history.replaceState(history.state, "", this.hashFor());
    this.render(true);
    window.scrollTo?.(0, 0);
    this.root.scrollTop = 0;
  }

  private openBook() {
    this.clearTimers();
    this.book = true;
    history.replaceState(history.state, "", this.hashFor());
    this.render(true);
    this.root.scrollTop = 0;
  }

  exit() {
    if (history.state?.cc) history.back(); // popstate closes the screen
    else {
      history.replaceState(null, "", location.pathname + location.search);
      this.close(true);
    }
  }

  close(_byButton: boolean) {
    this.clearTimers();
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

  private clearTimers() {
    this.timers.forEach((t) => window.clearTimeout(t));
    this.timers = [];
  }

  // ───────── helpers ─────────

  get c(): CaseDef {
    return CASES[this.s.idx];
  }

  private misses() {
    const rec = this.prog.rec(this.c.id);
    return rec.award !== undefined ? this.s.misses : rec.misses;
  }

  private viewOf(cand: string) {
    return this.s.view[cand] ?? this.c.views[0].id;
  }

  private label(id: string) {
    return this.c.candidates.find((x) => x.id === id)?.label ?? this.c.clues.find((x) => x.id === id)?.label ?? id;
  }

  private pin(clueId: string) {
    if (this.c.clues.some((x) => x.id === clueId) && !this.s.pinned.includes(clueId)) this.s.pinned.push(clueId);
  }

  // ───────── input ─────────

  private click(e: Event) {
    const el = (e.target as HTMLElement).closest<HTMLElement>("[data-act]");
    if (!el || el.hasAttribute("disabled") || el.getAttribute("aria-disabled") === "true") return;
    const act = el.dataset.act!, arg = el.dataset.arg ?? "";
    this.act(act, arg);
  }

  private key(e: KeyboardEvent) {
    if (e.key === "Escape" && this.s.inspect && !this.book) {
      this.s.inspect = null;
      this.render(false, "fk-scene");
      e.preventDefault();
      return;
    }
    // Arrow keys move the water drop while the pipe tracer is open.
    if (!this.book && this.c.kind === "pipes" && this.s.inspect?.id === "trace" && e.key.startsWith("Arrow")) {
      const dir = e.key.slice(5).toLowerCase();
      if (["up", "down", "left", "right"].includes(dir)) {
        e.preventDefault();
        this.act("trace", dir);
      }
    }
  }

  private act(act: string, arg: string) {
    const s = this.s, c = this.c;
    let focus = `fk-${act}-${arg}`;
    switch (act) {
      case "exit": return this.exit();
      case "book": return this.openBook();
      case "replay": return this.go(Number(arg));
      case "next": {
        if (Date.now() - this.solvedAt < 800) return;
        sfx.pop();
        if (s.idx === CASES.length - 1) return this.openBook();
        return this.go(s.idx + 1);
      }
      case "read": {
        const text = arg === "caption" ? this.captionNow() : `${c.question}${c.cue && !s.seen.length && !s.pinned.length ? ` ${c.cue}` : ""}`;
        readAloud(text);
        return;
      }
      case "hint":
        s.hint = !s.hint;
        sfx.pop();
        break;
      case "intro":
        s.intro = false;
        focus = "fk-scene";
        break;
      case "inspect": {
        const [kind, id] = arg.split(":") as ["clue" | "cand", string];
        if (kind === "clue" && id === "lamp") {
          s.scene.lamp = !s.scene.lamp;
          sfx.pop();
        }
        if (kind === "clue" && id === "print") s.scene.lifted = true;
        if (kind === "clue" && id === "ticket" && c.kind === "bags") s.scene.unfolded = true;
        if (kind === "clue" && id === "trace" && !s.scene.trace.length) {
          s.scene.trace = [PIPE_MAP.tanks.find((t) => t.id === "star")!.at];
          s.traceNote = "The drop is in the star tank. Use the arrows to follow the pipe.";
        }
        if (kind === "clue" && id === "program" && !s.scene.practice) {
          s.scene.practice = { ...ROBOT.start };
          s.robotNote = this.robotSay(s.scene.practice);
        }
        if (kind === "clue") this.pin(id);
        else if (!s.seen.includes(id)) s.seen.push(id);
        s.inspect = { kind, id };
        sfx.pop();
        focus = "fk-inspector";
        break;
      }
      case "close":
        s.inspect = null;
        focus = "fk-scene";
        break;
      case "view":
        if (s.inspect?.kind === "cand") s.view[s.inspect.id] = arg;
        sfx.pop();
        break;
      case "lamp":
        s.scene.lamp = !s.scene.lamp;
        sfx.pop();
        break;
      case "flip": {
        const other = arg;
        this.pin(other);
        s.inspect = { kind: "clue", id: other };
        sfx.pop();
        focus = "fk-flip";
        break;
      }
      case "choose":
        if (s.solved) break;
        s.scene.chosen = s.scene.chosen === arg ? null : arg;
        sfx.pop();
        break;
      case "check":
        return this.check();
      case "guide":
        this.prog.startGuided(c.id);
        s.guided = 0;
        s.feedback = null;
        s.inspect = null;
        this.applyGuided();
        focus = "fk-guided";
        break;
      case "gnext":
        if (s.guided !== null && s.guided < c.guided.length) s.guided++;
        this.applyGuided();
        focus = "fk-guided";
        break;
      case "trace":
        this.trace(arg);
        focus = `fk-trace-${arg}`;
        break;
      case "trace-reset":
        s.scene.trace = [PIPE_MAP.tanks.find((t) => t.id === "star")!.at];
        s.traceNote = "Back at the star tank.";
        break;
      case "robot": {
        const p = s.scene.practice ?? { ...ROBOT.start };
        s.scene.practice = arg === "reset" ? { ...ROBOT.start } : applyMove(p, arg === "forward" ? { kind: "forward", n: 1 } : { kind: "turn", to: arg as "left" | "right" });
        s.robotNote = this.robotSay(s.scene.practice);
        sfx.pop();
        break;
      }
    }
    this.render(false, focus);
  }

  private robotSay(p: RobotState) {
    return `Practice marker: ${tileName(p)}, facing ${p.dir}.`;
  }

  /** Move the water drop one joint along a pipe (same graph as the answer check). */
  private trace(dir: string) {
    const s = this.s;
    const path = s.scene.trace;
    const cur = path[path.length - 1];
    const adj = pipeGraph(PIPE_MAP).get(`${cur[0]},${cur[1]}`) ?? [];
    const edge = adj.find((e) => {
      const [x, y] = e.to.split(",").map(Number);
      return DIR_NAME[`${Math.sign(x - cur[0])},${Math.sign(y - cur[1])}`] === dir;
    });
    if (!edge) {
      s.traceNote = `There is no pipe going ${dir} from here.`;
      sfx.tryAgain();
      return;
    }
    const to = edge.to.split(",").map(Number) as Pt;
    if (edge.pipe.valve && !edge.pipe.valve.open) {
      s.traceNote = `The ${edge.pipe.valve.name} is closed. Water cannot go this way.`;
      sfx.tryAgain();
      return;
    }
    const prev = path[path.length - 2];
    if (prev && prev[0] === to[0] && prev[1] === to[1]) path.pop();
    else path.push(to);
    const over = PIPE_MAP.bridges.some((b) => b.over === edge.pipe.id && pipeCrossings(PIPE_MAP).some((x) => x.at[0] === b.at[0] && x.at[1] === b.at[1]));
    const pot = PIPE_MAP.pots.find((p) => p.at[0] === to[0] && p.at[1] === to[1]);
    const exits = (pipeGraph(PIPE_MAP).get(edge.to) ?? []).length;
    s.traceNote = pot
      ? `The water reached the ${pot.name}.`
      : over && edge.pipe.id === "star-across"
        ? "You went over the bridge. The water stays in its own pipe."
        : exits > 2
          ? "A fork: one way has a valve on the left branch, one on the right branch."
          : `The drop moved ${dir}.`;
    sfx.pop();
  }

  private applyGuided() {
    const s = this.s, c = this.c;
    if (s.guided === null) return;
    s.scene.crossed = c.candidates.map((x) => x.id).filter((id) => !guidedKeeps(c, s.guided!).includes(id));
    if (c.kind === "robot") s.scene.practice = runProgram()[Math.min(s.guided, ROBOT.program.length)];
    if (c.kind === "pipes") {
      const route = flowFrom(PIPE_MAP, "star").route(PIPE_MAP.pots.find((p) => p.id === c.answer)!.at);
      s.scene.trace = route.slice(0, [1, 2, 3, 3, route.length][s.guided] ?? route.length);
    }
  }

  private check() {
    const s = this.s, c = this.c;
    const pick = s.scene.chosen;
    if (!pick || s.solved) return;
    if (isCorrect(c, pick)) {
      const coins = this.prog.solve(c.id);
      const replay = coins === 0;
      if (!replay) this.prog.setCurrent(Math.min(s.idx + 1, CASES.length - 1));
      s.solved = { coins, replay };
      this.solvedAt = Date.now();
      s.feedback = null;
      s.inspect = null;
      sfx.success();
      track("ll_clue_solve", { case: c.id, coins, guided: s.guided !== null });
      this.render(false, "fk-reveal");
      if (c.kind === "robot") this.animateRobot();
      return;
    }
    this.prog.miss(c.id);
    s.misses++;
    if (!s.wrong.includes(pick)) s.wrong.push(pick);
    const cand = c.candidates.find((x) => x.id === pick)!;
    s.feedback = { cand: pick, text: cand.feedback };
    s.scene.chosen = null;
    sfx.tryAgain();
    this.render(false, "fk-feedback");
  }

  private animateRobot() {
    const states = runProgram();
    const frame = this.root.querySelector<HTMLElement>(".cc-reveal-art");
    if (!frame) return;
    if (REDUCED()) return; // the finished path is already drawn
    states.forEach((st, i) => {
      this.timers.push(window.setTimeout(() => {
        const f = this.root.querySelector<HTMLElement>(".cc-reveal-art");
        if (f) f.innerHTML = robotBoardSvg(this.c, this.s.scene, { robot: st, trail: states.slice(0, i + 1), label: `Step ${i}: Pip on ${tileName(st)}, facing ${st.dir}.` });
      }, 650 * i));
    });
  }

  private captionNow() {
    const s = this.s, c = this.c;
    if (!s.inspect) return c.question;
    if (s.inspect.kind === "clue") {
      if (s.inspect.id === "trace") return s.traceNote;
      if (s.inspect.id === "program") return `${clueCaption(c, "program")} ${s.robotNote}`;
      if (s.inspect.id === "lamp") return s.scene.lamp ? "The lamp is on. Inspect a puppet to see its shadow next to the frozen one." : "The lamp is off.";
      return clueCaption(c, s.inspect.id);
    }
    return candidateCaption(c, s.inspect.id, this.viewOf(s.inspect.id));
  }

  // ───────── rendering ─────────

  render(first = false, focusKey?: string) {
    const prevFocus = focusKey ?? (document.activeElement as HTMLElement | null)?.dataset?.fk;
    this.root.innerHTML = this.book ? this.casebook() : this.caseScreen();
    const target = (prevFocus && this.root.querySelector<HTMLElement>(`[data-fk="${prevFocus}"]`)) || (first ? this.root.querySelector<HTMLElement>("h1") : null);
    if (target) {
      target.focus({ preventScroll: first });
      if (!first && (focusKey === "fk-inspector" || focusKey === "fk-reveal" || focusKey === "fk-feedback" || focusKey === "fk-guided")) {
        // Phones: bring the whole card to the top (the question is repeated inside it). Wide screens: the panel is beside the scene.
        const narrow = window.matchMedia?.("(max-width: 899px)").matches ?? true;
        (narrow ? target.closest<HTMLElement>(".cc-card") ?? target : target).scrollIntoView?.({ block: narrow ? "start" : "nearest", behavior: REDUCED() ? "auto" : "smooth" });
      }
    }
  }

  private topBar() {
    const p = this.prog;
    const dots = CASES.map((c, i) => {
      const done = p.solved(c.id);
      const here = !this.book && i === this.s.idx;
      return `<li class="cc-dot${done ? " is-done" : ""}${here ? " is-here" : ""}" title="Case ${i + 1}${done ? ": solved" : ""}">${done ? "✓" : i + 1}</li>`;
    }).join("");
    return `<header class="cc-top">
      <button class="cc-btn cc-back" data-act="exit" data-fk="fk-exit" aria-label="Back to Little Learners games">← <span>Little Learners</span></button>
      <div class="cc-progress"><span class="cc-progress-label">${this.book ? "Casebook" : `Case ${this.s.idx + 1} of ${CASES.length}`}</span><ol class="cc-dots" aria-label="${p.solvedCount} of ${CASES.length} cases solved">${dots}</ol></div>
      <button class="cc-btn cc-bookbtn" data-act="book" data-fk="fk-book" aria-label="Open the casebook">📒 <span>Casebook</span></button>
      <div class="cc-pouch" role="status" aria-label="Coin pouch: ${p.coins} coins"><span aria-hidden="true">🪙</span> ${p.coins}</div>
    </header>`;
  }

  private caseScreen() {
    const s = this.s, c = this.c;
    const rec = this.prog.rec(c.id);
    const { svg, spots } = sceneSvg(c, s.scene);
    const hot = spots.map((h) => {
      const name = h.kind === "clue" ? this.clueAction(h.id) : `Inspect ${this.label(h.id)}`;
      const chosen = s.scene.chosen === h.id, crossed = s.scene.crossed.includes(h.id);
      return `<button class="cc-hot${h.kind === "clue" ? " is-clue" : ""}${chosen ? " is-chosen" : ""}${crossed ? " is-crossed" : ""}${s.inspect?.id === h.id ? " is-open" : ""}" style="left:${(h.x / 400) * 100}%;top:${(h.y / 300) * 100}%;width:${(h.w / 400) * 100}%;height:${(h.h / 300) * 100}%" data-act="inspect" data-arg="${h.kind}:${h.id}" data-fk="fk-hot-${h.id}" aria-label="${esc(name)}${chosen ? " (your choice)" : ""}${crossed ? " (crossed out)" : ""}">${chosen ? '<span class="cc-tag">Chosen ✓</span>' : ""}${crossed ? '<span class="cc-tag cc-tag-x">✗</span>' : ""}</button>`;
    }).join("");
    const firstCue = c.cue && !s.pinned.length && !s.seen.length ? `<p class="cc-cue" role="note">👆 ${esc(c.cue)}</p>` : "";
    const misses = this.misses();
    const canGuide = misses >= 2 && !s.solved && s.guided === null;
    const chosen = s.scene.chosen;
    return `${this.topBar()}
    <main class="cc-main">
      <section class="cc-q" aria-labelledby="cc-q">
        <p class="cc-kicker">${esc(c.title)} · ${esc(c.difficulty)}${rec.award !== undefined && !s.solved ? " · replay for fun" : ""}</p>
        <div class="cc-qrow"><h1 id="cc-q" tabindex="-1" data-fk="fk-q">${esc(c.question)}</h1>
          <button class="cc-btn cc-icon" data-act="read" data-fk="fk-read" aria-label="Read the question aloud">🔊</button>
          <button class="cc-btn cc-hintbtn" data-act="hint" data-fk="fk-hint" aria-expanded="${s.hint}">💡 Hint</button></div>
        ${s.hint ? `<p class="cc-hint" role="status">💡 ${esc(c.hint)}</p>` : ""}${firstCue}
      </section>
      <div class="cc-body">
        <div class="cc-stage">
          <div class="cc-scene" data-fk="fk-scene" tabindex="-1" aria-label="The scene: ${esc(c.title)}">${svg}<div class="cc-hots">${hot}</div></div>
          ${this.description()}
          ${this.tray()}
        </div>
        <aside class="cc-panel" aria-label="Detective panel">${this.panel()}</aside>
      </div>
      ${this.notebook()}
    </main>
    <footer class="cc-foot">
      ${s.solved
        ? `<p class="cc-foot-msg">Case solved!</p><button class="cc-btn cc-primary" data-act="next" data-fk="fk-next-foot">${s.idx === CASES.length - 1 ? "Open the casebook 📒" : "Next case →"}</button>`
        : `<p class="cc-foot-msg" aria-live="polite">${chosen ? `Your choice: <strong>${esc(this.label(chosen))}</strong>` : `Choose a ${c.noun}, then check.`}</p>
           ${canGuide ? `<button class="cc-btn cc-guide" data-act="guide" data-fk="fk-guide-foot">🧭 Show me the clues</button>` : ""}
           <button class="cc-btn cc-primary" data-act="check" data-fk="fk-check" ${chosen ? "" : 'aria-disabled="true"'}>Check my answer</button>`}
    </footer>`;
  }

  private clueAction(id: string) {
    const c = this.c;
    if (id === "lamp") return this.s.scene.lamp ? "Switch the stage lamp off" : "Switch the stage lamp on";
    if (id === "print") return this.s.scene.lifted ? "Inspect the paint print" : "Lift the corner of the paint mat";
    if (id === "ticket" && c.kind === "bags") return this.s.scene.unfolded ? "Inspect the claim ticket" : "Unfold the claim ticket";
    if (id === "trace") return "Trace the pipe from the star tank";
    if (id === "program") return "Read the program cards and move a practice marker";
    if (id === "photo" && c.kind === "museum") return "Look at the records: loading photo and receiving ticket";
    return `Inspect the ${c.clues.find((x) => x.id === id)?.label.toLowerCase() ?? id}`;
  }

  /** A structured text description of the scene for screen-reader players (and anyone who wants it). */
  private description() {
    const c = this.c, s = this.s;
    const items: string[] = [];
    switch (c.kind) {
      case "kite": items.push("A park with three kites tugging on their strings: red with stripes, blue with dots, yellow with zigzags.", "A torn photo lies on the grass near the bottom."); break;
      case "shoe": items.push("An art room. Three sneakers stand on the left: green, orange and purple.", s.scene.lifted ? "The corner of the paint mat is lifted, showing a blue paint print." : "A grey paint mat lies on the floor with one corner you can lift."); break;
      case "play": items.push("A school stage. Leo dressed as a King, Maya as a Bear and Sam as an Owl are holding scripts and rehearsing.", "Jo, dressed as a Fox, has put the script down on the floor.", "Everyone has a calm, ordinary face. A rehearsal script sits on a music stand."); break;
      case "bags": items.push("Four blue lunch bags in a row with number tags 1 to 4, seen from the side.", s.scene.unfolded ? "Mina's claim ticket is unfolded on the counter." : "Mina's folded claim ticket is on the counter."); break;
      case "books": items.push("A shelf of books with symbols and numbers: leaf 12, leaf 13, leaf 14, wave 13, wave 14, an empty gap, wave 16, wave 17.", "A shelf guide sign, and a book cart with four books: leaf 15, wave 15, wave 17 and leaf 16."); break;
      case "puppet": items.push("A puppet stage with a frozen shadow on the curtain.", `A small stage lamp, now ${s.scene.lamp ? "on" : "off"}.`, "Four bird puppets on sticks, numbered 1 to 4, each in a fixed pose."); break;
      case "pipes": {
        items.push(...PIPE_MAP.tanks.map((t) => `The ${t.name} is at the top, column ${t.at[0] + 1}.`));
        items.push("The star pipe goes down, then right. It crosses the circle-tank pipe on a bridge, where the two pipes do not join.");
        items.push("At the fork, the left branch has a closed valve and leads down to the daisy. The right branch has an open valve and leads down to the fern.");
        items.push("The circle-tank pipe goes straight down to the tulip. The triangle-tank pipe goes straight down to the cactus.");
        if (s.scene.trace.length > 1) items.push(`Your traced path has ${s.scene.trace.length - 1} steps.`);
        break;
      }
      case "museum": items.push("A museum loading dock with four carts, A to D. Each carries a crate with a seal and has a label with its arrival time.", "A clipboard holds two records: a loading photo and a receiving ticket."); break;
      case "robot": {
        const p = s.scene.practice;
        items.push("A 4 by 4 grid. Columns A to D go left to right; rows 1 to 4 go top to bottom.", `Pip the robot starts on B3, facing up.`, `Flags mark tiles ${c.candidates.map((x) => x.attrs.tile).join(", ")}.`, `Program cards: ${ROBOT.program.map(moveText).join(", ")}.`);
        if (p) items.push(`Your practice marker is on ${tileName(p)}, facing ${p.dir}.`);
        break;
      }
      case "lantern": items.push("A festival field with the Moon Stage. A stage sketch on an easel, a packing photo on a board and a dispatch board.", "Four lantern crates numbered 1 to 4, each with a window cutout and a gate tag."); break;
    }
    return `<details class="cc-desc"><summary>Describe the scene</summary><ul>${items.map((t) => `<li>${esc(t)}</li>`).join("")}</ul></details>`;
  }

  private tray() {
    const s = this.s, c = this.c;
    const clueBtns = c.clues.map((cl) => `<li><button class="cc-chip${s.pinned.includes(cl.id) ? " is-pinned" : ""}" data-act="inspect" data-arg="clue:${cl.id}" data-fk="fk-tray-${cl.id}">🔎 ${esc(cl.label)}${s.pinned.includes(cl.id) ? " · 📌" : ""}</button></li>`).join("");
    const lamp = c.kind === "puppet" ? `<li><button class="cc-chip" data-act="lamp" data-fk="fk-lamp" aria-pressed="${s.scene.lamp}">💡 Lamp ${s.scene.lamp ? "on" : "off"}</button></li>` : "";
    const cands = c.candidates.map((cand) => {
      const chosen = s.scene.chosen === cand.id, wrong = s.wrong.includes(cand.id), crossed = s.scene.crossed.includes(cand.id), seen = s.seen.includes(cand.id);
      const state = [chosen ? "Chosen ✓" : "", wrong ? "Not this one ✗" : "", crossed && !wrong ? "Crossed out ✗" : "", seen && !chosen && !wrong && !crossed ? "Looked 👁" : ""].filter(Boolean).join(" · ");
      return `<li><button class="cc-cand${chosen ? " is-chosen" : ""}${wrong || crossed ? " is-out" : ""}" data-act="inspect" data-arg="cand:${cand.id}" data-fk="fk-tray-${cand.id}"><span class="cc-cand-name">${esc(cand.label)}</span>${state ? `<span class="cc-cand-state">${state}</span>` : ""}</button></li>`;
    }).join("");
    return `<div class="cc-tray"><h2 class="cc-h2">Clues</h2><ul class="cc-chips">${clueBtns}${lamp}</ul><h2 class="cc-h2">Which ${c.noun}?</h2><ul class="cc-cands">${cands}</ul></div>`;
  }

  private notebook() {
    const s = this.s, c = this.c;
    if (!s.pinned.length) return `<section class="cc-notebook" aria-label="Notebook"><h2 class="cc-h2">📓 Notebook</h2><p class="cc-muted">Clues you inspect are pinned here.</p></section>`;
    return `<section class="cc-notebook" aria-label="Notebook"><h2 class="cc-h2">📓 Notebook</h2><ul class="cc-notes">${s.pinned.map((id) => `<li><button class="cc-note" data-act="inspect" data-arg="clue:${id}" data-fk="fk-note-${id}"><span class="cc-note-art">${clueZoomSvg(c, id, s.scene)}</span><span>📌 ${esc(this.label(id))}</span></button></li>`).join("")}</ul></section>`;
  }

  private panel() {
    const s = this.s, c = this.c;
    if (s.solved) return this.reveal();
    if (s.intro) {
      return `<div class="cc-card"><h2 class="cc-h2" tabindex="-1" data-fk="fk-intro-h">How pipes work</h2><div class="cc-zoom">${pipeExampleSvg()}</div><p>${esc(clueCaption(c, "rules").replace(/^Pipe rules: /, ""))}</p><button class="cc-btn cc-primary" data-act="intro" data-fk="fk-intro">Got it</button></div>`;
    }
    let out = "";
    if (s.feedback) out += this.feedbackCard();
    if (s.guided !== null) out += this.guidedCard();
    if (s.inspect) out += this.inspector();
    if (!out) out = `<div class="cc-card cc-help"><p><strong>Look closely.</strong> Tap anything in the picture, or a button below it, to inspect it. Inspecting is free.</p><p>When you know, choose one and press <strong>Check my answer</strong>.</p></div>`;
    return out;
  }

  private feedbackCard() {
    const s = this.s, c = this.c;
    const f = s.feedback!;
    const miss = mismatches(c, f.cand);
    const clue = c.clues.find((cl) => cl.shows.some((k) => miss.includes(k)));
    const view = c.views.find((v) => v.shows.some((k) => miss.includes(k)))?.id ?? this.viewOf(f.cand);
    const compare = clue && c.kind !== "pipes" && c.kind !== "robot"
      ? `<div class="cc-compare"><figure><div class="cc-zoom">${clueZoomSvg(c, clue.id, s.scene)}</div><figcaption>${esc(clue.label)}</figcaption></figure><figure><div class="cc-zoom">${candZoomSvg(c, f.cand, view, s.scene)}</div><figcaption>${esc(this.label(f.cand))}</figcaption></figure></div>`
      : "";
    const canGuide = this.misses() >= 2 && s.guided === null;
    return `<div class="cc-card cc-feedback" role="alert"><h2 class="cc-h2" tabindex="-1" data-fk="fk-feedback">Not quite: ${esc(this.label(f.cand))}</h2><p>${esc(f.text)}</p>${compare}<p class="cc-muted">Your clues and notebook are still here. Try again!</p>${canGuide ? `<button class="cc-btn cc-guide" data-act="guide" data-fk="fk-guide">🧭 Show me the clues</button>` : ""}</div>`;
  }

  private guidedCard() {
    const s = this.s, c = this.c;
    const k = s.guided!;
    if (k >= c.guided.length) {
      const left = guidedKeeps(c, c.guided.length);
      return `<div class="cc-card cc-guided"><h2 class="cc-h2" tabindex="-1" data-fk="fk-guided">Only one is left</h2><p>${esc(left.map((id) => this.label(id)).join(", "))} matches every clue. Choose it, then press Check my answer.</p>${left.map((id) => `<button class="cc-btn" data-act="choose" data-arg="${id}" data-fk="fk-choose-${id}" aria-pressed="${s.scene.chosen === id}">${s.scene.chosen === id ? "Chosen ✓" : `Choose ${esc(this.label(id))}`}</button>`).join("")}</div>`;
    }
    const st = c.guided[k];
    const art = c.kind === "robot" ? robotBoardSvg(c, s.scene, { robot: runProgram()[k + 1], trail: runProgram().slice(0, k + 2) }) : st.clue ? clueZoomSvg(c, st.clue, s.scene) : "";
    return `<div class="cc-card cc-guided"><h2 class="cc-h2" tabindex="-1" data-fk="fk-guided">Show me the clues · ${k + 1} of ${c.guided.length}</h2>${art ? `<div class="cc-zoom">${art}</div>` : ""}<p>${esc(st.text)}</p><button class="cc-btn cc-primary" data-act="gnext" data-fk="fk-gnext">Next clue →</button></div>`;
  }

  private inspector() {
    const s = this.s, c = this.c;
    const ins = s.inspect!;
    let art = "", caption = "", controls = "";
    if (ins.kind === "clue") {
      caption = this.captionNow();
      if (ins.id === "trace") {
        const cur = s.scene.trace[s.scene.trace.length - 1];
        const adj = pipeGraph(PIPE_MAP).get(`${cur[0]},${cur[1]}`) ?? [];
        const dirs = adj.map((e) => {
          const [x, y] = e.to.split(",").map(Number);
          return DIR_NAME[`${Math.sign(x - cur[0])},${Math.sign(y - cur[1])}`];
        });
        art = "";
        controls = `<div class="cc-pad" role="group" aria-label="Move the water drop">${["up", "left", "right", "down"].map((d) => `<button class="cc-btn cc-arrow cc-arrow-${d}" data-act="trace" data-arg="${d}" data-fk="fk-trace-${d}" aria-label="Move ${d}${dirs.includes(d) ? "" : " (no pipe)"}" ${dirs.includes(d) ? "" : 'aria-disabled="true"'}>${ARROW[d]}</button>`).join("")}</div><button class="cc-btn" data-act="trace-reset" data-fk="fk-trace-reset">Start again</button><p class="cc-muted">Tip: arrow keys work too. The drop moves on the picture above.</p>`;
      } else if (ins.id === "program") {
        art = `<ol class="cc-program">${ROBOT.program.map((m, i) => `<li><span class="cc-card-n">${i + 1}</span> ${esc(moveText(m))}${m.kind === "turn" ? " (in place)" : ""}</li>`).join("")}</ol>`;
        controls = `<div class="cc-row" role="group" aria-label="Move the practice marker"><button class="cc-btn" data-act="robot" data-arg="forward" data-fk="fk-robot-forward">↑ Forward 1</button><button class="cc-btn" data-act="robot" data-arg="left" data-fk="fk-robot-left">↺ Turn left</button><button class="cc-btn" data-act="robot" data-arg="right" data-fk="fk-robot-right">↻ Turn right</button><button class="cc-btn" data-act="robot" data-arg="reset" data-fk="fk-robot-reset">Reset</button></div><p class="cc-muted" aria-live="polite">${esc(s.robotNote)}</p>`;
      } else {
        art = clueZoomSvg(c, ins.id, s.scene);
        if (c.kind === "museum") {
          const other = ins.id === "photo" ? "ticket" : "photo";
          controls = `<button class="cc-btn" data-act="flip" data-arg="${other}" data-fk="fk-flip">🔄 Flip to the ${other === "ticket" ? "receiving ticket" : "loading photo"}</button>`;
        }
        if (ins.id === "lamp") controls = `<button class="cc-btn" data-act="lamp" data-fk="fk-lamp2" aria-pressed="${s.scene.lamp}">💡 Turn the lamp ${s.scene.lamp ? "off" : "on"}</button>`;
      }
    } else {
      const view = this.viewOf(ins.id);
      art = candZoomSvg(c, ins.id, view, s.scene);
      caption = this.captionNow();
      if (c.kind === "puppet") caption += s.scene.lamp ? " The lamp is on: its shadow is next to the frozen shadow." : " Turn the lamp on to see its shadow.";
      const views = c.views.length > 1 ? `<div class="cc-row" role="group" aria-label="Look from">${c.views.map((v) => `<button class="cc-btn cc-viewbtn" data-act="view" data-arg="${v.id}" data-fk="fk-view-${v.id}" aria-pressed="${view === v.id}">${esc(v.label)}</button>`).join("")}</div>` : "";
      const lamp = c.kind === "puppet" ? `<button class="cc-btn" data-act="lamp" data-fk="fk-lamp3" aria-pressed="${s.scene.lamp}">💡 Lamp ${s.scene.lamp ? "on" : "off"}</button>` : "";
      const chosen = s.scene.chosen === ins.id;
      const compare = s.pinned.filter((id) => c.clues.find((x) => x.id === id)?.shows.length).map((id) => `<button class="cc-mini" data-act="inspect" data-arg="clue:${id}" data-fk="fk-mini-${id}" aria-label="Compare with ${esc(this.label(id))}"><span class="cc-note-art">${clueZoomSvg(c, id, s.scene)}</span><span>${esc(this.label(id))}</span></button>`).join("");
      controls = `${views}${lamp}${compare ? `<div class="cc-comparebar"><p class="cc-muted">Compare with your notebook:</p><div class="cc-row">${compare}</div></div>` : ""}
        ${s.solved ? "" : `<button class="cc-btn cc-choose${chosen ? " is-on" : ""}" data-act="choose" data-arg="${ins.id}" data-fk="fk-choose-${ins.id}" aria-pressed="${chosen}">${chosen ? `✓ ${esc(this.label(ins.id))} is your choice` : `Choose ${esc(this.label(ins.id))}`}</button>`}`;
    }
    return `<div class="cc-card cc-inspector" role="region" aria-labelledby="cc-ins-h">
      <div class="cc-ins-top"><h2 class="cc-h2" id="cc-ins-h" tabindex="-1" data-fk="fk-inspector">🔎 ${esc(this.label(ins.id))}</h2><button class="cc-btn cc-icon" data-act="read" data-arg="caption" data-fk="fk-read-cap" aria-label="Read this clue aloud">🔊</button><button class="cc-btn cc-icon" data-act="close" data-fk="fk-close" aria-label="Close the close-up">✕</button></div>
      <p class="cc-ins-q"><span aria-hidden="true">❓</span> ${esc(c.question)}</p>
      ${art ? `<div class="cc-zoom cc-steady">${art}</div>` : ""}
      <p class="cc-caption" aria-live="polite">${esc(caption)}</p>${controls}</div>`;
  }

  private reveal() {
    const s = this.s, c = this.c;
    const sol = s.solved!;
    const pick = s.scene.chosen ?? c.answer;
    const coins = sol.replay ? `<p class="cc-coins-note">Replay for fun: this case's coins are already in your pouch.</p>` : `<p class="cc-coins-earned"><span aria-hidden="true">🪙</span> +${sol.coins} coin${sol.coins === 1 ? "" : "s"}!</p>`;
    const robotSteps = c.kind === "robot" ? `<ol class="cc-program">${runProgram().slice(1).map((st, i) => `<li><span class="cc-card-n">${i + 1}</span> ${esc(moveText(ROBOT.program[i]))}: ${tileName(st)}, facing ${st.dir}${i === ROBOT.program.length - 1 ? " (turning does not move Pip)" : ""}</li>`).join("")}</ol>` : "";
    return `<div class="cc-card cc-reveal" role="region" aria-labelledby="cc-rev-h"><h2 class="cc-h2" id="cc-rev-h" tabindex="-1" data-fk="fk-reveal">🎉 Solved: ${esc(this.label(pick))}!</h2>
      <div class="cc-zoom cc-reveal-art">${revealSvg(c, pick, s.scene)}</div>${robotSteps}
      <p class="cc-explain">${esc(c.explanation)}</p>${coins}
      <button class="cc-btn cc-primary" data-act="next" data-fk="fk-next">${s.idx === CASES.length - 1 ? "Open the casebook 📒" : "Next case →"}</button></div>`;
  }

  private casebook() {
    const p = this.prog;
    const all = p.solvedCount === CASES.length;
    const cards = CASES.map((c, i) => {
      const r = p.rec(c.id);
      const earned = r.award !== undefined;
      return `<li class="cc-stampcard${earned ? " is-earned" : ""}"><div class="cc-stamp-art">${stampSvg(c.id, earned)}</div><p class="cc-stamp-title">${i + 1}. ${esc(c.title)}</p><p class="cc-stamp-coins">${earned ? `<span aria-hidden="true">${"🪙".repeat(r.award!)}</span> ${r.award} coin${r.award === 1 ? "" : "s"}` : "Not solved yet"}</p><button class="cc-btn" data-act="replay" data-arg="${i}" data-fk="fk-replay-${i}">${earned ? "Replay" : "Play"} case ${i + 1}</button></li>`;
    }).join("");
    return `${this.topBar()}<main class="cc-main cc-book"><h1 tabindex="-1" data-fk="fk-bookh">📒 ${all ? "Your casebook is complete!" : "Your casebook"}</h1>
      <p class="cc-total"><span aria-hidden="true">🪙</span> You earned <strong>${p.coins}</strong> of ${CASES.length * 3} coins and solved ${p.solvedCount} of ${CASES.length} cases.</p>
      <ul class="cc-stamps">${cards}</ul>
      <div class="cc-row cc-center"><button class="cc-btn cc-primary" data-act="replay" data-arg="${all ? 0 : p.current}" data-fk="fk-continue">${all ? "Replay from case 1" : `Continue: case ${p.current + 1}`}</button><button class="cc-btn" data-act="exit" data-fk="fk-exit2">Back to Little Learners</button></div></main>`;
  }
}
