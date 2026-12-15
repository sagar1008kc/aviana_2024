"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { GAMES, getGame } from "@/content/games";
import { Icon } from "@/components/Icon";
import { Loading } from "@/components/ui";

const loading = () => <Loading label="Loading game…" />;
const COMPONENTS: Record<string, React.ComponentType> = {
  "tic-tac-toe": dynamic(() => import("./TicTacToe"), { loading, ssr: false }),
  memory: dynamic(() => import("./MemoryGame"), { loading, ssr: false }),
  trivia: dynamic(() => import("./Trivia"), { loading, ssr: false }),
  emoji: dynamic(() => import("./EmojiGame"), { loading, ssr: false }),
  hangman: dynamic(() => import("./Hangman"), { loading, ssr: false }),
  "puzzle-master": dynamic(() => import("./PuzzleMaster"), { loading, ssr: false }),
  "word-hint": dynamic(() => import("./WordHint"), { loading, ssr: false }),
  spinner: dynamic(() => import("./SpinnerGame"), { loading, ssr: false }),
  "rock-paper-scissors": dynamic(() => import("./RockPaperScissors"), { loading, ssr: false }),
  calculator: dynamic(() => import("./Calculator"), { loading, ssr: false }),
  survey: dynamic(() => import("./Survey"), { loading, ssr: false }),
};

export function GamePlayer({ slug }: { slug: string }) {
  const game = getGame(slug)!;
  const Game = COMPONENTS[slug];
  const kidGames = GAMES.filter((g) => !g.grownUps);
  const i = kidGames.findIndex((g) => g.slug === slug);
  const next = i >= 0 ? kidGames[(i + 1) % kidGames.length] : null;

  return (
    <div className="space-y-5">
      <Link href="/games/" className="inline-flex min-h-11 items-center gap-1 font-bold text-ink-soft hover:text-ink"><Icon name="arrowLeft" size={20} /> All games</Link>
      <header className="flex items-center gap-4">
        <img src={game.image} alt="" width={72} height={72} className="h-16 w-16 shrink-0 rounded-2xl border-2 border-ink object-cover sm:h-20 sm:w-20" />
        <div className="min-w-0">
          <p className="eyebrow">{game.grownUps ? "For grown-ups" : `Avianaa games · ${game.tag}`}</p>
          <h1 className="text-balance text-3xl font-bold sm:text-4xl">{game.title}</h1>
          <p className="text-ink-soft">{game.blurb}</p>
        </div>
      </header>
      <section aria-label={`${game.title} game`} className="rounded-blob border-2 border-ink bg-white p-4 shadow-pop sm:p-6">
        <Game />
      </section>
      {next && (
        <Link href={`/games/${next.slug}/`} className="card flex items-center gap-3 p-3 hover:bg-paper">
          <img src={next.image} alt="" width={48} height={48} className="h-12 w-12 rounded-xl object-cover" />
          <span className="flex-1"><span className="block text-sm font-bold text-ink-mute">Next game</span><span className="font-display text-lg font-semibold">{next.title}</span></span>
          <Icon name="arrowRight" />
        </Link>
      )}
    </div>
  );
}
