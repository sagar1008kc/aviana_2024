"use client";

import Link from "next/link";
import { LEVELS } from "@/content/catalog";
import type { Subject } from "@/content/types";
import { hasBank } from "@/content/banks";
import { Icon } from "@/components/Icon";
import { Dialog, SUBJECT_STYLES, SubjectIcon } from "@/components/ui";
import { completionStatus } from "@/lib/progression";
import type { Attempt } from "@/lib/types";

/**
 * "Pick your level" pop-up for any subject: Levels 1–12 with Done / Started badges and a
 * suggested level (the first ready level not finished yet). Used by Quizzy Quest and anywhere
 * else that starts a level.
 */
export function LevelPicker({ subject, attempts, open, onClose }: { subject: Subject; attempts: Attempt[]; open: boolean; onClose: () => void }) {
  const st = SUBJECT_STYLES[subject.color];
  const status = (grade: number) => completionStatus(attempts, subject.id, grade);
  const suggested = LEVELS.find((l) => hasBank(subject.id, l.grade) && status(l.grade) !== "completed")?.level;
  const anyReady = LEVELS.some((l) => hasBank(subject.id, l.grade));

  return (
    <Dialog open={open} onClose={onClose} title="Pick your level" labelledBy="pick-level-h">
      <div className="mb-4 flex items-center gap-3">
        <SubjectIcon subject={subject} size={22} />
        <div className="min-w-0 flex-1">
          <p className={`font-display text-lg font-semibold ${st.text}`}>{subject.name}</p>
          <p className="text-sm text-ink-soft">{anyReady ? "Start anywhere. There's no wrong place to begin!" : "Levels for this subject are being built. Check back soon!"}</p>
        </div>
      </div>
      <ol className="grid grid-cols-3 gap-2 sm:grid-cols-4">
        {LEVELS.map((l) => {
          const ready = hasBank(subject.id, l.grade);
          const s = status(l.grade);
          const isSuggested = l.level === suggested;
          const inner = (
            <>
              <span className={`grid h-10 w-10 place-items-center rounded-xl border-2 border-ink font-display text-xl font-bold ${ready ? `${st.bg} text-white` : "bg-paper-deep text-ink-mute"}`}>{l.level}</span>
              <span className="text-xs font-extrabold">
                {!ready ? <span className="inline-flex items-center gap-0.5 text-ink-mute"><Icon name="lock" size={12} /> Soon</span>
                  : s === "completed" ? <span className="text-mint-700">✓ Done</span>
                  : s === "in-progress" ? <span className="text-sun-700">Started</span>
                  : isSuggested ? <span className="text-sky-700">★ Try me</span>
                  : <span className="text-ink-mute">Level {l.level}</span>}
              </span>
            </>
          );
          return (
            <li key={l.level}>
              {ready ? (
                <Link href={`/quest/briefing/?subject=${subject.id}&grade=${l.grade}`} aria-label={`Level ${l.level}${s === "completed" ? ", done" : s === "in-progress" ? ", started" : isSuggested ? ", suggested" : ""}`}
                  className={`flex min-h-24 flex-col items-center justify-center gap-1 rounded-2xl border-2 p-2 text-center transition hover:-translate-y-0.5 ${isSuggested ? "border-ink bg-sky-50 shadow-pop-sm" : "border-ink/20 bg-white hover:border-ink"}`}>
                  {inner}
                </Link>
              ) : (
                <div aria-label={`Level ${l.level}, coming soon`} className="flex min-h-24 flex-col items-center justify-center gap-1 rounded-2xl border-2 border-dashed border-ink/20 bg-white/60 p-2 text-center">{inner}</div>
              )}
            </li>
          );
        })}
      </ol>
      <p className="mt-3 text-xs text-ink-mute">Levels 1–3: 35 questions, up to 90 min · Levels 4–12: 50 questions, up to 120 min</p>
      <div className="mt-4 flex justify-end"><button type="button" className="btn btn-ghost btn-sm" onClick={onClose}>Close</button></div>
    </Dialog>
  );
}
