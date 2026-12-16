"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Subject } from "@/content/types";
import { Icon } from "./Icon";

/** Static class maps so Tailwind can see every color class. */
export const SUBJECT_STYLES: Record<Subject["color"], { bg: string; soft: string; text: string; ring: string; fill: string }> = {
  grape: { bg: "bg-grape-500", soft: "bg-grape-100", text: "text-grape-700", ring: "ring-grape-500", fill: "#8358F0" },
  coral: { bg: "bg-coral-500", soft: "bg-coral-100", text: "text-coral-700", ring: "ring-coral-500", fill: "#FF6B57" },
  mint: { bg: "bg-mint-500", soft: "bg-mint-100", text: "text-mint-700", ring: "ring-mint-500", fill: "#1FC9A0" },
  sky: { bg: "bg-sky-500", soft: "bg-sky-100", text: "text-sky-700", ring: "ring-sky-500", fill: "#3AA8F5" },
  sun: { bg: "bg-sun-500", soft: "bg-sun-100", text: "text-sun-700", ring: "ring-sun-500", fill: "#FFC43D" },
  berry: { bg: "bg-berry-500", soft: "bg-berry-100", text: "text-berry-700", ring: "ring-berry-500", fill: "#E2459A" },
  leaf: { bg: "bg-leaf-500", soft: "bg-leaf-100", text: "text-leaf-700", ring: "ring-leaf-500", fill: "#4CB944" },
  ocean: { bg: "bg-ocean-500", soft: "bg-ocean-100", text: "text-ocean-700", ring: "ring-ocean-500", fill: "#4A7DF0" },
  amber: { bg: "bg-amber-500", soft: "bg-amber-100", text: "text-amber-700", ring: "ring-amber-500", fill: "#F59E0B" },
  slate: { bg: "bg-slate-500", soft: "bg-slate-100", text: "text-slate-700", ring: "ring-slate-500", fill: "#7480A0" },
};

export function SubjectIcon({ subject, size = 28 }: { subject: Subject; size?: number }) {
  const s = SUBJECT_STYLES[subject.color];
  return (
    <span className={`grid shrink-0 place-items-center rounded-2xl border-2 border-ink ${s.bg} text-white`} style={{ width: size + 20, height: size + 20 }}>
      <Icon name={subject.icon} size={size} />
    </span>
  );
}

/** Load async data on mount; `reload` re-runs it. */
export function useAsync<T>(fn: () => Promise<T>, deps: unknown[] = []) {
  const [state, setState] = useState<{ data?: T; error?: Error; loading: boolean }>({ loading: true });
  const fnRef = useRef(fn);
  fnRef.current = fn;
  const reload = useCallback(() => {
    let alive = true;
    setState((s) => ({ ...s, loading: true }));
    fnRef.current().then(
      (data) => alive && setState({ data, loading: false }),
      (error: Error) => alive && setState({ error, loading: false }),
    );
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  useEffect(() => reload(), [reload]);
  return { ...state, reload };
}

export function ProgressBar({ value, max = 100, label, color = "bg-grape-500", className = "" }: { value: number; max?: number; label: string; color?: string; className?: string }) {
  const pct = max ? Math.max(0, Math.min(100, (value / max) * 100)) : 0;
  return (
    <div className={`h-4 w-full overflow-hidden rounded-full border-2 border-ink bg-white ${className}`} role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={max} aria-valuenow={value}>
      <div className={`h-full rounded-full ${color} transition-[width] duration-500`} style={{ width: `${pct}%` }} />
    </div>
  );
}

export function Ring({ value, size = 120, stroke = 12, color = "#8358F0", children, label }: { value: number; size?: number; stroke?: number; color?: string; children?: React.ReactNode; label: string }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const pct = Math.max(0, Math.min(1, value));
  return (
    <div className="relative grid place-items-center" style={{ width: size, height: size }} role="img" aria-label={label}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#EEDFC6" strokeWidth={stroke} />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - pct)} className="transition-[stroke-dashoffset] duration-700" />
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center">{children}</div>
    </div>
  );
}

/** Accessible modal using the native <dialog> element (focus trap + Esc). */
export function Dialog({ open, onClose, title, children, labelledBy = "dialog-title" }: { open: boolean; onClose: () => void; title: string; children: React.ReactNode; labelledBy?: string }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog ref={ref} aria-labelledby={labelledBy} onClose={onClose} onCancel={(e) => { e.preventDefault(); onClose(); }}
      className="max-h-[92dvh] w-[min(92vw,32rem)] overflow-y-auto rounded-blob border-2 border-ink bg-white p-0 text-ink shadow-soft backdrop:bg-ink/40 backdrop:backdrop-blur-sm">
      {open && (
        <div className="animate-pop p-6">
          <h2 id={labelledBy} className="mb-3 text-2xl font-bold">{title}</h2>
          {children}
        </div>
      )}
    </dialog>
  );
}

export function EmptyState({ icon, title, children }: { icon: string; title: string; children?: React.ReactNode }) {
  return (
    <div className="card-flat flex flex-col items-center gap-3 px-6 py-10 text-center">
      <span className="grid h-16 w-16 place-items-center rounded-full bg-paper-deep text-ink-soft"><Icon name={icon} size={32} /></span>
      <h3 className="text-xl font-bold">{title}</h3>
      {children && <div className="max-w-md text-ink-soft">{children}</div>}
    </div>
  );
}

export function Loading({ label = "Loading…" }: { label?: string }) {
  return (
    <div className="flex items-center justify-center gap-3 py-16 text-ink-soft" role="status" aria-live="polite">
      <span className="h-6 w-6 animate-spin rounded-full border-4 border-grape-200 border-t-grape-500" aria-hidden="true" />
      <span className="font-display text-lg">{label}</span>
    </div>
  );
}

export function ErrorNote({ error }: { error: unknown }) {
  const msg = error instanceof Error ? error.message : String(error);
  return (
    <div role="alert" className="rounded-2xl border-2 border-coral-500 bg-coral-50 p-4 text-coral-700">
      <p className="font-bold">Something went wrong.</p>
      <p className="text-sm">{msg.includes("IndexedDB") ? "This browser is blocking local storage (private mode can do this). Progress can't be saved here." : msg}</p>
    </div>
  );
}

export function PageTitle({ eyebrow, title, children }: { eyebrow?: React.ReactNode; title: string; children?: React.ReactNode }) {
  return (
    <div className="mb-6">
      {eyebrow && <p className="eyebrow">{eyebrow}</p>}
      <h1 className="text-balance text-4xl font-bold sm:text-5xl">{title}</h1>
      {children && <div className="mt-2 max-w-2xl text-lg text-ink-soft">{children}</div>}
    </div>
  );
}

export function useNow(intervalMs = 1000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), intervalMs);
    const vis = () => setNow(Date.now());
    document.addEventListener("visibilitychange", vis);
    return () => { clearInterval(t); document.removeEventListener("visibilitychange", vis); };
  }, [intervalMs]);
  return now;
}
