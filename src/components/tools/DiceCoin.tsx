"use client";

import { useState } from "react";

const FACES = ["⚀", "⚁", "⚂", "⚃", "⚄", "⚅"];
const rand = (n: number) => Math.floor(Math.random() * n);

function Dice() {
  const [count, setCount] = useState(2);
  const [dice, setDice] = useState<number[]>([1, 1]);
  const [rolling, setRolling] = useState(false);

  const roll = () => {
    setRolling(true);
    let ticks = 0;
    const id = setInterval(() => {
      setDice(Array.from({ length: count }, () => rand(6) + 1));
      if (++ticks >= 8) { clearInterval(id); setRolling(false); }
    }, 60);
  };

  return (
    <section className="card-flat space-y-3 p-4 text-center" aria-labelledby="dice-h">
      <h2 id="dice-h" className="text-xl font-bold">🎲 Dice</h2>
      <div className="flex items-center justify-center gap-2" role="group" aria-label="How many dice">
        {[1, 2, 3].map((n) => (
          <button key={n} type="button" aria-pressed={count === n} onClick={() => { setCount(n); setDice(Array(n).fill(1)); }}
            className={`min-h-11 rounded-full border-2 px-4 font-display font-semibold ${count === n ? "border-ink bg-coral-100" : "border-ink/15 bg-white"}`}>{n} {n === 1 ? "die" : "dice"}</button>
        ))}
      </div>
      <p className="text-7xl leading-none" aria-hidden="true">{dice.map((d) => FACES[d - 1]).join(" ")}</p>
      <p className="font-display text-xl font-semibold" role="status" aria-live="polite">{rolling ? "Rolling…" : `${dice.join(" + ")}${dice.length > 1 ? ` = ${dice.reduce((a, b) => a + b, 0)}` : ""}`}</p>
      <button type="button" className="btn btn-primary" onClick={roll} disabled={rolling}>Roll</button>
    </section>
  );
}

function Coin() {
  const [side, setSide] = useState<"Heads" | "Tails" | null>(null);
  const [flipping, setFlipping] = useState(false);
  const [tally, setTally] = useState({ Heads: 0, Tails: 0 });
  const flip = () => {
    setFlipping(true);
    setTimeout(() => {
      const s = rand(2) ? "Heads" : "Tails";
      setSide(s); setTally((t) => ({ ...t, [s]: t[s] + 1 })); setFlipping(false);
    }, 600);
  };
  return (
    <section className="card-flat space-y-3 p-4 text-center" aria-labelledby="coin-h">
      <h2 id="coin-h" className="text-xl font-bold">🪙 Coin flip</h2>
      <div className={`mx-auto grid h-28 w-28 place-items-center rounded-full border-4 border-sun-600 bg-sun-500 font-display text-xl font-bold shadow-pop ${flipping ? "animate-wiggle" : ""}`} aria-hidden="true">
        {flipping ? "…" : side ?? "?"}
      </div>
      <p className="font-display text-xl font-semibold" role="status" aria-live="polite">{flipping ? "Flipping…" : side ? `It's ${side}!` : "Heads or tails?"}</p>
      <p className="text-sm text-ink-soft">Heads {tally.Heads} · Tails {tally.Tails}</p>
      <button type="button" className="btn btn-primary" onClick={flip} disabled={flipping}>Flip</button>
    </section>
  );
}

function Picker() {
  const [text, setText] = useState("");
  const [picked, setPicked] = useState<string | null>(null);
  const names = text.split(/[\n,]/).map((s) => s.trim()).filter(Boolean);
  return (
    <section className="card-flat space-y-3 p-4" aria-labelledby="pick-h">
      <h2 id="pick-h" className="text-center text-xl font-bold">🎯 Fair picker</h2>
      <label className="block"><span className="mb-1 block font-bold">Names or choices (one per line, or with commas)</span>
        <textarea className="field min-h-24" value={text} onChange={(e) => setText(e.target.value)} placeholder={"Pizza\nTacos\nPasta"} />
      </label>
      <div className="text-center">
        <button type="button" className="btn btn-primary" disabled={names.length < 2} onClick={() => setPicked(names[rand(names.length)])}>Pick one</button>
      </div>
      <p className="text-center font-display text-2xl font-bold" role="status" aria-live="polite">{picked ? `🎉 ${picked}` : names.length < 2 ? "Add at least 2 choices" : ""}</p>
    </section>
  );
}

function RandomNumber() {
  const [min, setMin] = useState("1");
  const [max, setMax] = useState("100");
  const [n, setN] = useState<number | null>(null);
  const lo = Math.ceil(Number(min)), hi = Math.floor(Number(max));
  const ok = Number.isFinite(lo) && Number.isFinite(hi) && hi > lo && hi - lo <= 1_000_000;
  return (
    <section className="card-flat space-y-3 p-4 text-center" aria-labelledby="num-h">
      <h2 id="num-h" className="text-xl font-bold">🔢 Random number</h2>
      <div className="flex items-end justify-center gap-2">
        <label><span className="mb-1 block text-sm font-bold">From</span><input className="field w-24 text-center" inputMode="numeric" value={min} onChange={(e) => setMin(e.target.value)} /></label>
        <label><span className="mb-1 block text-sm font-bold">To</span><input className="field w-24 text-center" inputMode="numeric" value={max} onChange={(e) => setMax(e.target.value)} /></label>
      </div>
      <p className="font-display text-5xl font-bold tabular-nums" role="status" aria-live="polite">{n ?? "?"}</p>
      <button type="button" className="btn btn-primary" disabled={!ok} onClick={() => setN(lo + rand(hi - lo + 1))}>Pick a number</button>
    </section>
  );
}

export default function DiceCoin() {
  return (
    <div className="mx-auto grid max-w-3xl gap-4 sm:grid-cols-2">
      <Dice />
      <Coin />
      <Picker />
      <RandomNumber />
    </div>
  );
}
