/** Avianaa mini games: original, mobile-first and kid-friendly. Everything runs in the browser. */
export interface GameInfo {
  slug: string;
  title: string;
  blurb: string;
  image: string;
  /** Short tag shown on the tile. */
  tag: string;
  /** Tile colour. */
  color: string;
  /** Uses the whole page width (big boards). */
  wide?: boolean;
  /** Shown as a big banner at the top of the games page. */
  featured?: boolean;
}

export const GAMES: GameInfo[] = [
  { slug: "chess", title: "Chess", blurb: "Beat Robo the computer on a real wooden board. Easy, medium or hard: can you win?", image: "/images/games/chess.webp", tag: "Strategy", color: "bg-sun-100", wide: true, featured: true },
  { slug: "connect-four", title: "Connect Four", blurb: "Drop discs and get four in a row before the computer.", image: "/images/games/connect-four.webp", tag: "Strategy", color: "bg-ocean-100" },
  { slug: "picture-sudoku", title: "Picture Sudoku", blurb: "Fill the grid so every row, column and box has each picture once.", image: "/images/games/picture-sudoku.webp", tag: "Logic", color: "bg-mint-100" },
  { slug: "tic-tac-toe", title: "Tic-Tac-Toe", blurb: "Beat the computer: get three O's in a row.", image: "/images/games/tic-tac-toe.webp", tag: "Strategy", color: "bg-grape-100" },
  { slug: "memory", title: "Memory Match", blurb: "Flip the cards and find every animal pair.", image: "/images/games/memory.webp", tag: "Memory", color: "bg-sky-100" },
  { slug: "trivia", title: "Trivia", blurb: "10 quiz questions. How many can you get?", image: "/images/games/trivia.webp", tag: "Quiz", color: "bg-sun-100" },
  { slug: "hangman", title: "Hangman", blurb: "Guess the secret word one letter at a time.", image: "/images/games/hangman.webp", tag: "Words", color: "bg-mint-100" },
  { slug: "puzzle-master", title: "Puzzle Master", blurb: "Number puzzles that get harder as you win.", image: "/images/games/puzzle-master.webp", tag: "Math", color: "bg-ocean-100" },
  { slug: "word-hint", title: "Word Hint", blurb: "Read the clues and guess the word.", image: "/images/games/word-hint.webp", tag: "Words", color: "bg-berry-100" },
];

export const getGame = (slug: string) => GAMES.find((g) => g.slug === slug);
