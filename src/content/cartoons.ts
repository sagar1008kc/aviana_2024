/**
 * Watch & Learn: short life-skill cartoons with talking characters (made up: Sagana, Sam, Quizzy and Mom).
 * The videos, captions and pictures are made by content-tools/cartoons and live in public/watch/.
 */
export interface CartoonQuestion {
  q: string;
  options: string[];
  /** Index of the right option. */
  answer: number;
  /** Said after any answer, so every child hears the reason. */
  why: string;
}

export interface Cartoon {
  id: string;
  title: string;
  skill: string;
  emoji: string;
  /** Tailwind background for the card label. */
  color: string;
  blurb: string;
  /** Seconds. */
  duration: number;
  steps: string[];
  quiz: CartoonQuestion[];
  tryIt: string;
}

export const CARTOONS: Cartoon[] = [
  {
    id: "hands", title: "Clean Hands, Happy Hands", skill: "Health", emoji: "🧼", color: "bg-sky-700", duration: 69,
    blurb: "Sam has been digging in the mud. Quizzy shows him how to wash germs away.",
    steps: ["Wet your hands", "Add soap", "Scrub for 20 seconds", "Rinse", "Dry with a clean towel"],
    quiz: [
      { q: "How long should you scrub your hands with soap?", options: ["2 seconds", "About 20 seconds", "5 minutes"], answer: 1, why: "About 20 seconds: singing Happy Birthday twice is a good timer." },
      { q: "When should you wash your hands?", options: ["Only when they look dirty", "Before eating and after the toilet", "Once a week"], answer: 1, why: "Germs are too tiny to see, so wash before you eat, after the toilet and after playing outside." },
      { q: "Which parts should you scrub?", options: ["Just the palms", "Palms, backs, between fingers, thumbs and nails", "Only your thumbs"], answer: 1, why: "Germs hide everywhere on your hands, so scrub every part." },
    ],
    tryIt: "Wash your hands before your next snack and sing Happy Birthday twice while you scrub.",
  },
  {
    id: "calm", title: "Balloon Breathing", skill: "Feelings", emoji: "🎈", color: "bg-berry-700", duration: 69,
    blurb: "Sam's tower falls down and he feels SO angry. A tummy balloon helps him cool down.",
    steps: ["Stop", "Breathe in for 4, like filling a balloon", "Breathe out for 4", "Think what to do next"],
    quiz: [
      { q: "Is it okay to feel angry?", options: ["Yes, everyone feels angry sometimes", "No, never"], answer: 0, why: "All feelings are okay. What matters is what we do with them." },
      { q: "In balloon breathing, where does the air go?", options: ["Into your cheeks", "Deep into your tummy", "Out of your ears"], answer: 1, why: "Slow, deep tummy breaths help your body calm down." },
      { q: "What did Sam do once he felt calm?", options: ["Kicked the blocks", "Built a stronger tower with a friend", "Stopped playing forever"], answer: 1, why: "When you're calm your brain can think of a good plan." },
    ],
    tryIt: "Practise three balloon breaths now, while you feel calm, so it's easy to remember when a big feeling comes.",
  },
  {
    id: "road", title: "Stop, Look, Listen", skill: "Safety", emoji: "🚦", color: "bg-coral-700", duration: 55,
    blurb: "Sagana wants to run across the road to the park. Mom shows her the safe way to cross.",
    steps: ["Find a safe place to cross", "Stop at the edge", "Look both ways", "Listen", "Walk straight across with a grown-up"],
    quiz: [
      { q: "What should you do first at the edge of the road?", options: ["Run fast", "Stop", "Close your eyes"], answer: 1, why: "Always stop at the edge before you do anything else." },
      { q: "Why do we listen as well as look?", options: ["To hear cars we can't see yet", "To hear the birds", "We don't need to"], answer: 0, why: "Sometimes you can hear a car before you can see it." },
      { q: "Who should you cross the road with?", options: ["By yourself", "A grown-up", "A friend your age"], answer: 1, why: "Children should always cross with a grown-up." },
    ],
    tryIt: "Next time you go out, show your grown-up how you stop, look both ways and listen.",
  },
  {
    id: "money", title: "Save, Spend, Share", skill: "Money", emoji: "🪙", color: "bg-mint-700", duration: 62,
    blurb: "Sagana earns six coins. Should she spend them all? Quizzy shows her the three jars.",
    steps: ["Save some for something big", "Spend a little on a treat", "Share some to help others"],
    quiz: [
      { q: "What is the Save jar for?", options: ["Something big you really want", "Candy today", "Throwing away"], answer: 0, why: "Saving a little at a time adds up to something big, like Sagana's kite." },
      { q: "How did Sagana split her six coins?", options: ["All six to spend", "Two to save, two to spend, two to share", "All six to share"], answer: 1, why: "Splitting coins means you get a treat now, a goal later, and help others too." },
      { q: "What did Sagana's Share jar do?", options: ["Bought more candy", "Helped buy food for the animal shelter", "Nothing"], answer: 1, why: "Sharing even a little can help someone else." },
    ],
    tryIt: "Make three jars at home labelled Save, Spend and Share. What would you save for?",
  },
  {
    id: "sorry", title: "How to Say Sorry", skill: "Friends", emoji: "🤝", color: "bg-grape-600", duration: 58,
    blurb: "Sagana spills juice on Sam's best drawing. She learns the four steps of a real sorry.",
    steps: ["Look at how your friend feels", "Say what you did", "Say sorry, and mean it", "Make it right"],
    quiz: [
      { q: "Sagana first said “It wasn't my fault!” Did that help?", options: ["Yes, a lot", "No, Sam still felt sad"], answer: 1, why: "Blaming something else doesn't fix the hurt. Owning up does." },
      { q: "What is step two of a real sorry?", options: ["Say what you did", "Run away", "Say it really fast"], answer: 0, why: "Saying what you did shows you understand what happened." },
      { q: "How did Sagana make it right?", options: ["She hid the drawing", "She offered to help draw a new one", "She laughed"], answer: 1, why: "Making it right means doing something to help fix the problem." },
    ],
    tryIt: "Think of a time someone said sorry to you. Which of the four steps did they do?",
  },
  {
    id: "teeth", title: "Brush Like a Champ", skill: "Health", emoji: "🪥", color: "bg-ocean-600", duration: 58,
    blurb: "Sleepy Sam wants to skip brushing. Then he learns what sugar bugs get up to at night!",
    steps: ["A pea-sized blob of toothpaste", "Small circles on every tooth", "Brush for 2 minutes", "Brush your tongue, then spit"],
    quiz: [
      { q: "How much toothpaste do you need?", options: ["A blob the size of a pea", "The whole brush", "None at all"], answer: 0, why: "A pea-sized blob is plenty." },
      { q: "How long should you brush?", options: ["10 seconds", "2 minutes", "1 hour"], answer: 1, why: "Two minutes gives you time to clean every tooth." },
      { q: "When should you brush?", options: ["Only on birthdays", "Every morning and every night before bed", "Only when teeth hurt"], answer: 1, why: "Brushing twice a day keeps sticky plaque away." },
    ],
    tryIt: "Tonight, brush for two whole minutes: play a song and keep going until it ends.",
  },
];

export const getCartoon = (id: string | null | undefined) => CARTOONS.find((c) => c.id === id);

const WATCHED = "avianaa-watched-v1";

/** Which cartoons this device has watched to the end (kept on the device only). */
export function readWatched(): string[] {
  try { const v = JSON.parse(localStorage.getItem(WATCHED) ?? "[]"); return Array.isArray(v) ? v.filter((x) => typeof x === "string") : []; } catch { return []; }
}

export function markWatched(id: string): string[] {
  const next = Array.from(new Set([...readWatched(), id]));
  try { localStorage.setItem(WATCHED, JSON.stringify(next)); } catch { /* private mode */ }
  return next;
}

export const formatDuration = (s: number) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, "0")}`;
