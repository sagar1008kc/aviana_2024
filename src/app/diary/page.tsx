"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { MOODS, REFLECTION_PROMPTS, getTemplate, searchDiary } from "@/content/diary";
import { listDiaryEntries } from "@/lib/db";
import { localDateKey, monthGrid, prettyDate } from "@/lib/dates";
import { Quizzy } from "@/components/Brand";
import { Icon } from "@/components/Icon";
import { EmptyState, ErrorNote, Loading, PageTitle, useAsync } from "@/components/ui";

export default function DiaryPage() {
  const { data: entries, loading, error } = useAsync(listDiaryEntries, []);
  const [view, setView] = useState<"list" | "calendar">("list");
  const [query, setQuery] = useState("");
  const today = localDateKey();
  const [month, setMonth] = useState(() => { const d = new Date(); return { y: d.getFullYear(), m: d.getMonth() }; });
  const prompt = useMemo(() => REFLECTION_PROMPTS[new Date().getDate() % REFLECTION_PROMPTS.length], []);

  if (loading) return <Loading />;
  if (error || !entries) return <ErrorNote error={error} />;
  const results = searchDiary(entries, query, "all");
  const byDate = new Map<string, number>();
  entries.forEach((e) => byDate.set(e.date, (byDate.get(e.date) ?? 0) + 1));
  const todays = entries.filter((e) => e.date === today);

  return (
    <div className="space-y-6">
      <PageTitle eyebrow="My Diary" title="Daily life & learning journal">
        Your private place to write. It stays on this device.
      </PageTitle>

      <section className="card grid gap-5 bg-berry-50 p-5 sm:grid-cols-[auto,1fr] sm:items-center sm:p-6">
        <Quizzy mood="calm" size={96} className="mx-auto" />
        <div>
          <p className="eyebrow">{prettyDate(today)}</p>
          <h2 className="text-2xl font-bold">{todays.length ? "You wrote today — want to add more?" : "What happened today?"}</h2>
          <p className="mt-1 text-ink-soft">Idea for today: <em>{prompt}</em></p>
          <div className="mt-3 flex flex-wrap gap-2">
            {todays[0] && <Link className="btn btn-ghost btn-sm" href={`/diary/entry/?id=${todays[0].id}`}>Read today&apos;s page</Link>}
            <Link href={`/diary/entry/?new=1&template=daily&date=${today}&prompt=${encodeURIComponent(prompt)}`} className="btn btn-primary btn-sm"><Icon name="pencil" size={18} /> Write today</Link>
          </div>
        </div>
      </section>

      <section aria-labelledby="entries-h" className="space-y-4">
        <div className="flex flex-wrap items-center gap-3">
          <h2 id="entries-h" className="mr-auto text-2xl font-bold">My entries</h2>
          <div role="tablist" aria-label="Diary view" className="flex rounded-2xl border-2 border-ink bg-white p-1">
            {(["list", "calendar"] as const).map((v) => (
              <button key={v} role="tab" aria-selected={view === v} onClick={() => setView(v)} className={`flex min-h-11 items-center gap-1 rounded-xl px-3 py-2 text-sm font-extrabold ${view === v ? "bg-sky-200 text-sky-700" : ""}`}>
                <Icon name={v === "list" ? "list" : "calendar"} size={16} />{v === "list" ? "List" : "Calendar"}
              </button>
            ))}
          </div>
        </div>

        {view === "list" ? (
          <>
            <div className="flex flex-col gap-3 sm:flex-row">
              <label className="relative flex-1">
                <span className="sr-only">Search diary</span>
                <Icon name="search" className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-ink-mute" size={20} />
                <input type="search" className="field pl-12" placeholder="Search your entries…" value={query} onChange={(e) => setQuery(e.target.value)} />
              </label>
            </div>
            {entries.length === 0 ? (
              <EmptyState icon="diary" title="Your diary is waiting">Start with today&apos;s entry above — even one sentence is a great start.</EmptyState>
            ) : results.length === 0 ? (
              <EmptyState icon="search" title="No entries match">Try a different word.</EmptyState>
            ) : (
              <ul className="grid gap-3 sm:grid-cols-2">
                {results.map((e) => {
                  const t = getTemplate(e.templateId);
                  const mood = MOODS.find((m) => m.id === e.mood);
                  const preview = Object.values(e.fields).find((v) => v.trim()) ?? e.freeWrite ?? "";
                  return (
                    <li key={e.id}>
                      <Link href={`/diary/entry/?id=${e.id}`} className="card-flat flex h-full gap-3 p-4 hover:border-ink">
                        <span className="text-3xl" aria-hidden="true">{mood?.emoji ?? t.emoji}</span>
                        <span className="min-w-0 flex-1">
                          <span className="block font-display text-lg font-semibold">{prettyDate(e.date, { weekday: "short", month: "short", day: "numeric", year: "numeric" })}</span>
                          <span className="block text-sm font-bold text-ink-mute">{t.name}{mood ? ` · ${mood.label}` : ""}</span>
                          {preview && <span className="mt-1 line-clamp-2 block text-ink-soft">{preview}</span>}
                        </span>
                        {e.stickers.length > 0 && <span aria-hidden="true" className="text-xl">{e.stickers.slice(0, 3).join("")}</span>}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </>
        ) : (
          <div className="card-flat p-4">
            <div className="mb-3 flex items-center justify-between">
              <button className="btn btn-ghost btn-sm" aria-label="Previous month" onClick={() => setMonth(({ y, m }) => (m === 0 ? { y: y - 1, m: 11 } : { y, m: m - 1 }))}><Icon name="arrowLeft" size={18} /></button>
              <h3 className="text-xl font-bold" aria-live="polite">{new Date(month.y, month.m).toLocaleDateString("en-US", { month: "long", year: "numeric" })}</h3>
              <button className="btn btn-ghost btn-sm" aria-label="Next month" onClick={() => setMonth(({ y, m }) => (m === 11 ? { y: y + 1, m: 0 } : { y, m: m + 1 }))}><Icon name="arrowRight" size={18} /></button>
            </div>
            <table className="w-full table-fixed text-center">
              <thead><tr>{["S", "M", "T", "W", "T", "F", "S"].map((d, i) => <th key={i} className="pb-2 text-sm font-extrabold text-ink-mute" scope="col">{d}</th>)}</tr></thead>
              <tbody>
                {monthGrid(month.y, month.m).map((week, wi) => (
                  <tr key={wi}>
                    {week.map((d, di) => {
                      if (!d) return <td key={di} />;
                      const n = byDate.get(d) ?? 0;
                      const first = entries.find((e) => e.date === d);
                      const href = first ? `/diary/entry/?id=${first.id}` : `/diary/entry/?new=1&template=daily&date=${d}`;
                      const future = d > today;
                      return (
                        <td key={di} className="p-0.5">
                          {future ? <span className="grid h-12 place-items-center rounded-xl text-ink-mute/50">{Number(d.slice(8))}</span> : (
                            <Link href={href} aria-label={`${prettyDate(d)}${n ? `, ${n} entr${n > 1 ? "ies" : "y"}` : ", no entry"}`} className={`relative grid h-12 place-items-center rounded-xl font-bold ${n ? "bg-berry-100 text-berry-700" : "hover:bg-paper"} ${d === today ? "ring-2 ring-grape-500" : ""}`}>
                              {Number(d.slice(8))}
                              {n > 0 && <span className="absolute bottom-1 h-1.5 w-1.5 rounded-full bg-berry-500" aria-hidden="true" />}
                            </Link>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
