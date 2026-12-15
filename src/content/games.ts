/**
 * Avianaa mini games: the games from the original avianaa.com site, rebuilt to
 * be mobile-first and kid-friendly. Everything runs in the browser and nothing
 * is sent anywhere, except Trivia, which asks the free Open Trivia Database for
 * questions (with built-in questions when it can't be reached).
 */
export interface GameInfo {
  slug: string;
  title: string;
  blurb: string;
  image: string;
  /** Short tag shown on the tile. */
  tag: string;
  /** Tile colour. */
  color: string;
  /** Games meant for grown-ups rather than kids. */
  grownUps?: boolean;
}

export const GAMES: GameInfo[] = [
  { slug: "tic-tac-toe", title: "Tic-Tac-Toe", blurb: "Beat the computer: get three O's in a row.", image: "/images/games/tic-tac-toe.webp", tag: "Strategy", color: "bg-grape-100" },
  { slug: "memory", title: "Memory Match", blurb: "Flip the cards and find every animal pair.", image: "/images/games/memory.webp", tag: "Memory", color: "bg-sky-100" },
  { slug: "trivia", title: "Trivia", blurb: "10 quiz questions. How many can you get?", image: "/images/games/trivia.webp", tag: "Quiz", color: "bg-sun-100" },
  { slug: "emoji", title: "Emoji Game", blurb: "Tap emojis to find the hidden points.", image: "/images/games/emoji.webp", tag: "Quick play", color: "bg-coral-100" },
  { slug: "hangman", title: "Hangman", blurb: "Guess the secret word one letter at a time.", image: "/images/games/hangman.webp", tag: "Words", color: "bg-mint-100" },
  { slug: "puzzle-master", title: "Puzzle Master", blurb: "Number puzzles that get harder as you win.", image: "/images/games/puzzle-master.webp", tag: "Math", color: "bg-ocean-100" },
  { slug: "word-hint", title: "Word Hint", blurb: "Read the clues and guess the word.", image: "/images/games/word-hint.webp", tag: "Words", color: "bg-berry-100" },
  { slug: "spinner", title: "Emoji Spinner", blurb: "Spin, stop and try to land on diamonds.", image: "/images/games/spinner.webp", tag: "Luck", color: "bg-amber-100" },
  { slug: "rock-paper-scissors", title: "Rock, Paper, Scissors", blurb: "Pick one and see if you beat the computer.", image: "/images/games/rock-paper-scissors.webp", tag: "Quick play", color: "bg-leaf-100" },
  { slug: "calculator", title: "Calculator", blurb: "A handy calculator for quick sums.", image: "/images/games/calculator.webp", tag: "Tool", color: "bg-slate-100" },
  { slug: "survey", title: "Coding Survey", blurb: "A short survey about programming, for grown-ups.", image: "/images/games/survey.webp", tag: "Grown-ups", color: "bg-slate-100", grownUps: true },
];

export const getGame = (slug: string) => GAMES.find((g) => g.slug === slug);
