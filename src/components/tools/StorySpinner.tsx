"use client";

import { useEffect, useRef, useState } from "react";

/** Story Spinner: spin story ideas, then write (or tell) a story with a beginning, middle and end. */

type Reel = "hero" | "place" | "problem" | "object";
interface Pick {
  emoji: string;
  text: string;
}

const REELS: Record<Reel, { label: string; items: Pick[] }> = {
  hero: {
    label: "Hero",
    items: [
      { emoji: "🐉", text: "a shy little dragon" }, { emoji: "🤖", text: "a robot who loves to dance" }, { emoji: "🦄", text: "a unicorn with no sparkle" },
      { emoji: "🐢", text: "the fastest turtle in town" }, { emoji: "🧑‍🚀", text: "a young astronaut" }, { emoji: "🦊", text: "a clever fox" },
      { emoji: "🐧", text: "a penguin who hates the cold" }, { emoji: "🧚", text: "a tiny fairy" }, { emoji: "🦖", text: "a dinosaur who is afraid of the dark" },
      { emoji: "🐱", text: "a curious kitten" }, { emoji: "👧", text: "a brave girl named Aviana" }, { emoji: "👦", text: "a kind boy named Aviyan" },
    ],
  },
  place: {
    label: "Place",
    items: [
      { emoji: "🏰", text: "in a castle in the clouds" }, { emoji: "🌋", text: "near a sleepy volcano" }, { emoji: "🌊", text: "under the deep blue sea" },
      { emoji: "🚀", text: "on a spaceship to Mars" }, { emoji: "🌳", text: "in a magic forest" }, { emoji: "🏫", text: "at a school for wizards" },
      { emoji: "🏝️", text: "on a secret island" }, { emoji: "❄️", text: "in a land of snow and ice" }, { emoji: "🎪", text: "at a busy circus" },
      { emoji: "🍭", text: "in a town made of candy" }, { emoji: "🌙", text: "on the moon" }, { emoji: "🏙️", text: "in a big, noisy city" },
    ],
  },
  problem: {
    label: "Problem",
    items: [
      { emoji: "🗝️", text: "the golden key went missing" }, { emoji: "🌧️", text: "it would not stop raining" }, { emoji: "😢", text: "a friend felt left out" },
      { emoji: "🌉", text: "the only bridge broke" }, { emoji: "🎂", text: "the birthday cake disappeared" }, { emoji: "🔇", text: "all the music in the world stopped" },
      { emoji: "🗺️", text: "they found a strange map" }, { emoji: "🥚", text: "a mysterious egg started to crack" }, { emoji: "🌈", text: "the colors faded away" },
      { emoji: "🕳️", text: "a giant hole appeared" }, { emoji: "🐾", text: "a lost puppy needed help" }, { emoji: "⏰", text: "time froze" },
    ],
  },
  object: {
    label: "Magic object",
    items: [
      { emoji: "🪄", text: "a wobbly magic wand" }, { emoji: "🎒", text: "a backpack that holds anything" }, { emoji: "🔦", text: "a flashlight that shows secrets" },
      { emoji: "👟", text: "shoes that can jump over houses" }, { emoji: "📖", text: "a book that talks" }, { emoji: "🪁", text: "a kite that flies anywhere" },
      { emoji: "🧭", text: "a compass that points to friends" }, { emoji: "🖍️", text: "a crayon that makes drawings real" }, { emoji: "☂️", text: "an umbrella that floats" },
      { emoji: "🔔", text: "a bell that calls the animals" }, { emoji: "💎", text: "a glowing crystal" }, { emoji: "🎩", text: "a hat full of surprises" },
    ],
  },
};
const ORDER: Reel[] = ["hero", "place", "problem", "object"];

/** Interesting words to make a story sparkle. */
const WORD_BANK = [
  "suddenly", "whispered", "giggled", "enormous", "tiny", "sparkling", "brave", "gloomy", "zoomed", "tiptoed", "gigantic", "shimmering",
  "mysterious", "cheerful", "crept", "roared", "delicious", "frightened", "amazed", "finally", "meanwhile", "dazzling", "squeaky", "fluffy",
];

const PARTS = [
  { key: "beginning", label: "Beginning", help: "Who is in the story? Where are they?" },
  { key: "middle", label: "Middle", help: "What goes wrong? What does the hero try?" },
  { key: "end", label: "End", help: "How is the problem solved? How do they feel?" },
] as const;
type Part = (typeof PARTS)[number]["key"];

const BADGES = [
  { words: 25, label: "Story Starter", emoji: "🌱" },
  { words: 60, label: "Super Writer", emoji: "⭐" },
  { words: 120, label: "Story Champion", emoji: "🏆" },
];

const SAVE_KEY = "avianaa-story-spinner-v1";
const rand = (n: number) => Math.floor(Math.random() * n);
const sample = <T,>(a: T[], n: number) => [...a].sort(() => Math.random() - 0.5).slice(0, n);
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

interface Saved {
  picks: Record<Reel, number>;
  text: Record<Part, string>;
  title: string;
}

function starter(p: Record<Reel, Pick>) {
  return `Once upon a time, there was ${p.hero.text} who lived ${p.place.text}. One day, ${p.problem.text}! Luckily, they had ${p.object.text}…`;
}

function speak(text: string) {
  try {
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.rate = 0.95;
    u.pitch = 1.1;
    speechSynthesis.speak(u);
  } catch {
    /* no speech */
  }
}

export default function StorySpinner() {
  const [picks, setPicks] = useState<Record<Reel, number>>({ hero: 0, place: 0, problem: 0, object: 0 });
  const [locked, setLocked] = useState<Record<Reel, boolean>>({ hero: false, place: false, problem: false, object: false });
  const [spinning, setSpinning] = useState(false);
  const [text, setText] = useState<Record<Part, string>>({ beginning: "", middle: "", end: "" });
  const [title, setTitle] = useState("");
  const [words, setWords] = useState<string[]>(() => WORD_BANK.slice(0, 8));
  const [focus, setFocus] = useState<Part>("beginning");
  const [loaded, setLoaded] = useState(false);
  const areas = useRef<Partial<Record<Part, HTMLTextAreaElement | null>>>({});

  // Load the last story (kept only in this browser), or start with a random spin.
  useEffect(() => {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (raw) {
        const s = JSON.parse(raw) as Saved;
        setPicks(s.picks);
        setText(s.text);
        setTitle(s.title ?? "");
      } else setPicks({ hero: rand(12), place: rand(12), problem: rand(12), object: rand(12) });
    } catch {
      /* private mode */
    }
    setWords(sample(WORD_BANK, 8));
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (!loaded) return;
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify({ picks, text, title } satisfies Saved));
    } catch {
      /* ignore */
    }
  }, [picks, text, title, loaded]);

  const current = Object.fromEntries(ORDER.map((r) => [r, REELS[r].items[picks[r] % REELS[r].items.length]])) as Record<Reel, Pick>;
  const total = Object.values(text).join(" ").trim().split(/\s+/).filter(Boolean).length;
  const earned = BADGES.filter((b) => total >= b.words);
  const next = BADGES.find((b) => total < b.words);

  const spin = (all = false) => {
    const keep = all ? { hero: false, place: false, problem: false, object: false } : locked;
    if (ORDER.every((r) => keep[r])) return;
    setSpinning(true);
    let ticks = 0;
    const id = window.setInterval(() => {
      setPicks((p) => {
        const n = { ...p };
        for (const r of ORDER) if (!keep[r]) n[r] = rand(REELS[r].items.length);
        return n;
      });
      if (++ticks >= 10) {
        window.clearInterval(id);
        setSpinning(false);
      }
    }, 70);
  };

  const addWord = (w: string) => {
    const el = areas.current[focus];
    const cur = text[focus];
    const start = el?.selectionStart ?? cur.length;
    const end = el?.selectionEnd ?? cur.length;
    const before = cur.slice(0, start);
    const glue = before && !/\s$/.test(before) ? " " : "";
    const insert = glue + (/[.!?]\s*$/.test(before) || !before.trim() ? cap(w) : w) + " ";
    setText({ ...text, [focus]: before + insert + cur.slice(end) });
    window.setTimeout(() => {
      el?.focus();
      const pos = (before + insert).length;
      el?.setSelectionRange(pos, pos);
    }, 0);
  };

  const fullStory = () => [title.trim(), ...PARTS.map((p) => text[p.key].trim())].filter(Boolean).join(". ");

  const fresh = () => {
    if (total > 0 && !window.confirm("Start a new story? This one will be cleared.")) return;
    setText({ beginning: "", middle: "", end: "" });
    setTitle("");
    setLocked({ hero: false, place: false, problem: false, object: false });
    setWords(sample(WORD_BANK, 8));
    spin(true);
  };

  return (
    <div className="space-y-6">
      <section aria-labelledby="reels-h" className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="reels-h" className="text-xl font-bold">1. Spin your story ideas</h2>
          <button type="button" className="btn btn-primary" onClick={() => spin()} disabled={spinning || ORDER.every((r) => locked[r])}>
            {spinning ? "Spinning…" : "🎡 Spin"}
          </button>
        </div>
        <ul className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {ORDER.map((r) => (
            <li key={r} className={`card-flat flex flex-col items-center gap-1 p-3 text-center ${locked[r] ? "ring-4 ring-sun-500" : ""}`}>
              <span className="text-xs font-bold uppercase tracking-wide text-ink-mute">{REELS[r].label}</span>
              <span className={`text-5xl leading-tight ${spinning && !locked[r] ? "animate-wiggle" : ""}`} aria-hidden="true">{current[r].emoji}</span>
              <span className="min-h-12 font-display font-semibold leading-tight">{cap(current[r].text)}</span>
              <button type="button" aria-pressed={locked[r]} onClick={() => setLocked({ ...locked, [r]: !locked[r] })}
                className={`mt-1 min-h-11 rounded-full border-2 px-3 text-sm font-bold ${locked[r] ? "border-ink bg-sun-100" : "border-ink/15 bg-white"}`}>
                {locked[r] ? "🔒 Kept" : "🔓 Keep"}<span className="sr-only"> {REELS[r].label}</span>
              </button>
            </li>
          ))}
        </ul>
        <div className="rounded-2xl border-2 border-sky-200 bg-sky-50 p-4">
          <p className="text-sm font-bold uppercase tracking-wide text-sky-700">Story starter</p>
          <p className="mt-1 text-lg" role="status" aria-live="polite">{spinning ? "Spinning…" : starter(current)}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => speak(starter(current))}>🔊 Read it to me</button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setText({ ...text, beginning: text.beginning ? text.beginning : starter(current).replace("…", ".") + " " })}>
              ✍️ Use it as my beginning
            </button>
          </div>
        </div>
      </section>

      <section aria-labelledby="write-h" className="space-y-3">
        <h2 id="write-h" className="text-xl font-bold">2. Write your story</h2>
        <p className="text-ink-soft">Too little to write? Tell the story out loud to a grown-up, one part at a time.</p>
        <label className="block">
          <span className="font-display font-semibold">Title</span>
          <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={80} placeholder="My amazing story"
            className="mt-1 block min-h-12 w-full rounded-2xl border-2 border-ink/20 bg-white px-4 text-lg focus:border-sky-600 focus:outline-none" />
        </label>
        {PARTS.map((p, i) => (
          <label key={p.key} className="block">
            <span className="font-display font-semibold">{i + 1}. {p.label}</span>
            <span className="ml-2 text-sm text-ink-mute">{p.help}</span>
            <textarea ref={(el) => { areas.current[p.key] = el; }} value={text[p.key]} rows={3} onFocus={() => setFocus(p.key)}
              onChange={(e) => setText({ ...text, [p.key]: e.target.value })}
              className="mt-1 block w-full rounded-2xl border-2 border-ink/20 bg-white p-3 text-lg leading-relaxed focus:border-sky-600 focus:outline-none" />
          </label>
        ))}

        <div className="card-flat space-y-2 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="font-display font-semibold">✨ Word bank <span className="text-sm font-normal text-ink-mute">(tap a word to add it to the {PARTS.find((p) => p.key === focus)!.label.toLowerCase()})</span></p>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setWords(sample(WORD_BANK, 8))}>New words</button>
          </div>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Word bank">
            {words.map((w) => (
              <button key={w} type="button" onClick={() => addWord(w)} className="chip min-h-11 !px-3 hover:bg-paper">{w}</button>
            ))}
          </div>
        </div>
      </section>

      <section aria-labelledby="share-h" className="space-y-3">
        <h2 id="share-h" className="text-xl font-bold">3. Share it</h2>
        <p className="font-display text-lg font-semibold" role="status" aria-live="polite">
          {total} word{total === 1 ? "" : "s"}
          {next ? ` · ${next.words - total} more for ${next.emoji} ${next.label}` : " · You're a Story Champion!"}
        </p>
        {earned.length > 0 && (
          <ul className="flex flex-wrap gap-2" aria-label="Badges earned">
            {earned.map((b) => <li key={b.label} className="chip bg-sun-100">{b.emoji} {b.label}</li>)}
          </ul>
        )}
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn btn-sun" onClick={() => speak(fullStory() || "Write your story first, then I can read it to you!")}>🔊 Read my story</button>
          <button type="button" className="btn btn-ghost" onClick={() => window.print()}>🖨️ Print</button>
          <button type="button" className="btn btn-ghost" onClick={fresh}>🔄 New story</button>
        </div>
        <p className="text-sm text-ink-mute">Your story is saved on this device only.</p>
      </section>
    </div>
  );
}
