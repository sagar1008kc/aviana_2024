"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { TOOLS, getTool } from "@/content/tools";
import { Icon } from "@/components/Icon";
import { Loading } from "@/components/ui";

const loading = () => <Loading label="Loading tool…" />;
const COMPONENTS: Record<string, React.ComponentType> = {
  calculator: dynamic(() => import("./Calculator"), { loading, ssr: false }),
  timer: dynamic(() => import("./Timer"), { loading, ssr: false }),
  "times-tables": dynamic(() => import("./TimesTables"), { loading, ssr: false }),
  converter: dynamic(() => import("./Converter"), { loading, ssr: false }),
  "story-spinner": dynamic(() => import("./StorySpinner"), { loading, ssr: false }),
};

export function ToolPlayer({ slug }: { slug: string }) {
  const tool = getTool(slug)!;
  const Tool = COMPONENTS[slug];
  return (
    <div className="space-y-5">
      <Link href="/tools/" className="inline-flex min-h-11 items-center gap-1 font-bold text-ink-soft hover:text-ink"><Icon name="arrowLeft" size={20} /> All tools</Link>
      <header className="flex items-center gap-4">
        <span className={`grid h-16 w-16 shrink-0 place-items-center rounded-2xl border-2 border-ink text-4xl ${tool.color}`} aria-hidden="true">{tool.emoji}</span>
        <div className="min-w-0">
          <p className="eyebrow">Avianaa tools</p>
          <h1 className="text-balance text-3xl font-bold sm:text-4xl">{tool.title}</h1>
          <p className="text-ink-soft">{tool.blurb}</p>
        </div>
      </header>
      <section aria-label={tool.title} className="rounded-blob border-2 border-ink bg-white p-4 shadow-pop sm:p-6"><Tool /></section>
      <nav aria-label="Other tools" className="flex flex-wrap gap-2">
        {TOOLS.filter((t) => t.slug !== slug).map((t) => (
          <Link key={t.slug} href={`/tools/${t.slug}/`} className="chip min-h-11 gap-1.5 !px-3 hover:bg-paper"><span aria-hidden="true">{t.emoji}</span>{t.title}</Link>
        ))}
      </nav>
    </div>
  );
}
