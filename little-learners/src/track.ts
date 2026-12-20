// Anonymous play statistics for Little Learners: the shared Avianaa helper (off until a website ID is set).
// Never send the explorer's name: only game ids, levels, ages and times.
import { loadAnalytics, timer, track } from "../../src/lib/analytics";
import { save } from "./config";

export { loadAnalytics, track };

let game = "";
let end: (() => void) | null = null;

/** Starts timing a game; the time is sent when the player leaves it or the page is hidden. */
export function playing(key: string) {
  stopPlaying();
  game = key;
  end = timer("ll_play_time", { game: key, age: save.age ?? "" });
}

export function stopPlaying() {
  end?.();
  end = null;
  game = "";
}

if (typeof document !== "undefined") {
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") {
      const g = game;
      stopPlaying();
      game = g; // restart the clock if they come back to the same game
    } else if (game && !end) playing(game);
  });
}
