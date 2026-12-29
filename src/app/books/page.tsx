import type { Metadata } from "next";
import Link from "next/link";
import { BOOKS, YOUTUBE_URL } from "@/content/books";
import { Icon } from "@/components/Icon";
import { PageTitle } from "@/components/ui";
import { Bluebird } from "@/components/Brand";

export const metadata: Metadata = { title: "Books", description: "Aviana Creation Kids Series books for kids and families: stories, affirmations and coloring." };

export default function BooksPage() {
  return (
    <div className="space-y-8">
      <PageTitle eyebrow={<span className="inline-flex items-center gap-2"><Bluebird size={30} /> Aviana Creation Kids Series</span>} title="Books for kids and families">
        <p>Inspiring books to read, color and share together.</p>
      </PageTitle>

      <p className="flex items-start gap-3 rounded-2xl border-2 border-sky-600 bg-sky-50 p-4 text-sm sm:text-base" role="note">
        <Icon name="info" className="mt-0.5 shrink-0 text-sky-700" />
        <span><strong>Kids: ask a grown-up first.</strong> The buttons below open Amazon or YouTube in a new tab.</span>
      </p>

      <ul className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-3">
        {BOOKS.map((b) => (
          <li key={b.title} className="card flex flex-col overflow-hidden">
            <div className="relative border-b-2 border-ink bg-sky-50 p-2 sm:p-4">
              <img src={b.image} alt={`Cover of ${b.title}`} width={720} height={1080} loading="lazy" className="mx-auto aspect-[2/3] w-full max-w-64 rounded-lg object-contain drop-shadow-md" />
              {b.badge && <span className={`absolute left-2 top-2 rounded-full border-2 border-ink px-2 py-0.5 font-display text-xs font-semibold sm:left-3 sm:top-3 sm:px-3 sm:py-1 sm:text-sm ${b.link ? "bg-sun-500 text-ink" : "bg-white text-ink"}`}>{b.badge}</span>}
            </div>
            <div className="flex flex-1 flex-col gap-2 p-3 sm:p-4">
              <h2 className="text-lg font-bold leading-tight sm:text-2xl">{b.title}</h2>
              <p className="flex-1 text-sm text-ink-soft sm:text-base">{b.blurb}</p>
              {b.link
                ? <a href={b.link} target="_blank" rel="noopener noreferrer" className="btn btn-sun mt-2 max-sm:!min-h-11 max-sm:!px-2 max-sm:!text-base" data-umami-event="book_click" data-umami-event-book={b.title}>Check it out <Icon name="arrowRight" size={18} /><span className="sr-only"> on Amazon (opens in a new tab)</span></a>
                : <p className="mt-2 rounded-2xl border-2 border-dashed border-ink/25 px-2 py-2 text-center font-display text-base font-semibold text-ink-soft sm:px-4 sm:py-3 sm:text-lg">Coming soon</p>}
              {b.related && <Link href={b.related.href} className="btn btn-ghost btn-sm">{b.related.label} <Icon name="arrowRight" size={18} /></Link>}
            </div>
          </li>
        ))}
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
