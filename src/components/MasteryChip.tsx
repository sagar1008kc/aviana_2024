import type { MasteryStatus } from "@/lib/analysis";
import { Icon } from "./Icon";

export const MASTERY_STYLE: Record<MasteryStatus, { label: string; cls: string; icon: string }> = {
  mastered: { label: "Mastered", cls: "border-mint-600 bg-mint-100 text-mint-700", icon: "trophy" },
  "almost-mastered": { label: "Almost there", cls: "border-sky-600 bg-sky-100 text-sky-700", icon: "star" },
  developing: { label: "Developing", cls: "border-sun-700 bg-sun-100 text-sun-700", icon: "sparkle" },
  "needs-practice": { label: "Needs practice", cls: "border-coral-600 bg-coral-100 text-coral-700", icon: "target" },
  "not-started": { label: "Not started", cls: "border-ink/20 bg-white text-ink-mute", icon: "play" },
};

export function MasteryChip({ status }: { status: MasteryStatus }) {
  const s = MASTERY_STYLE[status];
  return <span className={`chip border-2 ${s.cls}`}><Icon name={s.icon} size={14} />{s.label}</span>;
}
