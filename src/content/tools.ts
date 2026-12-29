/** Handy tools for kids. Everything runs in the browser. */
export interface ToolInfo {
  slug: string;
  title: string;
  blurb: string;
  emoji: string;
  /** Tile background. */
  color: string;
}

export const TOOLS: ToolInfo[] = [
  // Learning tools first, everyday helpers after.
  { slug: "times-tables", title: "Times Tables", blurb: "Explore the 1–12 times tables and practice.", emoji: "✖️", color: "bg-sun-100" },
  { slug: "story-spinner", title: "Story Spinner", blurb: "Spin a hero, a place and a problem, then write your own story.", emoji: "📝", color: "bg-coral-100" },
  { slug: "timer", title: "Timer & Stopwatch", blurb: "Count down homework time or time a race.", emoji: "⏱️", color: "bg-sky-100" },
  { slug: "calculator", title: "Calculator", blurb: "Add, subtract, multiply and divide.", emoji: "🧮", color: "bg-grape-100" },
  { slug: "converter", title: "Unit Converter", blurb: "Change cm to inches, kg to pounds and more.", emoji: "📏", color: "bg-mint-100" },
];

export const getTool = (slug: string) => TOOLS.find((t) => t.slug === slug);
