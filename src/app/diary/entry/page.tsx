"use client";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { DIARY_TEMPLATES, MOODS, STICKERS, entryHasContent, getTemplate, newDiaryEntry } from "@/content/diary";
import { deleteDiaryEntry, getDiaryEntry, putDiaryEntry } from "@/lib/db";
import { isValidDateKey, localDateKey, prettyDate } from "@/lib/dates";
import type { DiaryEntry } from "@/lib/types";
import { Icon } from "@/components/Icon";
import { Dialog, ErrorNote, Loading } from "@/components/ui";

/** Diary entry: a clean read-only page (?id=…) or the editor (?id=…&edit=1, or ?new=1 for a new entry). */
function DiaryEntryPage() {
  const params = useSearchParams();
  // Read once on arrival. Switching between reading and editing then happens in this page,
  // with the address updated via the History API (instant; no page navigation).
  const [start] = useState(() => ({ id: params.get("id"), edit: params.get("edit") === "1", template: params.get("template"), date: params.get("date") }));
  const [isNew] = useState(!start.id);
  const [mode, setMode] = useState<"view" | "edit">(!start.id || start.edit ? "edit" : "view");
  const [entry, setEntry] = useState<DiaryEntry | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (start.id) {
      getDiaryEntry(start.id).then((e) => (e ? setEntry(e) : setError("We couldn't find that diary entry on this device.")), (e) => setError(String(e)));
    } else {
      const date = start.date ?? "";
      setEntry(newDiaryEntry(start.template ?? "daily", isValidDateKey(date) && date <= localDateKey() ? date : localDateKey(), Date.now()));
    }
  }, [start]);

  const show = (next: "view" | "edit", e: DiaryEntry) => {
    window.history.replaceState(null, "", `/diary/entry/?id=${e.id}${next === "edit" ? "&edit=1" : ""}`);
    setMode(next);
    window.scrollTo({ top: 0 });
  };

  if (error) return <ErrorNote error={new Error(error)} />;
  if (!entry) return <Loading />;
  return mode === "edit"
    ? <Editor key={`${entry.id}-${entry.updatedAt}`} initial={entry} isNew={isNew} onSaved={(e) => { setEntry(e); show("view", e); }} />
    : <EntryView entry={entry} onEdit={() => show("edit", entry)} />;
}

function EntryView({ entry, onEdit }: { entry: DiaryEntry; onEdit: () => void }) {
  const router = useRouter();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const t = getTemplate(entry.templateId);
  const mood = MOODS.find((m) => m.id === entry.mood);
  const answers = t.fields.filter((f) => entry.fields[f.id]?.trim());

  return (
    <article className="mx-auto max-w-2xl space-y-4">
      <div className="flex items-center gap-2">
        <Link href="/diary/" className="mr-auto inline-flex min-h-11 items-center gap-1 font-bold text-ink-soft hover:text-ink"><Icon name="arrowLeft" size={20} /> My Diary</Link>
        <button type="button" className="btn btn-ghost btn-sm" onClick={onEdit}><Icon name="pencil" size={18} /> Edit</button>
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => setConfirmDelete(true)} aria-label="Delete entry"><Icon name="trash" size={18} /></button>
      </div>

      <div className="rounded-blob border-2 border-ink bg-white p-5 shadow-pop sm:p-8">
        <header className="flex items-start gap-4 border-b-2 border-dashed border-paper-line pb-4">
          <span className="text-5xl" aria-hidden="true">{mood?.emoji ?? t.emoji}</span>
          <div className="min-w-0 flex-1">
            <p className="eyebrow">{t.name}</p>
            <h1 className="text-balance text-3xl font-bold">{prettyDate(entry.date)}</h1>
            {mood && <p className="mt-1 font-bold text-ink-soft">I felt {mood.label.toLowerCase()}</p>}
          </div>
        </header>
        {entry.stickers.length > 0 && <p className="mt-4 text-4xl tracking-widest" role="img" aria-label={`Stickers: ${entry.stickers.join(" ")}`}>{entry.stickers.join("")}</p>}
        <div className="mt-4 space-y-5">
          {answers.map((f) => (
            <section key={f.id}>
              <h2 className="font-display text-lg font-semibold text-sky-700">{f.label}</h2>
              <p className="whitespace-pre-wrap text-lg leading-relaxed">{entry.fields[f.id]}</p>
            </section>
          ))}
          {entry.freeWrite.trim() && (
            <section>
              <h2 className="font-display text-lg font-semibold text-sky-700">More about my day</h2>
              <p className="whitespace-pre-wrap text-lg leading-relaxed">{entry.freeWrite}</p>
            </section>
          )}
          {!answers.length && !entry.freeWrite.trim() && <p className="text-ink-mute">No writing yet. Tap Edit to add some.</p>}
        </div>
      </div>

      <Dialog open={confirmDelete} onClose={() => setConfirmDelete(false)} title="Delete this entry?" labelledBy="del-title">
        <p className="text-lg">This removes the entry from this device. It can&apos;t be undone.</p>
        <div className="mt-5 flex justify-end gap-2">
          <button className="btn btn-ghost" onClick={() => setConfirmDelete(false)}>Keep it</button>
          <button className="btn btn-danger" onClick={async () => { await deleteDiaryEntry(entry.id); router.push("/diary/"); }}>Delete</button>
        </div>
      </Dialog>
    </article>
  );
}

function Editor({ initial, isNew, onSaved }: { initial: DiaryEntry; isNew: boolean; onSaved: (e: DiaryEntry) => void }) {
  const params = useSearchParams();
  const prompt = params.get("prompt");
  const [entry, setEntry] = useState(initial);
  const [status, setStatus] = useState<"idle" | "draft" | "empty">("idle");
  const [showAll, setShowAll] = useState(false);
  const latest = useRef(entry);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const stored = useRef(!isNew);

  // Quietly keep a draft so nothing is lost if the page is closed before tapping Save.
  const keepDraft = useCallback(async (e: DiaryEntry) => {
    if (!entryHasContent(e)) return;
    await putDiaryEntry(e);
    stored.current = true;
    setStatus("draft");
  }, []);

  const update = (patch: Partial<DiaryEntry>) => {
    const next = { ...latest.current, ...patch, updatedAt: Date.now() };
    latest.current = next;
    setEntry(next);
    setStatus("idle");
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => void keepDraft(next), 800);
  };

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
    if (entryHasContent(latest.current)) void putDiaryEntry(latest.current);
  }, []);

  const save = async () => {
    if (timer.current) clearTimeout(timer.current);
    if (!entryHasContent(latest.current)) { setStatus("empty"); return; }
    await putDiaryEntry(latest.current);
    onSaved(latest.current);
  };

  const t = getTemplate(entry.templateId);
  const toggleSticker = (s: string) => update({ stickers: entry.stickers.includes(s) ? entry.stickers.filter((x) => x !== s) : entry.stickers.length < 8 ? [...entry.stickers, s] : entry.stickers });
  const visible = t.fields.filter((f, i) => i < 4 || showAll || !!entry.fields[f.id]?.trim());
  const hidden = t.fields.length - visible.length;

  return (
    <article className="mx-auto max-w-2xl space-y-4">
      <div className="flex items-center gap-2">
        <Link href="/diary/" className="mr-auto inline-flex min-h-11 items-center gap-1 font-bold text-ink-soft hover:text-ink" aria-label="Back to My Diary"><Icon name="arrowLeft" size={20} /> Back</Link>
        <span className="text-sm font-bold text-ink-mute" role="status" aria-live="polite">{status === "draft" ? "Draft kept on this device" : ""}</span>
        <button type="button" className="btn btn-primary btn-sm" onClick={save}><Icon name="check" size={18} /> Save</button>
      </div>

      <header className="flex items-center gap-3 rounded-blob border-2 border-ink bg-sky-50 p-4">
        <span className="text-4xl" aria-hidden="true">{t.emoji}</span>
        <div className="min-w-0 flex-1">
          <h1 className="text-2xl font-bold leading-tight">{t.name}</h1>
          <label className="mt-1 inline-flex items-center gap-2 text-sm font-bold text-ink-soft">
            <span className="sr-only">Date</span>
            <Icon name="calendar" size={16} />
            <input type="date" className="rounded-lg border-2 border-ink/15 bg-white px-2 py-1 text-sm" value={entry.date} max={localDateKey()} onChange={(e) => isValidDateKey(e.target.value) && update({ date: e.target.value })} />
          </label>
        </div>
      </header>

      {isNew && !entryHasContent(entry) && (
        <div className="flex gap-2 overflow-x-auto pb-1" aria-label="Choose a diary page">
          {DIARY_TEMPLATES.map((x) => (
            <button key={x.id} type="button" aria-pressed={x.id === entry.templateId} onClick={() => update({ templateId: x.id, fields: {} })}
              className={`shrink-0 rounded-full border-2 px-3 py-2 text-sm font-extrabold ${x.id === entry.templateId ? "border-ink bg-sun-200" : "border-ink/15 bg-white"}`}>{x.emoji} {x.name}</button>
          ))}
        </div>
      )}

      <section aria-labelledby="mood-h">
        <h2 id="mood-h" className="mb-2 font-display text-xl font-semibold">How do I feel?</h2>
        <div role="radiogroup" aria-labelledby="mood-h" className="grid grid-cols-4 gap-2 sm:grid-cols-8">
          {MOODS.map((m) => (
            <button key={m.id} type="button" role="radio" aria-checked={entry.mood === m.id} onClick={() => update({ mood: entry.mood === m.id ? undefined : m.id })}
              className={`flex flex-col items-center gap-0.5 rounded-2xl border-2 p-2 transition ${entry.mood === m.id ? "border-ink bg-sun-100 shadow-pop-sm" : "border-ink/10 bg-white"}`}>
              <span className="text-3xl" aria-hidden="true">{m.emoji}</span><span className="text-xs font-extrabold">{m.label}</span>
            </button>
          ))}
        </div>
      </section>

      <section className="space-y-3" aria-label="Diary questions">
        {visible.map((f) => (
          <label key={f.id} className="block">
            <span className="mb-1 block font-display text-lg font-semibold">{f.label}</span>
            <textarea rows={2} className="field resize-y text-base" placeholder={f.placeholder} value={entry.fields[f.id] ?? ""} onChange={(e) => update({ fields: { ...entry.fields, [f.id]: e.target.value } })} />
          </label>
        ))}
        {hidden > 0 && (
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => setShowAll(true)}><Icon name="plus" size={18} /> Show {hidden} more question{hidden === 1 ? "" : "s"}</button>
        )}
        <label className="block">
          <span className="mb-1 block font-display text-lg font-semibold">More about my day</span>
          {prompt && <span className="mb-1 block text-sm text-ink-soft">Idea: <em>{prompt}</em></span>}
          <textarea rows={4} className="field text-base" placeholder="Write anything you like…" value={entry.freeWrite} onChange={(e) => update({ freeWrite: e.target.value })} />
        </label>
      </section>

      <section aria-labelledby="stickers-h">
        <h2 id="stickers-h" className="mb-2 font-display text-xl font-semibold">Stickers <span className="text-sm font-bold text-ink-mute">(up to 8)</span></h2>
        <div className="flex flex-wrap gap-1.5">
          {STICKERS.map((s) => (
            <button key={s} type="button" aria-pressed={entry.stickers.includes(s)} aria-label={`Sticker ${s}`} onClick={() => toggleSticker(s)}
              className={`grid h-12 w-12 place-items-center rounded-2xl border-2 text-2xl ${entry.stickers.includes(s) ? "border-ink bg-sun-100 shadow-pop-sm" : "border-ink/10 bg-white"}`}>{s}</button>
          ))}
        </div>
      </section>

      {status === "empty" && <p role="alert" className="rounded-2xl border-2 border-coral-500 bg-coral-50 p-3 font-bold text-coral-700">Write something or pick a mood first, then tap Save.</p>}
      <button type="button" className="btn btn-primary w-full" onClick={save}><Icon name="check" size={20} /> Save my diary</button>
    </article>
  );
}

export default function Page() {
  return <Suspense fallback={<Loading />}><DiaryEntryPage /></Suspense>;
}
