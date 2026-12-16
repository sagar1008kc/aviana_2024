"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Logo } from "./Brand";
import { Icon } from "./Icon";
import { applyPreferences, readPreferences } from "@/lib/preferences";
import { getProfile } from "@/lib/db";
import { dailyChallengeTarget } from "@/lib/quest";

/** `page: true` marks a separate static page (not a Next route), opened with a full page load. */
interface NavItem { href: string; label: string; icon: string; page?: boolean }

/** Little Learners (ages 3–8): the Phaser games built from little-learners/ into /little-learners/. */
const LITTLE_LEARNERS_HREF = "/little-learners/";

/** Bottom bar on phones. */
const MOBILE: NavItem[] = [
  { href: "/", label: "Home", icon: "home" },
  { href: "/quest/", label: "Quest", icon: "quest" },
  { href: "/powers/", label: "Powers", icon: "shield" },
  { href: "/games/", label: "Games", icon: "gamepad" },
  { href: "/books/", label: "Books", icon: "book" },
  { href: "/progress/", label: "Progress", icon: "progress" },
];
/** Top bar on large screens. */
const DESKTOP: NavItem[] = [
  { href: "/", label: "Home", icon: "home" },
  { href: "/quest/", label: "Quest", icon: "quest" },
  { href: "/powers/", label: "Powers", icon: "shield" },
  { href: "/games/", label: "Games", icon: "gamepad" },
  { href: "/books/", label: "Books", icon: "book" },
  { href: "/tools/", label: "Tools", icon: "tools" },
];
const MORE_MOBILE: NavItem[] = [
  { href: "/learn/", label: "Learning Lab", icon: "learn" },
  { href: "/brain-gym/", label: "Brain Gym", icon: "brain" },
  { href: "/diary/", label: "My Diary", icon: "diary" },
  { href: "/tools/", label: "Tools", icon: "tools" },
];
const MORE_DESKTOP: NavItem[] = [
  { href: "/learn/", label: "Learning Lab", icon: "learn" },
  { href: "/brain-gym/", label: "Brain Gym", icon: "brain" },
  { href: "/diary/", label: "My Diary", icon: "diary" },
  { href: "/progress/", label: "My Progress", icon: "progress" },
];

/**
 * Paint-splash highlight for the active navigation item: a light-blue blob
 * that looks hand-painted. Each item gets its own shape and tilt (picked from
 * its position, so it never changes between visits or flickers on load).
 */
const BLOBS = [
  "M4 24C2 12 16 4 34 4s36 1 42 11c6 11-2 23-18 26-15 3-34 3-45 0C7 39 5 31 4 24Z",
  "M6 18C9 8 22 3 40 4c17 1 32 5 35 15 3 11-6 19-22 22-17 3-35 2-44-4C2 32 3 26 6 18Z",
  "M3 22c3-9 9-16 22-17 9-1 13 4 22 2 9-2 16-4 24 2 8 7 7 19-1 25-10 7-23 3-33 5-11 2-20 4-28-2C2 33 1 28 3 22Z",
  "M10 8c10-6 30-6 44-3 13 3 22 9 20 20-2 12-16 16-32 16S10 40 5 30C1 21 3 12 10 8Z",
  "M5 20C4 9 17 3 33 5c9 1 14-2 24-1 12 1 20 8 19 18-1 11-11 18-27 19-14 1-23-2-33 0C8 42 6 31 5 20Z",
];
const TILTS = [-3, 2, -1.5, 3, -2.5, 1.5];

function PaintBlob({ seed, className = "" }: { seed: number; className?: string }) {
  return (
    <svg aria-hidden="true" focusable="false" viewBox="0 0 80 44" preserveAspectRatio="none"
      className={`pointer-events-none absolute inset-0 -z-10 h-full w-full animate-pop text-sky-200 ${className}`}
      style={{ transform: `rotate(${TILTS[seed % TILTS.length]}deg)` }}>
      <path d={BLOBS[seed % BLOBS.length]} fill="currentColor" />
      <path d={BLOBS[seed % BLOBS.length]} fill="none" stroke="#3AA8F5" strokeOpacity="0.35" strokeWidth="1.5" strokeDasharray="10 6 2 6" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

/** Daily Challenge link target: 5 quick questions at the child's usual level. */
function useDailyHref() {
  const [href, setHref] = useState("/quest/");
  useEffect(() => {
    getProfile().then((p) => {
      const t = dailyChallengeTarget(p.homeGrade);
      if (t) setHref(`/quest/play/?new=daily&subject=${t.subject}&grade=${t.grade}`);
    }, () => {});
  }, []);
  return href;
}

/** Floating Daily Challenge button, bottom-right on every screen size. */
function DailyChallengeFab() {
  const href = useDailyHref();
  return (
    <Link href={href} aria-label="Daily Challenge"
      className="no-print group fixed bottom-[calc(5.25rem+env(safe-area-inset-bottom))] right-3 z-30 flex items-center gap-2 rounded-full border-2 border-ink bg-sun-500 p-1.5 shadow-pop transition hover:-translate-y-0.5 active:translate-y-[2px] active:shadow-none lg:bottom-6 lg:right-6 lg:pr-5">
      <span className="grid h-12 w-12 place-items-center rounded-full bg-white/70">
        <Icon name="star" size={28} className="animate-twinkle text-ink" />
      </span>
      <span className="hidden font-display text-lg font-semibold text-ink lg:inline" aria-hidden="true">Daily Challenge</span>
      <span className="absolute -top-2.5 left-1/2 -translate-x-1/2 rounded-full border-2 border-ink bg-coral-600 px-1.5 text-[11px] font-extrabold uppercase leading-4 text-white lg:hidden" aria-hidden="true">Daily</span>
    </Link>
  );
}

/**
 * Our own Little Learners badge (drawn here): a sunny circle with a sprout
 * that sways, a sparkle that twinkles and a soft glow that pulses, to draw
 * little eyes. Reduced-motion settings stop all of it (see globals.css).
 */
function LittleLearnersBadge({ size = 28 }: { size?: number }) {
  return (
    <span className="relative grid shrink-0 place-items-center" style={{ width: size, height: size }} aria-hidden="true">
      <span className="absolute inset-0 animate-glow rounded-full bg-sun-500" />
      <svg width={size} height={size} viewBox="0 0 32 32" className="relative overflow-visible">
        <circle cx="16" cy="16" r="13.5" fill="#FFC43D" stroke="#1D1640" strokeWidth="2.2" />
        <g className="animate-sway" style={{ transformBox: "view-box", transformOrigin: "16px 25px" }}>
          <path d="M16 25v-8.5" stroke="#1D1640" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M16 17c0-4-3-6.5-7.5-6.5 0 4.2 3 6.5 7.5 6.5Z" fill="#4CB944" stroke="#1D1640" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M16 14.5c0-3.8 2.6-6.4 7-6.4 0 3.8-2.6 6.4-7 6.4Z" fill="#99EDD2" stroke="#1D1640" strokeWidth="1.8" strokeLinejoin="round" />
        </g>
        <path d="m25.5 1.5.9 2 2 .9-2 .9-.9 2-.9-2-2-.9 2-.9.9-2Z" fill="#fff" stroke="#1D1640" strokeWidth="1" strokeLinejoin="round"
          className="animate-twinkle" style={{ transformBox: "fill-box", transformOrigin: "center" }} />
      </svg>
    </span>
  );
}

/**
 * Little Learners (ages 3–8 games): a pill in the phone header, and the first
 * item of the top navigation on large screens (same style as the other items,
 * with an animated badge and a shimmering name). It is a separate static
 * page, so it is a plain link (full page load), not a Next route.
 */
function LittleLearnersHeaderButton() {
  return (
    <a href={LITTLE_LEARNERS_HREF}
      className="ml-auto inline-flex min-h-11 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border-2 border-ink bg-leaf-600 py-1 pl-1 pr-3.5 font-display text-base font-semibold text-white shadow-pop-sm transition active:translate-y-[2px] active:shadow-none lg:hidden">
      <LittleLearnersBadge /> Little Learners
    </a>
  );
}

function LittleLearnersNavItem() {
  return (
    <a href={LITTLE_LEARNERS_HREF}
      className="group relative isolate flex shrink-0 items-center gap-2 whitespace-nowrap rounded-xl px-2 py-2 font-display text-[17px] font-semibold transition-colors hover:bg-white xl:px-3">
      <span className="transition-transform group-hover:animate-wiggle"><LittleLearnersBadge size={24} /></span>
      <span className="animate-shimmer bg-[linear-gradient(90deg,#2E7F28_0%,#2E7F28_35%,#0B8A6C_45%,#B57A00_50%,#0B8A6C_55%,#2E7F28_65%,#2E7F28_100%)] bg-[length:250%_100%] bg-clip-text text-transparent">Little Learners</span>
    </a>
  );
}

function isActive(pathname: string, href: string) {
  if (href === "/") return pathname === "/";
  return pathname.startsWith(href.replace(/\/$/, ""));
}

/** Routes that need full focus: no navigation chrome at all. */
const FOCUS_ROUTES = ["/quest/play"];

function MoreMenu({ items, pathname, variant }: { items: NavItem[]; pathname: string; variant: "bar" | "top" }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const active = items.some((n) => isActive(pathname, n.href));
  const id = `more-${variant}`;

  useEffect(() => { setOpen(false); }, [pathname]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    const onDown = (e: PointerEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onDown);
    return () => { document.removeEventListener("keydown", onKey); document.removeEventListener("pointerdown", onDown); };
  }, [open]);

  const links = (
    <ul id={id} className={variant === "bar"
      ? "fixed inset-x-3 bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-40 grid animate-rise grid-cols-2 gap-2 rounded-blob border-2 border-ink bg-white p-3 shadow-soft"
      : "absolute right-0 top-full z-40 mt-2 w-56 animate-rise space-y-1 rounded-2xl border-2 border-ink bg-white p-2 shadow-soft"}>
      {items.map((n, i) => {
        const on = isActive(pathname, n.href);
        const cls = `relative isolate flex min-h-12 items-center gap-3 rounded-xl px-3 py-2 font-display text-lg font-semibold ${on ? "text-sky-700" : "text-ink hover:bg-paper"}`;
        return (
          <li key={n.href}>
            {n.page ? (
              <a href={n.href} className={cls}><Icon name={n.icon} size={22} />{n.label}</a>
            ) : (
              <Link href={n.href} aria-current={on ? "page" : undefined} className={cls}>
                {on && <PaintBlob seed={i + 2} />}
                <Icon name={n.icon} size={22} />{n.label}
              </Link>
            )}
          </li>
        );
      })}
    </ul>
  );

  if (variant === "bar") {
    return (
      <div ref={ref}>
        <button type="button" aria-expanded={open} aria-controls={id} onClick={() => setOpen((o) => !o)}
          className={`flex min-h-16 w-full flex-col items-center justify-center gap-0.5 text-[12px] font-extrabold leading-[1.1] ${active || open ? "text-sky-700" : "text-ink-mute"}`}>
          <span className="relative isolate grid h-8 w-12 place-items-center">{(active || open) && <PaintBlob seed={5} />}<Icon name={open ? "x" : "more"} size={22} /></span>
          <span>More</span>
        </button>
        {open && links}
      </div>
    );
  }
  return (
    <div ref={ref} className="relative">
      <button type="button" aria-expanded={open} aria-controls={id} onClick={() => setOpen((o) => !o)}
        className={`relative isolate flex items-center gap-1 rounded-xl px-3 py-2 font-display text-[17px] font-semibold transition-colors ${active ? "text-sky-700" : "text-ink-soft hover:bg-white"}`}>
        {active && <PaintBlob seed={6} />}More <Icon name={open ? "chevronUp" : "chevronDown"} size={18} />
      </button>
      {open && links}
    </div>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() || "/";
  const focus = FOCUS_ROUTES.some((r) => pathname.startsWith(r));

  useEffect(() => {
    applyPreferences(readPreferences());
  }, []);

  if (focus) return <main id="main">{children}</main>;

  return (
    <div className="min-h-dvh">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-xl focus:bg-white focus:px-4 focus:py-2">Skip to content</a>
      <header className="no-print sticky top-0 z-30 border-b-2 border-sky-200 bg-paper/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-2 px-4 xl:gap-4">
          <Link href="/" aria-label="Avianaa home" className="flex min-h-11 shrink-0 items-center rounded-xl"><Logo /></Link>
          <nav aria-label="Main" className="ml-2 hidden flex-1 items-center gap-0.5 lg:flex">
            <LittleLearnersNavItem />
            {DESKTOP.map((n, i) => {
              const active = isActive(pathname, n.href);
              return (
                <Link key={n.href} href={n.href} aria-current={active ? "page" : undefined}
                  className={`relative isolate flex items-center gap-2 rounded-xl px-2 py-2 font-display text-[17px] font-semibold transition-colors xl:px-3 ${active ? "text-sky-700" : "text-ink-soft hover:bg-white"}`}>
                  {active && <PaintBlob seed={i} />}
                  <Icon name={n.icon} size={20} />{n.label}
                </Link>
              );
            })}
            <MoreMenu items={MORE_DESKTOP} pathname={pathname} variant="top" />
          </nav>
          <LittleLearnersHeaderButton />
        </div>
      </header>

      <main id="main" className="mx-auto max-w-6xl px-4 pb-32 pt-5 lg:pb-16">{children}</main>
      <DailyChallengeFab />

      <nav aria-label="Main" className="no-print pb-safe fixed inset-x-0 bottom-0 z-30 border-t-2 border-sky-200 bg-white lg:hidden">
        <ul className="mx-auto grid max-w-2xl grid-cols-7">
          {MOBILE.map((n, i) => {
            const active = isActive(pathname, n.href);
            return (
              <li key={n.href}>
                <Link href={n.href} aria-current={active ? "page" : undefined}
                  className={`flex min-h-16 flex-col items-center justify-center gap-0.5 px-0 text-[12px] font-extrabold leading-[1.1] ${active ? "text-sky-700" : "text-ink-mute"}`}>
                  <span className="relative isolate grid h-8 w-12 place-items-center">{active && <PaintBlob seed={i} />}<Icon name={n.icon} size={22} /></span>
                  <span className="text-center">{n.label}</span>
                </Link>
              </li>
            );
          })}
          <li><MoreMenu items={MORE_MOBILE} pathname={pathname} variant="bar" /></li>
        </ul>
      </nav>

      <footer className="no-print mx-auto max-w-6xl space-y-1 px-4 pb-28 text-sm text-ink-mute lg:pb-10">
        <p>For learning and fun. Content is general information for practice, not professional advice.</p>
        <p className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span>© {new Date().getFullYear()} Aviana Creation. All rights reserved.</span>
          <Link className="link" href="/legal/">Terms &amp; Privacy</Link>
          <Link className="link" href="/settings/">Settings</Link>
        </p>
      </footer>
    </div>
  );
}
