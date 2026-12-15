"use client";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { DIARY_TEMPLATES, MOODS, STICKERS, SUBJECT_TAGS, entryHasContent, getTemplate, newDiaryEntry } from "@/content/diary";
import { deleteDiaryEntry, getDiaryEntry, putDiaryEntry } from "@/lib/db";
import { isValidDateKey, localDateKey, prettyDate } from "@/lib/dates";
import type { DiaryEntry } from "@/lib/types";
import { DrawingPad } from "@/components/DrawingPad";
import { Icon } from "@/components/Icon";
import { Dialog, ErrorNote, Loading } from "@/components/ui";

function Editor() {
  const params = useSearchParams();
  const router = useRouter();
  const id = params.get("id");
  const [entry, setEntry] = useState<DiaryEntry | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState<"idle" | "saving" | "saved">("idle");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [showDrawing, setShowDrawing] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const latest = useRef<DiaryEntry | null>(null);
  const prompt = params.get("prompt");

  useEffect(() => {
    if (id) {
      // After the first autosave we switch the URL to ?id=…; keep the in-memory entry.
      if (latest.current?.id === id) return;
      getDiaryEntry(id).then((e) => {
        if (!e) setError("We couldn't find that diary entry on this device.");
        else { latest.current = e; setEntry(e); setShowDrawing(!!e.drawing); }
      }, (e) => setError(String(e)));
    } else {
      const date = params.get("date") ?? "";
      const e = newDiaryEntry(params.get("template") ?? "daily", isValidDateKey(date) && date <= localDateKey() ? date : localDateKey(), Date.now());
      latest.current = e;
      setEntry(e);
    }
  }, [id, params]);

  const save = useCallback(async (e: DiaryEntry) => {
    if (!entryHasContent(e)) return;
    setSaved("saving");
    await putDiaryEntry(e);
    setSaved("saved");
    if (!id) router.replace(`/diary/entry/?id=${e.id}`, { scroll: false });
  }, [id, router]);

  const update = (patch: Partial<DiaryEntry>) => {
    setEntry((prev) => {
      if (!prev) return prev;
      const next = { ...prev, ...patch, updatedAt: Date.now() };
      latest.current = next;
      if (timer.current) clearTimeout(timer.current);
      setSaved("saving");
      timer.current = setTimeout(() => void save(next), 500);
      return next;
    });
  };

  // Flush pending edits when leaving.
  useEffect(() => () => { if (timer.current && latest.current) { clearTimeout(timer.current); if (entryHasContent(latest.current)) void putDiaryEntry(latest.current); } }, []);

  if (error) return <ErrorNote error={new Error(error)} />;
  if (!entry) return <Loading />;
  const t = getTemplate(entry.templateId);
  const toggle = (list: string[], v: string, max = 99) => (list.includes(v) ? list.filter((x) => x !== v) : list.length < max ? [...list, v] : list);

  return (
    <article className="mx-auto max-w-3xl space-y-5">
      <div className="no-print flex flex-wrap items-center gap-2">
        <Link href="/diary/" className="mr-auto inline-flex min-h-11 items-center gap-1 font-bold text-ink-soft hover:text-ink"><Icon name="arrowLeft" size={18} /> My Diary</Link>
        <span className="text-sm font-bold text-ink-mute" role="status" aria-live="polite">{saved === "saving" ? "Saving…" : saved === "saved" ? "✓ Saved on this device" : entryHasContent(entry) ? "" : "Start writing — it saves automatically"}</span>
        <button className="btn btn-ghost btn-sm" onClick={() => window.print()}><Icon name="print" size={18} /> Print</button>
        {id && <button className="btn btn-ghost btn-sm" onClick={() => setConfirmDelete(true)} aria-label="Delete entry"><Icon name="trash" size={18} /></button>}
      </div>

      <header className="card print-plain flex flex-wrap items-center gap-4 bg-berry-50 p-5">
        <span className="text-5xl" aria-hidden="true">{t.emoji}</span>
        <div className="flex-1">
          <h1 className="text-3xl font-bold">{t.name}</h1>
          <p className="font-bold text-ink-soft">{prettyDate(entry.date)}</p>
        </div>
        <label className="no-print text-sm font-bold">Date
          <input type="date" className="field mt-1 !py-2 text-base" value={entry.date} max={localDateKey()} onChange={(e) => isValidDateKey(e.target.value) && update({ date: e.target.value })} />
        </label>
      </header>

      {!id && !entryHasContent(entry) && (
        <div className="no-print flex flex-wrap gap-2" aria-label="Choose a template">
          {DIARY_TEMPLATES.map((x) => (
            <button key={x.id} className={`btn btn-sm ${x.id === entry.templateId ? "btn-primary" : "btn-ghost"}`} onClick={() => setEntry({ ...entry, templateId: x.id })} aria-pressed={x.id === entry.templateId}>{x.emoji} {x.name}</button>
          ))}
        </div>
      )}

      <section className="card-flat print-plain space-y-4 p-5" aria-label="Diary prompts">
        {t.fields.filter((f, i) => i < 4 || showAll || !!entry.fields[f.id]?.trim() || t.fields.length <= 5).map((f) => ({ f, i: t.fields.indexOf(f) })).map(({ f, i }) => (
          <label key={f.id} className="block">
            <span className="mb-1 flex items-center gap-2 font-display text-lg font-semibold"><span className="grid h-7 w-7 place-items-center rounded-full bg-berry-100 text-sm text-berry-700">{i + 1}</span>{f.label}</span>
            <textarea rows={2} className="field resize-y text-base" placeholder={f.placeholder} value={entry.fields[f.id] ?? ""} onChange={(e) => update({ fields: { ...entry.fields, [f.id]: e.target.value } })} />
          </label>
        ))}
        {!showAll && t.fields.length > 5 && t.fields.slice(4).some((f) => !entry.fields[f.id]?.trim()) && (
          <button type="button" className="btn btn-ghost btn-sm no-print" onClick={() => setShowAll(true)}><Icon name="plus" size={18} /> Show {t.fields.slice(4).filter((f) => !entry.fields[f.id]?.trim()).length} more prompts</button>
        )}
      </section>

      <section className="card-flat print-plain p-5" aria-labelledby="mood-h">
        <h2 id="mood-h" className="mb-3 font-display text-xl font-semibold">{t.id === "daily" ? `${t.fields.length + 1}. ` : ""}My mood today</h2>
        <div role="radiogroup" aria-labelledby="mood-h" className="grid grid-cols-4 gap-2 sm:grid-cols-8">
          {MOODS.map((m) => (
            <button key={m.id} role="radio" aria-checked={entry.mood === m.id} onClick={() => update({ mood: entry.mood === m.id ? undefined : m.id })}
              className={`flex flex-col items-center gap-1 rounded-2xl border-2 p-2 ${entry.mood === m.id ? "border-ink bg-sun-100 shadow-pop-sm" : "border-ink/10 bg-white"}`}>
              <span className="text-3xl" aria-hidden="true">{m.emoji}</span><span className="text-xs font-extrabold">{m.label}</span>
            </button>
          ))}
        </div>
      </section>

      <section className="card-flat print-plain p-5">
        <label className="block">
          <span className="mb-1 block font-display text-xl font-semibold">Free writing</span>
          {prompt && <span className="mb-2 block text-ink-soft">Idea: <em>{prompt}</em></span>}
          <textarea rows={5} className="field text-base" placeholder="Write anything you like…" value={entry.freeWrite} onChange={(e) => update({ freeWrite: e.target.value })} />
        </label>
      </section>

      <section className="card-flat print-plain space-y-4 p-5" aria-label="Decorate">
        <div>
          <h2 className="mb-2 font-display text-xl font-semibold">Subject tags</h2>
          <div className="flex flex-wrap gap-2">
            {SUBJECT_TAGS.map((tag) => (
              <button key={tag} aria-pressed={entry.tags.includes(tag)} onClick={() => update({ tags: toggle(entry.tags, tag) })}
                className={`min-h-11 rounded-full border-2 px-3 py-1.5 text-sm font-extrabold ${entry.tags.includes(tag) ? "border-ink bg-grape-500 text-white" : "border-ink/15 bg-white"}`}>{tag}</button>
            ))}
          </div>
        </div>
        <div>
          <h2 className="mb-2 font-display text-xl font-semibold">Stickers <span className="text-sm text-ink-mute">(up to 8)</span></h2>
          <div className="flex flex-wrap gap-1.5">
            {STICKERS.map((s) => (
              <button key={s} aria-pressed={entry.stickers.includes(s)} aria-label={`Sticker ${s}`} onClick={() => update({ stickers: toggle(entry.stickers, s, 8) })}
                className={`grid h-12 w-12 place-items-center rounded-2xl border-2 text-2xl ${entry.stickers.includes(s) ? "border-ink bg-sun-100 shadow-pop-sm" : "border-ink/10 bg-white"}`}>{s}</button>
            ))}
          </div>
          {entry.stickers.length > 0 && <p className="mt-3 text-4xl tracking-widest" aria-label="Chosen stickers">{entry.stickers.join("")}</p>}
        </div>
      </section>

      <section className="card-flat print-plain p-5">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-display text-xl font-semibold">Drawing</h2>
          {!showDrawing && <button className="btn btn-ghost btn-sm no-print" onClick={() => setShowDrawing(true)}><Icon name="pencil" size={18} /> Add a drawing</button>}
        </div>
        {showDrawing && <div className="no-print"><DrawingPad value={entry.drawing} onChange={(d) => update({ drawing: d })} /></div>}
        {entry.drawing && <img src={entry.drawing} alt="My drawing" className="print-only w-full rounded-xl border" />}
      </section>

      <Dialog open={confirmDelete} onClose={() => setConfirmDelete(false)} title="Delete this entry?" labelledBy="del-title">
        <p className="text-lg">This removes the entry from this device. It can&apos;t be undone unless you have a backup.</p>
        <div className="mt-5 flex justify-end gap-2">
          <button className="btn btn-ghost" onClick={() => setConfirmDelete(false)}>Keep it</button>
          <button className="btn btn-danger" onClick={async () => { if (timer.current) clearTimeout(timer.current); latest.current = null; await deleteDiaryEntry(entry.id); router.push("/diary/"); }}>Delete</button>
        </div>
      </Dialog>
    </article>
  );
}

export default function Page() {
  return <Suspense fallback={<Loading />}><Editor /></Suspense>;
}
