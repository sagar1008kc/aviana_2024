"use client";

import { useEffect, useState } from "react";
import { track } from "@/lib/analytics";

/** Today's date, like the clock on the original games page. */
export function TodayLine() {
  const [today, setToday] = useState("");
  useEffect(() => { setToday(new Date().toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric", year: "numeric" })); }, []);
  return <p className="mt-1 text-sm font-bold uppercase tracking-[0.14em] text-ink-mute">{today || " "}</p>;
}

const MESSAGES = ["", "Oh no! What could we do better?", "Could have been better!", "Pretty good, we can do better!", "Good, but not perfect!", "Wow, thank you! You're so kind! 💜"];

/** "Rate our games" stars. The rating only stays on this page; nothing is sent anywhere. */
export function RateGames() {
  const [value, setValue] = useState(0);
  return (
    <section aria-labelledby="rate-h" className="flex flex-col items-center gap-2 text-center">
      <h2 id="rate-h" className="font-display text-xl font-semibold">Do you like our games?</h2>
      <div role="radiogroup" aria-label="Rate the games" className="flex gap-1">
        {[1, 2, 3, 4, 5].map((n) => (
          <button key={n} type="button" role="radio" aria-checked={value === n} aria-label={`${n} star${n === 1 ? "" : "s"}`} onClick={() => { setValue(n); track("games_rating", { stars: n }); }}
            className={`grid h-12 w-12 place-items-center rounded-full text-3xl transition-transform hover:scale-110 ${n <= value ? "" : "opacity-30 grayscale"}`}>
            <span aria-hidden="true">⭐</span>
          </button>
        ))}
      </div>
      <p className="min-h-6 font-bold text-ink-soft" aria-live="polite">{MESSAGES[value]}</p>
    </section>
  );
}
