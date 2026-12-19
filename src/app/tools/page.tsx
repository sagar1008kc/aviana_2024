import type { Metadata } from "next";
import Link from "next/link";
import { TOOLS } from "@/content/tools";
import { Icon } from "@/components/Icon";
import { PageTitle } from "@/components/ui";

export const metadata: Metadata = { title: "Tools", description: "Handy tools for kids: calculator, timer and stopwatch, times tables, unit converter and Story Spinner for creative writing." };

export default function ToolsPage() {
  return (
    <div className="space-y-6">
      <PageTitle eyebrow="Avianaa tools" title="Handy tools">
        <p>Helpers for homework, games and everyday questions.</p>
      </PageTitle>
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {TOOLS.map((t) => (
          <li key={t.slug}>
            <Link href={`/tools/${t.slug}/`} className="card flex h-full items-center gap-4 p-4 hover:bg-paper">
              <span className={`grid h-16 w-16 shrink-0 place-items-center rounded-2xl border-2 border-ink text-4xl ${t.color}`} aria-hidden="true">{t.emoji}</span>
              <span className="min-w-0 flex-1">
                <span className="block font-display text-xl font-semibold leading-tight">{t.title}</span>
                <span className="text-sm text-ink-soft">{t.blurb}</span>
              </span>
              <Icon name="arrowRight" className="shrink-0 text-ink-mute" />
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
