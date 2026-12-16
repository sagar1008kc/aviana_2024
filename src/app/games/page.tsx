import type { Metadata } from "next";
import Link from "next/link";
import { GAMES } from "@/content/games";
import { PageTitle } from "@/components/ui";
import { RateGames, TodayLine } from "./extras";

export const metadata: Metadata = { title: "Games", description: "Mini games for kids: Connect Four, Picture Sudoku, Tic-Tac-Toe, Memory Match, Trivia, Hangman and more." };

export default function GamesPage() {
  const kids = GAMES;
  return (
    <div className="space-y-8">
      <PageTitle eyebrow="Avianaa games" title="Ready to play?">
        <p>Pick a game and dive in. Have fun!</p>
        <TodayLine />
      </PageTitle>

      <section aria-labelledby="kids-h">
        <h2 id="kids-h" className="sr-only">Games</h2>
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
          {kids.map((g) => (
            <li key={g.slug}>
              <Link href={`/games/${g.slug}/`} className="card group flex h-full flex-col overflow-hidden hover:bg-paper">
                <span className={`block aspect-[4/3] overflow-hidden border-b-2 border-ink ${g.color}`}>
                  <img src={g.image} alt="" width={320} height={320} loading="lazy" className="h-full w-full object-cover transition-transform group-hover:scale-105" />
                </span>
                <span className="flex flex-1 flex-col gap-0.5 p-3">
                  <span className="text-xs font-bold uppercase tracking-wide text-ink-mute">{g.tag}</span>
                  <span className="font-display text-lg font-semibold leading-tight sm:text-xl">{g.title}</span>
                  <span className="text-sm text-ink-soft">{g.blurb}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <RateGames />
    </div>
  );
}
