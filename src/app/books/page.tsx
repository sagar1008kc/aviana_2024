import type { Metadata } from "next";
import { BOOKS, YOUTUBE_URL } from "@/content/books";
import { Icon } from "@/components/Icon";
import { PageTitle } from "@/components/ui";

export const metadata: Metadata = { title: "Books", description: "Aviana Creation books for kids and families: affirmations, coloring and stories." };

export default function BooksPage() {
  return (
    <div className="space-y-8">
      <PageTitle eyebrow="Aviana Creation" title="Books for kids and families">
        <p>Inspiring books to read, color and share together.</p>
      </PageTitle>

      <p className="flex items-start gap-3 rounded-2xl border-2 border-sky-600 bg-sky-50 p-4 text-sm sm:text-base" role="note">
        <Icon name="info" className="mt-0.5 shrink-0 text-sky-700" />
        <span><strong>Kids: ask a grown-up first.</strong> The buttons below open Amazon or YouTube in a new tab.</span>
      </p>

      <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {BOOKS.map((b) => (
          <li key={b.title} className="card flex flex-col overflow-hidden">
            <img src={b.image} alt={`Cover of ${b.title}`} width={720} height={900} loading="lazy" className="aspect-[4/5] w-full border-b-2 border-ink bg-paper-deep object-cover" />
            <div className="flex flex-1 flex-col gap-2 p-4">
              <h2 className="text-2xl font-bold leading-tight">{b.title}</h2>
              <p className="flex-1 text-ink-soft">{b.blurb}</p>
              <a href={b.link} target="_blank" rel="noopener noreferrer" className="btn btn-sun mt-2">Buy on Amazon <Icon name="arrowRight" size={18} /><span className="sr-only"> (opens in a new tab)</span></a>
            </div>
          </li>
        ))}
        <li className="flex flex-col items-center justify-center gap-3 rounded-blob border-2 border-dashed border-ink/25 p-8 text-center">
          <span className="text-5xl" aria-hidden="true">📚</span>
          <h2 className="text-2xl font-bold">More books coming soon</h2>
          <p className="text-ink-soft">New stories from Aviana Creation are on the way.</p>
        </li>
      </ul>

      <section className="card flex flex-col items-start gap-3 bg-coral-50 p-5 sm:flex-row sm:items-center" aria-labelledby="yt-h">
        <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl border-2 border-ink bg-[#E62117] text-white"><Icon name="play" /></span>
        <div className="flex-1">
          <h2 id="yt-h" className="text-2xl font-bold">Watch Aviana Creation</h2>
          <p className="text-ink-soft">Fun videos for kids on our YouTube channel.</p>
        </div>
        <a href={YOUTUBE_URL} target="_blank" rel="noopener noreferrer" className="btn btn-ghost">Watch on YouTube <Icon name="arrowRight" size={18} /><span className="sr-only"> (opens in a new tab)</span></a>
      </section>
    </div>
  );
}
