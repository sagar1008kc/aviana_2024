"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect } from "react";
import { timer, track } from "@/lib/analytics";
import { GAMES, getGame } from "@/content/games";
import { Icon } from "@/components/Icon";
import { Loading } from "@/components/ui";

const loading = () => <Loading label="Loading game…" />;
const COMPONENTS: Record<string, React.ComponentType> = {
  chess: dynamic(() => import("./chess/Chess"), { loading, ssr: false }),
  "connect-four": dynamic(() => import("./ConnectFour"), { loading, ssr: false }),
  "picture-sudoku": dynamic(() => import("./PictureSudoku"), { loading, ssr: false }),
  "tic-tac-toe": dynamic(() => import("./TicTacToe"), { loading, ssr: false }),
  memory: dynamic(() => import("./MemoryGame"), { loading, ssr: false }),
  trivia: dynamic(() => import("./Trivia"), { loading, ssr: false }),
  hangman: dynamic(() => import("./Hangman"), { loading, ssr: false }),
  "puzzle-master": dynamic(() => import("./PuzzleMaster"), { loading, ssr: false }),
  "word-hint": dynamic(() => import("./WordHint"), { loading, ssr: false }),
};

export function GamePlayer({ slug }: { slug: string }) {
  const game = getGame(slug)!;
  const Game = COMPONENTS[slug];
  const i = GAMES.findIndex((g) => g.slug === slug);
  const next = i >= 0 ? GAMES[(i + 1) % GAMES.length] : null;

  // Anonymous counts: which game was opened and for how long (game id and time only).
  useEffect(() => {
    track("game_open", { game: slug });
    const stop = timer("game_time", { game: slug });
    const hide = () => { if (document.visibilityState === "hidden") stop(); };
    document.addEventListener("visibilitychange", hide);
    return () => { document.removeEventListener("visibilitychange", hide); stop(); };
  }, [slug]);

  return (
    <div className="space-y-5">
      <Link href="/games/" className="inline-flex min-h-11 items-center gap-1 font-bold text-ink-soft hover:text-ink"><Icon name="arrowLeft" size={20} /> All games</Link>
      <header className="flex items-center gap-4">
        <img src={game.image} alt="" width={72} height={72} className="h-16 w-16 shrink-0 rounded-2xl border-2 border-ink object-cover sm:h-20 sm:w-20" />
        <div className="min-w-0">
          <p className="eyebrow">{`Avianaa games · ${game.tag}`}</p>
          <h1 className="text-balance text-3xl font-bold sm:text-4xl">{game.title}</h1>
          <p className="text-ink-soft">{game.blurb}</p>
        </div>
      </header>
      <section aria-label={`${game.title} game`} className={`rounded-blob border-2 border-ink bg-white shadow-pop ${game.wide ? "-mx-2 p-2 sm:mx-0 sm:p-4 lg:p-6" : "p-4 sm:p-6"}`}>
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
