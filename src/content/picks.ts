/** "Today's pick": one activity a day, the same for everyone on that date, so the home page feels fresh. */
export interface Pick {
  title: string;
  line: string;
  href: string;
  emoji: string;
  /** Little Learners is a separate app: open it with a full page load. */
  external?: boolean;
}

export const PICKS: Pick[] = [
  { title: "Beat Robo at Chess", line: "Can you checkmate the computer on Easy?", href: "/games/chess/", emoji: "♟️" },
  { title: "Solve a Clue Club case", line: "Spot the clue and catch the culprit.", href: "/little-learners/", emoji: "🔍", external: true },
  { title: "Watch a Brave Heart story", line: "You choose what happens next.", href: "/little-learners/", emoji: "🎭", external: true },
  { title: "Watch a life skill cartoon", line: "Sam, Sagana and Quizzy learn something new.", href: "/powers/", emoji: "🎬" },
  { title: "Brain Gym workout", line: "Three quick puzzles to wake up your brain.", href: "/brain-gym/", emoji: "🧠" },
  { title: "Write a story", line: "Spin a hero, a place and a problem.", href: "/tools/story-spinner/", emoji: "📝" },
  { title: "Connect Four", line: "Get four in a row before the computer.", href: "/games/connect-four/", emoji: "🔴" },
  { title: "Play a Superpower", line: "Practise being brave, calm and kind.", href: "/powers/", emoji: "🦸" },
  { title: "Picture Sudoku", line: "Every row and column needs one of each.", href: "/games/picture-sudoku/", emoji: "🧩" },
  { title: "Help friends in Magic Meadow", line: "Explore, make good choices, earn stars.", href: "/little-learners/", emoji: "🌈", external: true },
  { title: "Trivia time", line: "How many can you get right?", href: "/games/trivia/", emoji: "❓" },
  { title: "Learn something new", line: "A short lesson in the Learning Lab.", href: "/learn/", emoji: "💡" },
  { title: "Memory Match", line: "Flip the cards and find every animal pair.", href: "/games/memory/", emoji: "🃏" },
  { title: "Times tables", line: "Explore the 1–12 times tables.", href: "/tools/times-tables/", emoji: "✖️" },
  { title: "Puzzle Master", line: "Number puzzles that get harder as you win.", href: "/games/puzzle-master/", emoji: "🔢" },
];

/** Day number since 1 Jan 1970 in local time, so the pick changes at the child's midnight. */
export function todaysPick(now = new Date()): Pick {
  const day = Math.floor(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86_400_000);
  return PICKS[((day % PICKS.length) + PICKS.length) % PICKS.length];
}
