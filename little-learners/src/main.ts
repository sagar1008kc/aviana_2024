import Phaser from "phaser";
import "@fontsource-variable/fredoka";
import { DPR, save } from "./config";
import { installAudioUnlock, setVoice } from "./audio";
import { loadAnalytics } from "./track";
import { Boot } from "./scenes/Boot";
import { Hub } from "./scenes/Hub";
import { Bubbles } from "./scenes/Bubbles";
import { Orchard } from "./scenes/Orchard";
import { Memory } from "./scenes/Memory";
import { Spell } from "./scenes/Spell";
import { Patterns } from "./scenes/Patterns";
import { Clock } from "./scenes/Clock";
import { Stories } from "./scenes/Stories";
import { Sky } from "./scenes/Sky";
import { World } from "./scenes/World";

setVoice(save.voice);
import { UI } from "./scenes/UI";

async function start() {
  installAudioUnlock();
  try {
    await Promise.race([document.fonts.load('600 40px "Fredoka Variable"'), new Promise((r) => setTimeout(r, 2500))]);
  } catch {
    /* fall back to system font */
  }

  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: "game",
    backgroundColor: "#dcebf2",
    scale: {
      mode: Phaser.Scale.NONE,
      width: Math.round(window.innerWidth * DPR),
      height: Math.round(window.innerHeight * DPR),
      zoom: 1 / DPR,
    },
    physics: { default: "arcade", arcade: { gravity: { x: 0, y: 1500 }, debug: false } },
    input: { activePointers: 4 },
    // Timers and animations must both follow real time. With smoothing on, a slow frame rate (a busy tablet)
    // made timers run several times slower than tweens: bubbles floated away before new ones came.
    fps: { smoothStep: false },
    // All sound comes from audio.ts. Phaser's own audio would open a second AudioContext, which iOS handles badly.
    audio: { noAudio: true },
    render: { antialias: true, powerPreference: "high-performance" },
    scene: [Boot, Hub, Sky, World, UI, Bubbles, Orchard, Memory, Spell, Patterns, Clock, Stories],
  });

  let t: number | undefined;
  // While a text box has the keyboard open, keep the game the same size: opening the keyboard shrinks the
  // window on phones, and redrawing the screen under a child's fingers made the page jump while typing a name.
  const typingNow = () => document.activeElement instanceof HTMLInputElement;
  const fit = () => {
    if (typingNow()) return;
    game.scale.resize(Math.round(window.innerWidth * DPR), Math.round(window.innerHeight * DPR));
    game.scale.setZoom(1 / DPR);
  };
  // When typing ends, catch up with the real size once the keyboard has gone.
  document.addEventListener("focusout", () => window.setTimeout(fit, 350));
  window.addEventListener("resize", () => {
    window.clearTimeout(t);
    t = window.setTimeout(fit, 60);
  });
  window.addEventListener("orientationchange", () => window.setTimeout(fit, 250));
  // Handles for automated tests.
  Object.assign(window, { __game: game, __llSave: save });
}

void start();

loadAnalytics();
