/**
 * Brave Heart Theater films: each story plays as a narrated video, made offline by tools/film
 * (open-source Kokoro voices, the story stage recorded frame by frame). The video stops at the story's
 * choice; the child picks what the hero should do and hears why, then part two plays.
 * The films star made-up characters (Sagana and her friends), never the child's own name.
 */
import "./film.css";
import { fill, type Episode } from "../stories";
import { holdMusic, sfx } from "../audio";
import { track } from "../track";

export const FILM_HERO = { name: "Sagana", kind: "girl" as const };
const BASE = `${import.meta.env.BASE_URL}stories/`;
const t = (s: string) => fill(s, FILM_HERO.name, FILM_HERO.kind);
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
const clock = (s: number) => (Number.isFinite(s) ? `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}` : "0:00");

export interface FilmOptions {
  ep: Episode;
  /** Part two finished: show the lesson. */
  onDone: (wrongChoices: number) => void;
  /** The child closed the video. */
  onClose: () => void;
  /** This browser can't play the video: show the animated story instead. */
  onFail: () => void;
}

let open: FilmPlayer | null = null;
export const isFilmOpen = () => open !== null;

export function openFilm(opts: FilmOptions) {
  open?.close(true);
  open = new FilmPlayer(opts);
  return open;
}

/** Tests: the open player, to finish a part without waiting for it to play. */
declare global {
  interface Window {
    __film?: FilmPlayer | null;
  }
}

class FilmPlayer {
  root: HTMLDivElement;
  video: HTMLVideoElement;
  part: 1 | 2 = 1;
  wrongs = 0;
  private cc = true;
  private why?: HTMLAudioElement;
  private picked = false;
  private onKey = (e: KeyboardEvent) => this.key(e);
  private onFs = () => this.root.classList.toggle("bh-fs", document.fullscreenElement === this.root);

  constructor(private opts: FilmOptions) {
    const ep = opts.ep;
    this.root = document.createElement("div");
    this.root.id = "bh-film";
    this.root.className = "bh";
    this.root.setAttribute("role", "dialog");
    this.root.setAttribute("aria-modal", "true");
    this.root.setAttribute("aria-label", `${ep.title}: a Brave Heart Theater video`);
    this.root.setAttribute("lang", "en");
    try {
      this.cc = localStorage.getItem("avianaa-bh-captions") !== "off";
    } catch {
      /* storage blocked */
    }
    const canFs = !!(document.fullscreenEnabled || (HTMLVideoElement.prototype as unknown as { webkitEnterFullscreen?: unknown }).webkitEnterFullscreen);
    this.root.innerHTML = `
      <div class="bh-top">
        <button class="bh-btn bh-close" data-act="close" aria-label="Close the video and go back to the stories">✕</button>
        <div class="bh-title"><span aria-hidden="true">${ep.icon}</span> ${esc(ep.title)} <small>${esc(ep.skill)}</small></div>
        <div class="bh-part" aria-live="polite">Part 1 of 2</div>
      </div>
      <div class="bh-stage">
        <video class="bh-video" playsinline preload="auto" poster="${BASE}${ep.id}.jpg">
          <track kind="captions" srclang="en" label="English" default>
        </video>
        <button class="bh-big" data-act="play" aria-label="Play">▶</button>
        <div class="bh-cap" aria-hidden="true"></div>
        <div class="bh-choice" hidden></div>
      </div>
      <div class="bh-bar">
        <button class="bh-btn" data-act="play" aria-label="Play">▶</button>
        <button class="bh-btn" data-act="back" aria-label="Back 5 seconds">↺</button>
        <span class="bh-time" aria-hidden="true">0:00</span>
        <input class="bh-seek" type="range" min="0" max="100" step="0.1" value="0" aria-label="Video position">
        <span class="bh-time bh-dur" aria-hidden="true">0:00</span>
        <button class="bh-btn bh-cc" data-act="cc" aria-pressed="${this.cc}" aria-label="Captions">CC</button>
        ${canFs ? `<button class="bh-btn" data-act="fs" aria-label="Full screen">⛶</button>` : ""}
      </div>`;
    document.body.appendChild(this.root);
    document.getElementById("game")?.setAttribute("aria-hidden", "true");
    this.video = this.root.querySelector("video")!;
    const v = this.video;
    v.addEventListener("play", () => this.sync());
    v.addEventListener("pause", () => this.sync());
    v.addEventListener("timeupdate", () => this.sync());
    v.addEventListener("loadedmetadata", () => this.sync());
    v.addEventListener("ended", () => this.ended());
    v.addEventListener("error", () => this.failed());
    v.addEventListener("click", () => this.toggle());
    const seek = this.root.querySelector<HTMLInputElement>(".bh-seek")!;
    seek.addEventListener("input", () => {
      if (v.duration) v.currentTime = (Number(seek.value) / 100) * v.duration;
    });
    this.root.addEventListener("click", (e) => {
      const b = (e.target as HTMLElement).closest<HTMLElement>("[data-act]");
      if (b) this.act(b.dataset.act!, b);
    });
    window.addEventListener("keydown", this.onKey, true);
    document.addEventListener("fullscreenchange", this.onFs);
    holdMusic(true);
    window.__film = this;
    this.load(1);
    this.root.querySelector<HTMLElement>(".bh-close")!.focus({ preventScroll: true });
  }

  private load(part: 1 | 2) {
    const v = this.video, id = this.opts.ep.id;
    this.part = part;
    this.root.querySelector(".bh-part")!.textContent = `Part ${part} of 2`;
    const track = v.querySelector("track")!;
    track.src = `${BASE}${id}-${part}.vtt`;
    v.src = `${BASE}${id}-${part}.mp4`;
    const tt = v.textTracks[0];
    if (tt) {
      tt.mode = "hidden"; // drawn by us, large and easy to read
      tt.oncuechange = () => this.caption();
    }
    this.caption();
    this.play();
  }

  private play() {
    const p = this.video.play();
    // Some browsers only start a video with sound after a tap: the big ▶ button stays up for that.
    p?.catch(() => this.sync());
  }

  private toggle() {
    if (!this.root.querySelector<HTMLElement>(".bh-choice")!.hidden) return;
    if (this.video.paused) this.play();
    else this.video.pause();
  }

  private caption() {
    const box = this.root.querySelector<HTMLElement>(".bh-cap")!;
    const cue = this.video.textTracks[0]?.activeCues?.[0] as VTTCue | undefined;
    const choosing = !this.root.querySelector<HTMLElement>(".bh-choice")!.hidden;
    box.textContent = this.cc && cue && !choosing ? cue.text : "";
    box.hidden = !box.textContent;
  }

  private sync() {
    const v = this.video;
    const playing = !v.paused && !v.ended;
    for (const b of this.root.querySelectorAll<HTMLElement>('[data-act="play"]')) {
      b.setAttribute("aria-label", playing ? "Pause" : "Play");
      if (!b.classList.contains("bh-big")) b.textContent = playing ? "❚❚" : "▶";
    }
    const choosing = !this.root.querySelector<HTMLElement>(".bh-choice")!.hidden;
    this.root.querySelector<HTMLElement>(".bh-big")!.hidden = playing || choosing;
    const seek = this.root.querySelector<HTMLInputElement>(".bh-seek")!;
    if (v.duration) seek.value = String((v.currentTime / v.duration) * 100);
    seek.setAttribute("aria-valuetext", `${clock(v.currentTime)} of ${clock(v.duration)}`);
    this.root.querySelector(".bh-time")!.textContent = clock(v.currentTime);
    this.root.querySelector(".bh-dur")!.textContent = clock(v.duration);
  }

  private act(a: string, el: HTMLElement) {
    const v = this.video;
    if (a === "close") return this.close();
    if (a === "play") return this.toggle();
    if (a === "back") v.currentTime = Math.max(0, v.currentTime - 5);
    if (a === "cc") {
      this.cc = !this.cc;
      el.setAttribute("aria-pressed", String(this.cc));
      try {
        localStorage.setItem("avianaa-bh-captions", this.cc ? "on" : "off");
      } catch {
        /* storage blocked */
      }
      this.caption();
    }
    if (a === "fs") this.fullscreen();
    if (a === "pick") this.pick(Number(el.dataset.i), el);
    if (a === "again") {
      // Watch part one again from the start; the choice comes back at the end.
      this.root.querySelector<HTMLElement>(".bh-choice")!.hidden = true;
      this.picked = false;
      this.load(1);
    }
  }

  private fullscreen() {
    if (document.fullscreenElement) return void document.exitFullscreen().catch(() => {});
    if (this.root.requestFullscreen && document.fullscreenEnabled) return void this.root.requestFullscreen().catch(() => {});
    // iPhone: only the video itself can go full screen; its own captions show there.
    const v = this.video as HTMLVideoElement & { webkitEnterFullscreen?: () => void };
    const tt = v.textTracks[0];
    if (tt && this.cc) tt.mode = "showing";
    v.addEventListener("webkitendfullscreen", () => tt && (tt.mode = "hidden"), { once: true });
    v.webkitEnterFullscreen?.();
  }

  /** Part one ended at the choice; part two ended at the lesson. */
  ended() {
    if (this.part === 2) {
      track("ll_film_end", { story: this.opts.ep.id });
      const wrongs = this.wrongs;
      this.close(true);
      this.opts.onDone(wrongs);
      return;
    }
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    this.showChoice();
  }

  private showChoice() {
    const ch = this.opts.ep.beats.find((b) => b.choice)!.choice!;
    this.video.pause();
    const box = this.root.querySelector<HTMLElement>(".bh-choice")!;
    box.innerHTML = `
      <h2 class="bh-ask"><span aria-hidden="true">🤔</span> ${esc(t(ch.ask))}</h2>
      <p class="bh-hint">What should ${FILM_HERO.name} do? Pick one.</p>
      <div class="bh-opts">${ch.options.map((o, i) => `<button class="bh-opt" data-act="pick" data-i="${i}"><span class="bh-n" aria-hidden="true">${i + 1}</span><span class="bh-ot">${esc(t(o.t))}</span><span class="bh-mark" aria-hidden="true"></span></button>`).join("")}</div>
      <p class="bh-why" role="status" aria-live="polite"></p>
      <button class="bh-link" data-act="again">↺ Watch part 1 again</button>`;
    box.hidden = false;
    this.caption();
    this.sync();
    sfx.chime();
    box.querySelector<HTMLElement>(".bh-opt")!.focus({ preventScroll: true });
  }

  private pick(i: number, el: HTMLElement) {
    if (this.picked || el.getAttribute("aria-disabled") === "true") return;
    const o = this.opts.ep.beats.find((b) => b.choice)!.choice!.options[i];
    track("ll_story_choice", { story: this.opts.ep.id, good: o.good, film: true });
    const why = this.root.querySelector<HTMLElement>(".bh-why")!;
    why.className = `bh-why ${o.good ? "good" : "wrong"}`;
    if (o.good) {
      this.picked = true;
      el.classList.add("good");
      el.querySelector(".bh-mark")!.textContent = "✅";
      why.textContent = t(o.why);
      sfx.success();
      this.say(i, () => {
        this.root.querySelector<HTMLElement>(".bh-choice")!.hidden = true;
        this.load(2);
      });
    } else {
      this.wrongs++;
      el.classList.add("wrong");
      el.setAttribute("aria-disabled", "true");
      el.querySelector(".bh-mark")!.textContent = "✋";
      why.textContent = `${t(o.why)} Try another choice.`;
      sfx.tryAgain();
      this.say(i);
    }
  }

  /** Plays the recorded reason for choice i, then goes on (also if the sound can't play). */
  private say(i: number, then?: () => void) {
    this.why?.pause();
    const a = new Audio(`${BASE}${this.opts.ep.id}-why-${i}.mp3`);
    this.why = a;
    let done = false;
    const go = () => {
      if (done || this.why !== a || !this.root.isConnected) return;
      done = true;
      then?.();
    };
    a.addEventListener("ended", () => window.setTimeout(go, 400));
    a.addEventListener("error", () => window.setTimeout(go, 2500));
    a.play().catch(() => window.setTimeout(go, 2500));
  }

  private failed() {
    if (!this.root.isConnected) return;
    track("ll_film_unavailable", { story: this.opts.ep.id });
    this.close(true);
    this.opts.onFail();
  }

  private key(e: KeyboardEvent) {
    if (e.target instanceof HTMLInputElement && e.key !== "Escape") return;
    const choosing = !this.root.querySelector<HTMLElement>(".bh-choice")!.hidden;
    const v = this.video;
    let used = true;
    if (e.key === "Escape") {
      if (document.fullscreenElement) used = false;
      else this.close();
    } else if (choosing && /^[1-4]$/.test(e.key)) {
      const b = this.root.querySelectorAll<HTMLElement>(".bh-opt")[Number(e.key) - 1];
      if (b) this.pick(Number(e.key) - 1, b);
    } else if (choosing) used = false;
    else if (e.key === " " || e.key.toLowerCase() === "k") {
      if ((e.target as HTMLElement).closest?.("button") && e.key === " ") used = false;
      else this.toggle();
    } else if (e.key === "ArrowLeft") v.currentTime = Math.max(0, v.currentTime - 5);
    else if (e.key === "ArrowRight") v.currentTime = Math.min(v.duration || 0, v.currentTime + 5);
    else if (e.key.toLowerCase() === "c") this.root.querySelector<HTMLElement>(".bh-cc")!.click();
    else if (e.key.toLowerCase() === "f") this.fullscreen();
    else used = false;
    if (used) {
      e.preventDefault();
      e.stopPropagation();
    }
  }

  /** Closes the player; `quiet` when the story goes on (lesson or animated version) instead of back to the menu. */
  close(quiet = false) {
    if (!this.root.isConnected) return;
    window.removeEventListener("keydown", this.onKey, true);
    document.removeEventListener("fullscreenchange", this.onFs);
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    this.why?.pause();
    this.why = undefined;
    this.video.pause();
    this.video.removeAttribute("src");
    this.video.load();
    this.root.remove();
    document.getElementById("game")?.removeAttribute("aria-hidden");
    holdMusic(false);
    if (open === this) open = null;
    if (window.__film === this) window.__film = null;
    if (!quiet) this.opts.onClose();
  }
}
