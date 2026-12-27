// All sound is made in the browser: Web Audio for effects and music, speech synthesis for the friendly voice.
// No audio files to download, and nothing leaves the device.

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let musicGain: GainNode | null = null;
let musicTimer: number | null = null;
let musicOn = false;

function ac(): AudioContext | null {
  if (ctx) return ctx;
  try {
    const C = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    ctx = new C();
    master = ctx.createGain();
    master.gain.value = 0.8;
    master.connect(ctx.destination);
    musicGain = ctx.createGain();
    musicGain.gain.value = 0;
    musicGain.connect(master);
  } catch {
    ctx = null;
  }
  return ctx;
}

// ---------- Unlocking sound on phones (especially iPhone / iPad) ----------
// iOS only lets a page make sound from inside a real tap (touchend / click, not touchstart), may
// "interrupt" the audio context when the page is hidden or a call comes in, and silences Web Audio
// when the ring/silent switch is on silent. We handle all three.

const isIOS =
  /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && (navigator.maxTouchPoints ?? 0) > 1);
let primed = false;
let speechWarm = false;
let mediaTag: HTMLAudioElement | null = null;

/** A tiny silent WAV file, made here so there is nothing to download. */
function silentWav(): string {
  const rate = 8000, n = 4000; // half a second of 8-bit mono silence
  const buf = new Uint8Array(44 + n);
  const v = new DataView(buf.buffer);
  const str = (o: number, s: string) => [...s].forEach((ch, i) => v.setUint8(o + i, ch.charCodeAt(0)));
  str(0, "RIFF"); v.setUint32(4, 36 + n, true); str(8, "WAVE"); str(12, "fmt ");
  v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, rate, true); v.setUint32(28, rate, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true);
  str(36, "data"); v.setUint32(40, n, true);
  buf.fill(128, 44);
  let bin = "";
  buf.forEach((b) => (bin += String.fromCharCode(b)));
  return `data:audio/wav;base64,${btoa(bin)}`;
}

/**
 * Ask iOS to treat this page like a music player, so the silent switch doesn't mute it.
 * iOS 17+ has navigator.audioSession; older iOS needs a silent <audio> element to be playing.
 */
function useMediaChannel() {
  const session = (navigator as unknown as { audioSession?: { type: string } }).audioSession;
  if (session) {
    try {
      if (session.type !== "playback") session.type = "playback";
    } catch {
      /* not allowed */
    }
    return;
  }
  if (!isIOS) return;
  try {
    if (!mediaTag) {
      mediaTag = document.createElement("audio");
      mediaTag.setAttribute("x-webkit-airplay", "deny");
      mediaTag.setAttribute("playsinline", "");
      mediaTag.preload = "auto";
      mediaTag.loop = true;
      mediaTag.src = silentWav();
    }
    if (mediaTag.paused) void mediaTag.play().catch(() => undefined);
  } catch {
    /* ignore */
  }
}

/** Call from a tap: browsers only allow sound after the child touches the screen. Safe to call often. */
export function unlockAudio() {
  useMediaChannel();
  const c = ac();
  if (c) {
    if (c.state !== "running") void c.resume().catch(() => undefined);
    if (!primed || c.state !== "running") {
      // Older iOS only unlocks once a sound actually starts inside the tap.
      try {
        const src = c.createBufferSource();
        src.buffer = c.createBuffer(1, 1, 22050);
        src.connect(c.destination);
        src.start(0);
        primed = true;
      } catch {
        /* ignore */
      }
    }
  }
  // Warm up speech once so the first sentence isn't delayed (iOS also needs a tap for this).
  if (!speechWarm) {
    speechWarm = true;
    try {
      if ("speechSynthesis" in window) {
        const u = new SpeechSynthesisUtterance(" ");
        u.volume = 0;
        speechSynthesis.speak(u);
      }
    } catch {
      /* no speech */
    }
  }
}

/** Every tap anywhere re-unlocks sound, so music comes back after the phone was locked or the tab hidden. */
export function installAudioUnlock() {
  const opts: AddEventListenerOptions = { capture: true, passive: true };
  for (const e of ["touchend", "pointerup", "mouseup", "click", "keydown"]) document.addEventListener(e, unlockAudio, opts);
  document.addEventListener("visibilitychange", () => {
    const c = ctx;
    if (document.hidden) {
      mediaTag?.pause();
      if (c && c.state === "running") void c.suspend().catch(() => undefined);
    } else if (c && c.state !== "running") {
      // Some browsers allow resuming without a tap; iOS will wait for the next tap.
      void c.resume().catch(() => undefined);
    }
  });
  window.addEventListener("pageshow", () => {
    if (ctx && ctx.state !== "running") void ctx.resume().catch(() => undefined);
  });
}

function tone(freq: number, start: number, dur: number, type: OscillatorType = "sine", vol = 0.25, toFreq?: number, dest?: AudioNode) {
  const c = ac();
  if (!c || !master) return;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, start);
  if (toFreq) o.frequency.exponentialRampToValueAtTime(toFreq, start + dur);
  g.gain.setValueAtTime(0.0001, start);
  g.gain.exponentialRampToValueAtTime(vol, start + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
  o.connect(g);
  g.connect(dest ?? master);
  o.start(start);
  o.stop(start + dur + 0.05);
}

function now() {
  return ac()?.currentTime ?? 0;
}

export const sfx = {
  pop() {
    const t = now();
    tone(520, t, 0.12, "sine", 0.3, 980);
  },
  boing() {
    const t = now();
    tone(220, t, 0.28, "triangle", 0.25, 620);
  },
  land() {
    const t = now();
    tone(160, t, 0.12, "sine", 0.2, 90);
  },
  chime() {
    const t = now();
    [988, 1319, 1568].forEach((f, i) => tone(f, t + i * 0.07, 0.35, "sine", 0.18));
  },
  sparkle() {
    const t = now();
    [1568, 2093, 2637, 3136].forEach((f, i) => tone(f, t + i * 0.05, 0.25, "sine", 0.08));
  },
  grow() {
    const t = now();
    tone(330, t, 0.45, "triangle", 0.18, 880);
    tone(660, t + 0.12, 0.35, "sine", 0.08, 1320);
  },
  success() {
    const t = now();
    [523, 659, 784, 1047].forEach((f, i) => tone(f, t + i * 0.1, 0.45, "triangle", 0.22));
    tone(1568, t + 0.45, 0.6, "sine", 0.1);
  },
  tryAgain() {
    const t = now();
    tone(440, t, 0.2, "sine", 0.18);
    tone(392, t + 0.18, 0.3, "sine", 0.18);
  },
  whoosh() {
    const t = now();
    tone(900, t, 0.35, "sine", 0.06, 200);
  },
  splash() {
    const t = now();
    for (let i = 0; i < 5; i++) tone(600 + Math.random() * 900, t + i * 0.03, 0.12, "sine", 0.06, 200);
  },
};

/** Soft rain: filtered noise that fades in and out. */
export function rainSound(seconds: number) {
  const c = ac();
  if (!c || !master) return;
  const len = c.sampleRate * 2;
  const buf = c.createBuffer(1, len, c.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  const src = c.createBufferSource();
  src.buffer = buf;
  src.loop = true;
  const bp = c.createBiquadFilter();
  bp.type = "bandpass";
  bp.frequency.value = 1400;
  bp.Q.value = 0.6;
  const g = c.createGain();
  const t = c.currentTime;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.12, t + 1);
  g.gain.setValueAtTime(0.12, t + seconds - 1.2);
  g.gain.exponentialRampToValueAtTime(0.0001, t + seconds);
  src.connect(bp);
  bp.connect(g);
  g.connect(master);
  src.start(t);
  src.stop(t + seconds + 0.1);
}

// ---------- Gentle background music: soft pentatonic tunes, generated on the fly ----------
// Several short tunes play one after another, so the music doesn't feel like one loop.
// Notes sit in the range phone speakers play well (tiny speakers can't play deep bass).
const SCALE = [261.6, 293.7, 329.6, 392.0, 440.0, 523.3, 587.3, 659.3, 784.0, 880.0];
interface Tune {
  beat: number;
  melody: number[]; // scale steps; -1 is a rest
  bass: number[]; // one per four beats
}
const TUNES: Tune[] = [
  { beat: 0.42, melody: [0, 2, 4, 5, 4, 2, 3, 1, 0, 2, 4, 7, 6, 4, 5, -1, 4, 2, 4, 5, 7, 5, 4, 2, 1, 0, 1, 2, 4, 3, 2, -1], bass: [0, 0, 3, 3, 4, 4, 3, 1] },
  { beat: 0.36, melody: [4, 4, 5, 7, 5, 4, 2, -1, 3, 3, 4, 5, 4, 2, 0, -1, 4, 5, 7, 8, 7, 5, 4, 2, 3, 2, 1, 2, 0, -1, 0, -1], bass: [0, 3, 4, 0, 0, 3, 4, 0] },
  { beat: 0.46, melody: [7, -1, 5, 4, 5, -1, 4, 2, 4, -1, 2, 0, 1, 2, 4, -1, 7, -1, 8, 7, 5, -1, 4, 5, 4, 2, 1, 2, 0, -1, -1, -1], bass: [0, 4, 3, 1, 0, 4, 3, 0] },
  { beat: 0.4, melody: [0, 4, 2, 5, 4, 7, 5, 4, 2, 4, 3, 1, 2, -1, 0, -1, 5, 7, 8, 7, 5, 4, 5, 4, 2, 0, 1, 2, 4, 2, 0, -1], bass: [0, 3, 0, 4, 3, 1, 4, 0] },
];
let tuneIx = 0;
let step = 0;
let nextTime = 0;
const MUSIC_LEVEL = 0.85;

function scheduleMusic() {
  const c = ac();
  if (!c || !musicGain) return;
  while (nextTime < c.currentTime + 0.6) {
    const tune = TUNES[tuneIx];
    const beat = tune.beat;
    const n = tune.melody[step];
    if (n >= 0) {
      tone(SCALE[n] * 2, nextTime, beat * 1.6, "sine", 0.16, undefined, musicGain);
      tone(SCALE[n] * 4, nextTime, beat * 0.5, "sine", 0.025, undefined, musicGain); // a little sparkle on top
    }
    if (step % 4 === 0) {
      const b = tune.bass[(step / 4) % tune.bass.length];
      tone(SCALE[b], nextTime, beat * 3.6, "triangle", 0.15, undefined, musicGain);
      tone(SCALE[(b + 2) % SCALE.length], nextTime + beat * 0.02, beat * 3.2, "sine", 0.05, undefined, musicGain);
    }
    if (step % 2 === 1 && n >= 0) tone(SCALE[(n + 2) % SCALE.length] * 2, nextTime, beat * 0.9, "sine", 0.045, undefined, musicGain);
    nextTime += beat;
    step++;
    if (step >= tune.melody.length) {
      step = 0;
      tuneIx = (tuneIx + 1) % TUNES.length;
      nextTime += tune.beat * 2; // a short breath between tunes
    }
  }
}

export function setMusic(on: boolean) {
  const c = ac();
  musicOn = on;
  if (!c || !musicGain) return;
  musicGain.gain.cancelScheduledValues(c.currentTime);
  musicGain.gain.setTargetAtTime(on && !held ? MUSIC_LEVEL : 0, c.currentTime, 0.4);
  if (on && musicTimer === null) {
    nextTime = c.currentTime + 0.1;
    musicTimer = window.setInterval(() => {
      // After the phone was locked the clock may have jumped: start again from now instead of rushing.
      if (ctx && nextTime < ctx.currentTime - 1) nextTime = ctx.currentTime + 0.1;
      scheduleMusic();
    }, 200);
  }
  if (!on && musicTimer !== null) {
    const id = musicTimer;
    musicTimer = null;
    window.setTimeout(() => {
      if (!musicOn) window.clearInterval(id);
      else musicTimer = id;
    }, 1500);
  }
}

let held = false;
/** Silence the background music while a story video plays (it comes back afterwards if it was on). */
export function holdMusic(on: boolean) {
  held = on;
  const c = ac();
  if (!c || !musicGain || !musicOn) return;
  musicGain.gain.cancelScheduledValues(c.currentTime);
  musicGain.gain.setTargetAtTime(on ? 0 : MUSIC_LEVEL, c.currentTime, 0.2);
}

/** Duck the music while the voice talks so words are clear. */
function duck(on: boolean) {
  const c = ac();
  if (!c || !musicGain || !musicOn || held) return;
  musicGain.gain.setTargetAtTime(on ? 0.25 : MUSIC_LEVEL, c.currentTime, 0.15);
}

// ---------- Friendly voice ----------
let voice: SpeechSynthesisVoice | null = null;
function pickVoice() {
  if (!("speechSynthesis" in window)) return;
  const voices = speechSynthesis.getVoices().filter((v) => v.lang.toLowerCase().startsWith("en"));
  const prefer = ["Samantha", "Google US English", "Microsoft Aria", "Microsoft Jenny", "Karen", "Moira", "Tessa", "Female"];
  voice =
    prefer.map((p) => voices.find((v) => v.name.includes(p))).find(Boolean) ??
    voices.find((v) => v.lang === "en-US") ??
    voices[0] ??
    null;
}
if ("speechSynthesis" in window) {
  pickVoice();
  speechSynthesis.onvoiceschanged = pickVoice;
}

let speechId = 0;
/**
 * Say something out loud. `onDone` runs once, when speaking ends (or after a generous timer, because
 * iOS doesn't always report the end), and never if newer speech has taken over.
 */
export function speak(text: string, interrupt = true, onDone?: () => void, force = false) {
  const id = ++speechId;
  let finished = false;
  const done = () => {
    if (finished) return;
    finished = true;
    if (id === speechId) onDone?.();
  };
  // If the device never reports the end of speech (some iPads), move on after about the time it takes to say it.
  if (onDone) window.setTimeout(done, 1200 + text.length * 80);
  if (!("speechSynthesis" in window)) return;
  // Nothing is read aloud by itself: only the 🔊 buttons read (they pass `force`, through `readAloud`).
  if (!force) {
    // Stay quiet (stories still move on after the time it takes to read the words).
    if (interrupt) speechSynthesis.cancel();
    return;
  }
  try {
    if (interrupt) speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    if (voice) u.voice = voice;
    u.lang = voice?.lang ?? "en-US";
    u.rate = 0.92;
    u.pitch = 1.15;
    // iOS doesn't always report the end of speech, so the music comes back up on a timer as well.
    const restore = () => {
      if (id === speechId) duck(false);
    };
    u.onstart = () => duck(true);
    u.onend = () => {
      restore();
      done();
    };
    u.onerror = restore;
    window.setTimeout(restore, 1500 + text.length * 85);
    speechSynthesis.speak(u);
  } catch {
    /* ignore */
  }
}

/** For the 🔊 buttons: read the words aloud, or stop if they are being read already. Returns true when it starts. */
export function readAloud(text: string, onDone?: () => void) {
  if ("speechSynthesis" in window && (speechSynthesis.speaking || speechSynthesis.pending)) {
    speechId++;
    speechSynthesis.cancel();
    duck(false);
    return false;
  }
  speak(text, true, onDone, true);
  return true;
}
