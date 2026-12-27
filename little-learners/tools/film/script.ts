/**
 * Brave Heart Theater films, step 1: turns the stories into a narration script (who says what, in which voice).
 * The films use made-up names only: the hero is Sagana; friends keep their story names (Sam, Gigi the Goat…).
 *
 *   npx vite-node little-learners/tools/film/print-script.ts > script.json
 */
import { EPISODES, fill, type Episode } from "../../src/stories";

export const HERO = { name: "Sagana", kind: "girl" as const };

/** Kokoro voices (Apache-2.0 model, run offline). One voice per character so children can tell who is talking. */
export const VOICES: Record<string, string> = {
  narrator: "af_heart",
  hero: "af_bella",
  Sam: "am_puck",
  Gigi: "bf_emma",
  Benny: "am_fenrir",
  Shelly: "af_sarah",
  Coco: "bf_isabella",
  Dot: "af_nicole",
  Chip: "bm_george",
  Finn: "am_michael",
  Dad: "bm_lewis",
  Mom: "af_kore",
};

/** Quotes the rules below would give to the wrong speaker. */
const OVERRIDES: Record<string, string> = { "Good game, Sam": "hero" };

const t = (s: string) => fill(s, HERO.name, HERO.kind);

/** Who is named in a stretch of narration: the hero ({N}, he/she), a friend by first name, Dad or Mom. */
function mentions(raw: string, ep: Episode): { who: string; at: number }[] {
  const names = [ep.palName, ep.pal2Name].filter(Boolean).map((n) => n!.split(" ")[0]);
  const out: { who: string; at: number }[] = [];
  const re = new RegExp(`\\{N\\}|\\{he\\}|\\{He\\}|\\b(${[...names, "Dad", "Mom"].join("|")})\\b`, "g");
  for (let m; (m = re.exec(raw)); ) out.push({ who: m[1] ?? "hero", at: m.index });
  return out;
}

function speakerFromAct(act: string, ep: Episode) {
  const m = /(?:talk|hop|shake|angry|breathe|nod|cry):(hero|pal2|pal)\b/.exec(act);
  if (!m) return "hero";
  if (m[1] === "hero") return "hero";
  return (m[1] === "pal" ? ep.palName : ep.pal2Name ?? ep.palName).split(" ")[0];
}

export interface Seg { voice: string; who: string; text: string }

/** Splits a line into narration and quoted speech, each with its voice. */
export function segments(raw: string, act: string, ep: Episode): Seg[] {
  const parts = raw.split('"');
  const segs: Seg[] = [];
  for (let i = 0; i < parts.length; i++) {
    const text = t(parts[i]).trim();
    if (!text) continue;
    if (i % 2 === 0) {
      segs.push({ voice: VOICES.narrator, who: "narrator", text });
      continue;
    }
    const before = mentions(parts[i - 1] ?? "", ep);
    const after = mentions(parts[i + 1] ?? "", ep);
    const forced = Object.entries(OVERRIDES).find(([k]) => text.startsWith(k))?.[1];
    const who = forced ?? before.at(-1)?.who ?? after[0]?.who ?? speakerFromAct(act, ep);
    segs.push({ voice: VOICES[who] ?? VOICES.narrator, who, text });
  }
  return segs;
}

export function buildScript() {
  return EPISODES.map((ep) => {
    const choiceAt = ep.beats.findIndex((b) => b.choice);
    const choice = ep.beats[choiceAt].choice!;
    return {
      id: ep.id,
      title: ep.title,
      choiceAt,
      intro: [{ voice: VOICES.narrator, who: "narrator", text: `Brave Heart Theater presents: ${ep.title}! Starring ${HERO.name}, and ${ep.palName}${ep.pal2Name ? `, and ${ep.pal2Name}` : ""}.` }],
      beats: ep.beats.map((b, i) => ({ i, caption: t(b.say), segs: segments(b.say, b.act ?? "", ep) })),
      options: choice.options.map((o) => ({ text: t(o.t), good: o.good, segs: [{ voice: VOICES.narrator, who: "narrator", text: o.good ? t(o.why) : `${t(o.why)} Try another choice.` }] })),
    };
  });
}

