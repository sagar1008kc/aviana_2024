/**
 * Clue Club voices: plays the recorded clips in public/clue/ (made offline by tools/clue) through one audio
 * element, so iPhone unlocks it once. The background music is silenced while a voice plays. If a clip can't
 * play (missing file, no audio support) the game still moves on after the clip's length, so captions keep time.
 */
import { holdMusic } from "../audio";
import LENGTHS from "./voice-lengths.json";

const BASE = `${import.meta.env.BASE_URL}clue/`;
const lengths = LENGTHS as Record<string, number>;

/** A clip's length in seconds (a guess from the words when it has not been recorded). */
export const lengthOf = (path: string, text = "") => lengths[path] ?? Math.max(1.5, text.length * 0.065);

let el: HTMLAudioElement | null = null;
let token = 0;
let timer = 0;
let releaseTimer = 0;
let current: { path: string; onEnd?: () => void; text: string; fallback: boolean } | null = null;

function audio() {
  if (!el) {
    el = new Audio();
    el.preload = "auto";
    el.setAttribute("playsinline", "");
  }
  return el;
}

function halt() {
  token++;
  window.clearTimeout(timer);
  if (el) {
    el.onended = null;
    el.onerror = null;
    try {
      el.pause();
    } catch {
      /* ignore */
    }
  }
  current = null;
}

/**
 * Plays one clip. `onEnd` runs when it finishes. `onBlocked` runs when the browser refuses to play sound
 * before a tap (then nothing else happens).
 */
export function play(path: string, opts: { text?: string; onEnd?: () => void; onBlocked?: () => void } = {}) {
  halt();
  window.clearTimeout(releaseTimer);
  const id = token;
  const text = opts.text ?? "";
  current = { path, onEnd: opts.onEnd, text, fallback: false };
  const end = () => {
    if (id !== token) return;
    window.clearTimeout(timer);
    current = null;
    // Bring the music back unless another clip starts straight away.
    releaseTimer = window.setTimeout(() => {
      if (!current) holdMusic(false);
    }, 500);
    opts.onEnd?.();
  };
  const byTimer = () => {
    if (id !== token || !current) return;
    current.fallback = true;
    timer = window.setTimeout(end, lengthOf(path, text) * 1000);
  };
  holdMusic(true);
  const a = audio();
  a.onended = end;
  a.onerror = byTimer;
  try {
    a.src = BASE + path;
    const p = a.play();
    p?.catch((err: unknown) => {
      if (id !== token) return;
      if ((err as { name?: string })?.name === "NotAllowedError" && opts.onBlocked) {
        halt();
        holdMusic(false);
        opts.onBlocked();
      } else byTimer();
    });
  } catch {
    byTimer();
  }
}

/** Pauses the clip that is playing (true if there was one). */
export function pause() {
  if (!current) return false;
  window.clearTimeout(timer);
  if (!current.fallback) el?.pause();
  holdMusic(false);
  return true;
}

/** Carries on after pause(); a clip that was being timed (not heard) starts over. */
export function resume() {
  if (!current) return false;
  const c = current;
  if (c.fallback) {
    play(c.path, { text: c.text, onEnd: c.onEnd });
    return true;
  }
  holdMusic(true);
  el?.play()?.catch(() => play(c.path, { text: c.text, onEnd: c.onEnd }));
  return true;
}

/** Stops any voice and brings the music back. */
export function stop() {
  halt();
  window.clearTimeout(releaseTimer);
  holdMusic(false);
}
