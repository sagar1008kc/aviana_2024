"use client";

import { useEffect, useState } from "react";
import { ACCOMMODATIONS, ASSESSMENT_RULES, LEVELS, SUBJECTS } from "@/content/catalog";
import { hasBank } from "@/content/banks";
import { BLUEPRINTS } from "@/content/skills";
import { clearAll, getProfile, saveProfile } from "@/lib/db";
import { createBackup, downloadJson, parseBackup, restoreBackup, type ParseResult } from "@/lib/backup";
import { clearPreferences, readPreferences, writePreferences, type Preferences } from "@/lib/preferences";
import { localDateKey } from "@/lib/dates";
import type { Profile } from "@/lib/types";
import { Icon } from "@/components/Icon";
import { Dialog, Loading, PageTitle } from "@/components/ui";

function Gate({ onPass }: { onPass: () => void }) {
  const [v, setV] = useState("");
  const [wrong, setWrong] = useState(false);
  return (
    <div className="mx-auto max-w-md">
      <PageTitle eyebrow="Grown-ups" title="Hi, grown-up!">This area has settings and data controls. Please answer to continue.</PageTitle>
      <form className="card space-y-4 p-6" onSubmit={(e) => { e.preventDefault(); if (v.trim() === "56") { sessionStorage.setItem("avianaa:grownup", "1"); onPass(); } else setWrong(true); }}>
        <label className="block">
          <span className="mb-2 block font-display text-xl font-semibold">What is 7 × 8?</span>
          <input className="field" inputMode="numeric" value={v} onChange={(e) => { setV(e.target.value); setWrong(false); }} autoFocus aria-describedby="gate-note" />
        </label>
        {wrong && <p className="font-bold text-coral-700" role="alert">Not quite — try again.</p>}
        <button className="btn btn-primary w-full">Continue</button>
        <p id="gate-note" className="text-xs text-ink-mute">This is a simple check to keep little explorers out of the settings. It is not a password, and there are no accounts on Avianaa.</p>
      </form>
    </div>
  );
}

function Section({ id, title, children }: { id?: string; title: string; children: React.ReactNode }) {
  return (
    <section id={id} className="card-flat scroll-mt-24 space-y-4 p-5 sm:p-6" aria-labelledby={`${id ?? title}-h`}>
      <h2 id={`${id ?? title}-h`} className="text-2xl font-bold">{title}</h2>
      {children}
    </section>
  );
}

const PLAN_NAMES: Record<string, string> = { math: "Mathematics", ela: "English", science: "Science", powers: "Superpower Academy", "brain-gym": "Brain Gym", diary: "Diary" };

export default function GrownUps() {
  const [passed, setPassed] = useState<boolean | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [prefs, setPrefs] = useState<Preferences>(readPreferences());
  const [saved, setSaved] = useState(false);
  const [importResult, setImportResult] = useState<ParseResult | null>(null);
  const [importDone, setImportDone] = useState<string | null>(null);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteText, setDeleteText] = useState("");
  const [deleted, setDeleted] = useState(false);

  useEffect(() => { setPassed(sessionStorage.getItem("avianaa:grownup") === "1"); }, []);
  useEffect(() => { if (passed) getProfile().then(setProfile); }, [passed]);

  if (passed === null) return <Loading />;
  if (!passed) return <Gate onPass={() => setPassed(true)} />;
  if (!profile) return <Loading />;

  const change = (patch: Partial<Profile>) => { setProfile({ ...profile, ...patch }); setSaved(false); };
  const persist = async () => { await saveProfile({ ...profile, createdAt: profile.createdAt || Date.now() }); setSaved(true); };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageTitle eyebrow="Grown-ups" title="Settings & data">Everything here is stored only in this browser. No accounts, no ads, no tracking.</PageTitle>

      <Section id="profile" title="Learner">
        <label className="block">
          <span className="mb-1 block font-bold">Name shown on certificates <span className="font-normal text-ink-mute">(optional — a first name or nickname is plenty)</span></span>
          <input className="field" maxLength={40} value={profile.displayName} onChange={(e) => change({ displayName: e.target.value })} placeholder="Quest Explorer" />
        </label>
        <label className="block">
          <span className="mb-1 block font-bold">Usual level (for Today&apos;s Challenge)</span>
          <select className="field" value={profile.homeGrade} onChange={(e) => change({ homeGrade: Number(e.target.value) })}>
            {LEVELS.map((l) => <option key={l.grade} value={l.grade}>{l.gradeLabel}</option>)}
          </select>
        </label>
        <fieldset>
          <legend className="mb-1 font-bold">Extended time for challenges</legend>
          <div className="flex flex-wrap gap-2">
            {ACCOMMODATIONS.timeMultipliers.map((m) => (
              <label key={m} className={`cursor-pointer rounded-2xl border-2 px-4 py-2 font-bold has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-sky-500 ${profile.timeMultiplier === m ? "border-ink bg-grape-100" : "border-ink/15 bg-white"}`}>
                <input type="radio" name="time" className="sr-only" checked={profile.timeMultiplier === m} onChange={() => change({ timeMultiplier: m })} />
                {m === 1 ? "Standard" : `${m}× time`}
              </label>
            ))}
          </div>
          <p className="mt-1 text-sm text-ink-soft">Applies to new Level and Mastery Challenges. Breaks always pause the clock.</p>
        </fieldset>
        <label className="flex items-center gap-3 font-bold">
          <input type="checkbox" className="h-6 w-6 accent-grape-600" checked={profile.showHints} onChange={(e) => change({ showHints: e.target.checked })} />
          Offer hints in practice modes (never in formal challenges)
        </label>
        <div className="flex items-center gap-3">
          <button className="btn btn-primary" onClick={persist}>Save learner settings</button>
          {saved && <span className="font-bold text-mint-700" role="status">✓ Saved</span>}
        </div>
      </Section>

      <Section id="plan" title="Daily learning plan">
        <p className="text-ink-soft">Suggested minutes shown on the home screen as &ldquo;Today&apos;s Mission&rdquo;. They&apos;re gentle suggestions, never requirements. Set any to 0 to hide it.</p>
        <ul className="space-y-2">
          {profile.dailyPlan.map((p, i) => (
            <li key={p.subject} className="flex items-center gap-3">
              <span className="flex-1 font-bold">{PLAN_NAMES[p.subject] ?? p.subject}</span>
              <button className="btn btn-ghost btn-sm !min-w-11 !px-2" aria-label={`Less time for ${PLAN_NAMES[p.subject]}`} onClick={() => change({ dailyPlan: profile.dailyPlan.map((x, j) => (j === i ? { ...x, minutes: Math.max(0, x.minutes - 5) } : x)) })}>−</button>
              <span className="w-16 text-center font-display text-xl font-semibold">{p.minutes} min</span>
              <button className="btn btn-ghost btn-sm !min-w-11 !px-2" aria-label={`More time for ${PLAN_NAMES[p.subject]}`} onClick={() => change({ dailyPlan: profile.dailyPlan.map((x, j) => (j === i ? { ...x, minutes: Math.min(30, x.minutes + 5) } : x)) })}>+</button>
            </li>
          ))}
        </ul>
        <button className="btn btn-primary" onClick={persist}>Save plan</button>
      </Section>

      <Section id="display" title="Display">
        <div className="flex flex-wrap gap-6">
          <fieldset>
            <legend className="mb-1 font-bold">Text size</legend>
            <div className="flex gap-2">{(["normal", "large"] as const).map((v) => <button key={v} aria-pressed={prefs.textSize === v} className={`btn btn-sm ${prefs.textSize === v ? "btn-primary" : "btn-ghost"}`} onClick={() => { const p = { ...prefs, textSize: v }; setPrefs(p); writePreferences(p); }}>{v === "normal" ? "Normal" : "Larger"}</button>)}</div>
          </fieldset>
          <fieldset>
            <legend className="mb-1 font-bold">Animations</legend>
            <div className="flex gap-2">{(["system", "on", "off"] as const).map((v) => <button key={v} aria-pressed={prefs.motion === v} className={`btn btn-sm ${prefs.motion === v ? "btn-primary" : "btn-ghost"}`} onClick={() => { const p = { ...prefs, motion: v }; setPrefs(p); writePreferences(p); }}>{v === "system" ? "Match device" : v === "on" ? "On" : "Reduced"}</button>)}</div>
          </fieldset>
        </div>
      </Section>

      <Section id="data" title="Backup, restore & delete">
        <div className="rounded-2xl bg-sky-50 p-4 text-sky-700">
          <p className="font-bold">Progress lives only in this browser on this device.</p>
          <p className="text-sm">Without an account it won&apos;t sync to other devices or browsers, and clearing browser data will erase it. Save a backup now and then — especially before switching devices.</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <button className="btn btn-primary" onClick={async () => downloadJson(`avianaa-backup-${localDateKey()}.json`, await createBackup())}><Icon name="download" /> Download backup</button>
          <label className="btn btn-ghost cursor-pointer">
            <Icon name="upload" /> Restore from backup
            <input type="file" accept="application/json,.json" className="sr-only" onChange={async (e) => { const f = e.target.files?.[0]; if (!f) return; setImportDone(null); setImportResult(parseBackup(await f.text())); e.target.value = ""; }} />
          </label>
        </div>
        {importResult && !importResult.ok && <p role="alert" className="rounded-2xl bg-coral-100 p-3 font-bold text-coral-700">{importResult.error}</p>}
        {importResult?.ok && (
          <div className="rounded-2xl border-2 border-ink p-4">
            <p className="font-bold">Backup from {new Date(importResult.backup.exportedAt).toLocaleString()}:</p>
            <p className="text-sm text-ink-soft">{importResult.counts.attempts} challenges · {importResult.counts.certificates} certificates · {importResult.counts.diary} diary entries · {importResult.counts.brainGym} workouts</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <button className="btn btn-primary btn-sm" onClick={async () => { await restoreBackup((importResult as Extract<ParseResult, { ok: true }>).backup, "merge"); setImportResult(null); setImportDone("Merged! Existing items with the same id were updated."); }}>Merge with this device</button>
              <button className="btn btn-danger btn-sm" onClick={async () => { await restoreBackup((importResult as Extract<ParseResult, { ok: true }>).backup, "replace"); setImportResult(null); setImportDone("Replaced all data on this device with the backup."); }}>Replace everything</button>
              <button className="btn btn-ghost btn-sm" onClick={() => setImportResult(null)}>Cancel</button>
            </div>
          </div>
        )}
        {importDone && <p className="font-bold text-mint-700" role="status">✓ {importDone}</p>}
        <hr className="border-paper-line" />
        <div>
          <button className="btn btn-danger" onClick={() => { setDeleteOpen(true); setDeleteText(""); }}><Icon name="trash" /> Delete all progress</button>
          {deleted && <p className="mt-2 font-bold text-mint-700" role="status">All data on this device has been deleted.</p>}
        </div>
      </Section>

      <Section id="privacy" title="Privacy & safety">
        <ul className="list-inside list-disc space-y-1.5 text-ink-soft">
          <li>No accounts, logins, subscriptions, payments or advertising.</li>
          <li>No analytics identifiers, behavioral tracking, location or messaging. No public profiles.</li>
          <li>Challenges, results, certificates, Brain Gym scores and diary entries are stored in this browser&apos;s IndexedDB. Simple display settings use local storage.</li>
          <li>Diary entries are private on this device and are never sent to any server or AI service.</li>
          <li>No AI runs while your child learns: questions come from reviewed, versioned banks, and scoring and mastery are calculated by fixed, explainable rules.</li>
          <li>The only name we ask for is an optional display name for certificates.</li>
          <li>Superpower Academy saves badge progress only. Safety powers never ask children to type or store personal details; the phone-number practice is never saved. &ldquo;Read to me&rdquo; uses only voices built into the device.</li>
        </ul>
      </Section>

      <Section id="about" title="About levels, standards & certificates">
        <p className="text-ink-soft">Levels 1–12 follow American grade-level expectations, informed by the Common Core State Standards (Mathematics) and the Next Generation Science Standards. There is no single curriculum for every state, and Avianaa isn&apos;t officially approved by any school or state. Certificates celebrate learning achievements — they are not transcripts, accredited qualifications or official grade placement.</p>
        <p className="text-ink-soft">A level is completed with at least {Math.round(ASSESSMENT_RULES.passingThreshold * 100)}% overall and at least {Math.round(ASSESSMENT_RULES.topicMinimum * 100)}% in every skill on a formal challenge. Up to {ASSESSMENT_RULES.maxFormalAttemptsPerDay} formal challenges per level per day.</p>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[28rem] text-left text-sm">
            <caption className="mb-2 text-left font-bold">Levels available today</caption>
            <thead><tr><th scope="col" className="p-1">Subject</th>{LEVELS.map((l) => <th key={l.level} scope="col" className="p-1 text-center">{l.level}</th>)}</tr></thead>
            <tbody>
              {SUBJECTS.map((s) => (
                <tr key={s.id} className="border-t border-paper-line">
                  <th scope="row" className="p-1 font-bold">{s.shortName}</th>
                  {LEVELS.map((l) => <td key={l.level} className="p-1 text-center">{hasBank(s.id, l.grade) && BLUEPRINTS.some((b) => b.subject === s.id && b.grade === l.grade) ? <span aria-label="available">✅</span> : <span aria-label="coming soon" className="text-ink-mute">·</span>}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-sm text-ink-mute">Avianaa · avianaa.com — Discover. Learn. Challenge. Improve. Achieve.</p>
      </Section>

      <Dialog open={deleteOpen} onClose={() => setDeleteOpen(false)} title="Delete all progress?" labelledBy="delall-title">
        <p className="text-lg">This permanently erases every challenge, certificate, Brain Gym score, diary entry and setting on this device. Consider downloading a backup first.</p>
        <label className="mt-4 block font-bold">Type DELETE to confirm
          <input className="field mt-1" value={deleteText} onChange={(e) => setDeleteText(e.target.value)} autoComplete="off" />
        </label>
        <div className="mt-5 flex justify-end gap-2">
          <button className="btn btn-ghost" onClick={() => setDeleteOpen(false)}>Cancel</button>
          <button className="btn btn-danger" disabled={deleteText !== "DELETE"} onClick={async () => { await clearAll(); clearPreferences(); setPrefs(readPreferences()); setProfile(await getProfile()); setDeleteOpen(false); setDeleted(true); }}>Delete everything</button>
        </div>
      </Dialog>
    </div>
  );
}
