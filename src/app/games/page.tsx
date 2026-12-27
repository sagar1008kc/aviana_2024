import type { Metadata } from "next";
import Link from "next/link";
import { GAMES } from "@/content/games";
import { PageTitle } from "@/components/ui";
import { RateGames, TodayLine } from "./extras";

export const metadata: Metadata = { title: "Games", description: "Mini games for kids: Chess against the computer, Connect Four, Picture Sudoku, Tic-Tac-Toe, Memory Match, Trivia, Hangman and more." };

export default function GamesPage() {
  const featured = GAMES.filter((g) => g.featured);
  const kids = GAMES.filter((g) => !g.featured);
  return (
    <div className="space-y-8">
      <PageTitle eyebrow="Avianaa games" title="Ready to play?">
        <p>Pick a game and dive in. Have fun!</p>
        <TodayLine />
      </PageTitle>

      {featured.map((g) => (
        <Link key={g.slug} href={`/games/${g.slug}/`} className={`card group flex flex-col overflow-hidden hover:bg-paper sm:flex-row ${g.color}`}>
          <span className="block aspect-[16/9] overflow-hidden border-b-2 border-ink sm:aspect-auto sm:w-1/2 sm:border-b-0 sm:border-r-2 lg:w-[55%]">
            <img src={g.image} alt="" width={640} height={360} className="h-full w-full object-cover transition-transform group-hover:scale-105" />
          </span>
          <span className="flex flex-1 flex-col justify-center gap-2 p-5 sm:p-8">
            <span className="chip w-fit bg-white">New · {g.tag}</span>
            <span className="font-display text-3xl font-bold leading-tight sm:text-4xl">{g.title}</span>
            <span className="text-lg text-ink-soft">{g.blurb}</span>
            <span className="btn btn-primary mt-2 w-fit">Play {g.title}</span>
          </span>
        </Link>
      ))}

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
