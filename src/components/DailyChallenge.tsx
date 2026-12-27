"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { getProfile } from "@/lib/db";
import { dailyChallengeTarget } from "@/lib/quest";
import { Icon } from "./Icon";

/** Daily Challenge link target: 5 quick questions at the child's usual level. */
export function useDailyHref() {
  const [href, setHref] = useState("/quest/");
  useEffect(() => {
    getProfile().then((p) => {
      const t = dailyChallengeTarget(p.homeGrade);
      if (t) setHref(`/quest/play/?new=daily&subject=${t.subject}&grade=${t.grade}`);
    }, () => {});
  }, []);
  return href;
}

/** A sunny Daily Challenge card: shown on the home page and the Quest page (it used to float over every page). */
export function DailyChallengeCard({ done = false, className = "" }: { done?: boolean; className?: string }) {
  const href = useDailyHref();
  return (
    <Link href={href} className={`card group flex items-center gap-3 bg-sun-100 p-4 hover:bg-sun-200 ${className}`}>
      <span className="grid h-14 w-14 shrink-0 place-items-center rounded-full border-2 border-ink bg-sun-500 shadow-pop-sm transition-transform group-hover:rotate-12">
        <Icon name="star" size={30} className="animate-twinkle" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-display text-xl font-bold leading-tight">Daily Challenge</span>
        <span className="block text-sm font-semibold text-ink-soft">{done ? "Done today! Want another go?" : "5 quick questions. Can you get them all?"}</span>
      </span>
      <Icon name="arrowRight" className="shrink-0" />
    </Link>
  );
}
