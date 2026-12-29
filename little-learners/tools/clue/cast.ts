/**
 * Clue Club voice casting: which Kokoro voice reads each part. Children's voices are a little higher in pitch
 * (same speed). Voices rotate inside a level so two children in one case never sound the same.
 */
import { LEVELS, type Level, type Suspect } from "../../src/clue/levels";

export interface Voice {
  voice: string;
  speed: number;
  pitch?: number;
}

export const CHIEF_VOICE: Voice = { voice: "af_heart", speed: 0.95 };

const POOLS: Record<string, Voice[]> = {
  "kid-f": [{ voice: "af_bella", speed: 1, pitch: 1.12 }, { voice: "af_sky", speed: 1, pitch: 1.1 }, { voice: "af_nova", speed: 1, pitch: 1.14 }, { voice: "af_kore", speed: 1, pitch: 1.14 }],
  "kid-m": [{ voice: "am_puck", speed: 1, pitch: 1.14 }, { voice: "am_echo", speed: 1, pitch: 1.14 }, { voice: "am_liam", speed: 1, pitch: 1.14 }, { voice: "am_fenrir", speed: 1, pitch: 1.2 }],
  "teen-f": [{ voice: "af_aoede", speed: 1, pitch: 1.04 }, { voice: "af_nicole", speed: 1 }],
  "teen-m": [{ voice: "am_puck", speed: 1, pitch: 1.05 }, { voice: "am_echo", speed: 1, pitch: 1.05 }],
  "adult-f": [{ voice: "af_sarah", speed: 0.98 }, { voice: "af_kore", speed: 0.97 }, { voice: "af_aoede", speed: 0.98 }, { voice: "bf_emma", speed: 0.96 }],
  "adult-m": [{ voice: "am_michael", speed: 0.96 }, { voice: "am_fenrir", speed: 0.97 }, { voice: "bm_lewis", speed: 0.96 }, { voice: "am_onyx", speed: 0.96 }],
  "elder-f": [{ voice: "bf_isabella", speed: 0.9 }],
  "elder-m": [{ voice: "bm_george", speed: 0.9 }],
};

const F = new Set("ava mia zoe lily isla ms-rose priya ella ruby nia luna chef ivy gran maya cleo mum aisha nana kira rosa pia aunt bea zara june lucy vera kit nova tia wren lola hana cara gemma uma kim rosie".split(" "));

export function gender(s: Suspect): "f" | "m" {
  return F.has(s.id) ? "f" : "m";
}

/** The voice for each speaking suspect in a level. */
export function castLevel(level: Level): Record<string, Voice> {
  const used: Record<string, number> = {};
  const out: Record<string, Voice> = {};
  for (const s of level.suspects) {
    if (!s.look) continue;
    const key = `${s.look.age}-${gender(s)}`;
    const pool = POOLS[key];
    const i = used[key] ?? 0;
    used[key] = i + 1;
    out[s.id] = pool[(i + level.n) % pool.length];
  }
  return out;
}

export const castAll = () => Object.fromEntries(LEVELS.map((l) => [l.id, castLevel(l)]));
