"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Logo } from "./Brand";
import { Icon } from "./Icon";
import { applyPreferences, readPreferences } from "@/lib/preferences";

interface NavItem { href: string; label: string; icon: string }

/** Bottom bar on phones. */
const MOBILE: NavItem[] = [
  { href: "/", label: "Home", icon: "home" },
  { href: "/quest/", label: "Quest", icon: "quest" },
  { href: "/powers/", label: "Powers", icon: "shield" },
  { href: "/games/", label: "Games", icon: "gamepad" },
  { href: "/books/", label: "Books", icon: "book" },
];
/** Top bar on large screens. */
const DESKTOP: NavItem[] = [
  { href: "/", label: "Home", icon: "home" },
  { href: "/quest/", label: "Quest", icon: "quest" },
  { href: "/learn/", label: "Learn", icon: "learn" },
  { href: "/powers/", label: "Powers", icon: "shield" },
  { href: "/games/", label: "Games", icon: "gamepad" },
  { href: "/books/", label: "Books", icon: "book" },
];
const MORE_MOBILE: NavItem[] = [
  { href: "/learn/", label: "Learning Lab", icon: "learn" },
  { href: "/brain-gym/", label: "Brain Gym", icon: "brain" },
  { href: "/diary/", label: "My Diary", icon: "diary" },
  { href: "/progress/", label: "My Progress", icon: "progress" },
  { href: "/grown-ups/", label: "Grown-ups", icon: "settings" },
];
const MORE_DESKTOP: NavItem[] = MORE_MOBILE.filter((n) => !["/learn/", "/grown-ups/"].includes(n.href));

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
      {items.map((n) => {
        const on = isActive(pathname, n.href);
        return (
          <li key={n.href}>
            <Link href={n.href} aria-current={on ? "page" : undefined}
              className={`flex min-h-12 items-center gap-3 rounded-xl px-3 py-2 font-display text-lg font-semibold ${on ? "bg-grape-100 text-grape-700" : "text-ink hover:bg-paper"}`}>
              <Icon name={n.icon} size={22} />{n.label}
            </Link>
          </li>
        );
      })}
    </ul>
  );

  if (variant === "bar") {
    return (
      <div ref={ref}>
        <button type="button" aria-expanded={open} aria-controls={id} onClick={() => setOpen((o) => !o)}
          className={`flex min-h-16 w-full flex-col items-center justify-center gap-0.5 text-[12px] font-extrabold leading-[1.1] ${active || open ? "text-grape-600" : "text-ink-mute"}`}>
          <span className={`grid h-8 w-11 place-items-center rounded-full transition-colors ${active || open ? "bg-grape-100" : ""}`}><Icon name={open ? "x" : "more"} size={22} /></span>
          <span>More</span>
        </button>
        {open && links}
      </div>
    );
  }
  return (
    <div ref={ref} className="relative">
      <button type="button" aria-expanded={open} aria-controls={id} onClick={() => setOpen((o) => !o)}
        className={`flex items-center gap-1 rounded-xl px-3 py-2 font-display text-[17px] font-semibold transition-colors ${active ? "bg-grape-100 text-grape-700" : "text-ink-soft hover:bg-white"}`}>
        More <Icon name={open ? "chevronUp" : "chevronDown"} size={18} />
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
      <header className="no-print sticky top-0 z-30 border-b-2 border-paper-line bg-paper/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-4 px-4">
          <Link href="/" aria-label="Avianaa home" className="flex min-h-11 items-center rounded-xl"><Logo /></Link>
          <nav aria-label="Main" className="ml-4 hidden flex-1 items-center gap-0.5 lg:flex">
            {DESKTOP.map((n) => {
              const active = isActive(pathname, n.href);
              return (
                <Link key={n.href} href={n.href} aria-current={active ? "page" : undefined}
                  className={`flex items-center gap-2 rounded-xl px-3 py-2 font-display text-[17px] font-semibold transition-colors ${active ? "bg-grape-100 text-grape-700" : "text-ink-soft hover:bg-white"}`}>
                  <Icon name={n.icon} size={20} />{n.label}
                </Link>
              );
            })}
            <MoreMenu items={MORE_DESKTOP} pathname={pathname} variant="top" />
          </nav>
          <Link href="/grown-ups/" className="ml-auto flex min-h-11 items-center gap-2 rounded-xl px-3 py-2 text-sm font-bold text-ink-soft hover:bg-white lg:ml-0" aria-current={isActive(pathname, "/grown-ups/") ? "page" : undefined}>
            <Icon name="settings" size={18} /> <span>Grown-ups</span>
          </Link>
        </div>
      </header>

      <main id="main" className="mx-auto max-w-6xl px-4 pb-32 pt-5 lg:pb-16">{children}</main>

      <nav aria-label="Main" className="no-print pb-safe fixed inset-x-0 bottom-0 z-30 border-t-2 border-ink bg-white lg:hidden">
        <ul className="mx-auto grid max-w-2xl grid-cols-6">
          {MOBILE.map((n) => {
            const active = isActive(pathname, n.href);
            return (
              <li key={n.href}>
                <Link href={n.href} aria-current={active ? "page" : undefined}
                  className={`flex min-h-16 flex-col items-center justify-center gap-0.5 px-0 text-[12px] font-extrabold leading-[1.1] ${active ? "text-grape-600" : "text-ink-mute"}`}>
                  <span className={`grid h-8 w-11 place-items-center rounded-full transition-colors ${active ? "bg-grape-100" : ""}`}><Icon name={n.icon} size={22} /></span>
                  <span className="text-center">{n.label}</span>
                </Link>
              </li>
            );
          })}
          <li><MoreMenu items={MORE_MOBILE} pathname={pathname} variant="bar" /></li>
        </ul>
      </nav>

      <footer className="no-print mx-auto max-w-6xl space-y-1 px-4 pb-28 text-sm text-ink-mute lg:pb-10">
        <p>Avianaa is free, has no ads and no accounts. Learning progress is saved only on this device. <Link className="link" href="/grown-ups/#privacy">Privacy</Link></p>
        <p>© {new Date().getFullYear()} Avianaa.com · Aviana Creation. All rights reserved.</p>
      </footer>
    </div>
  );
}
