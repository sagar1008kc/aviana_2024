# Avianaa — Quizzy Quest: Phase 0 plan & architecture

This document covers the eight Phase 0 deliverables from the product brief and records what was built in this release.

## 1. Repository assessment

The `sagar1008kc/avianaa` repository was **empty** at the start of this work (no commits, no existing UI or architecture). There was nothing to migrate or keep compatible with, so this release establishes the foundation from scratch, following the preferred stack in the brief.

Decisions that follow from the brief's constraints:

| Constraint | Decision |
|---|---|
| No login, accounts, payments or ads | No backend in this release. The app is a **static export** (`next build` → `out/`) that can be hosted on any static host or CDN at avianaa.com. |
| Progress stored locally | IndexedDB (via `idb`) for all learning data; `localStorage` only for display preferences. |
| No AI at runtime | Questions come from versioned, validated JSON banks. Scoring, mastery and recommendations are deterministic TypeScript. |
| Python/FastAPI/Pydantic "where a backend is needed" | No runtime backend is needed yet. Python + Pydantic is used where it adds value today: an offline **content-tools** pipeline (schema validation and review-gated AI drafting). A FastAPI sync service can be added later behind the storage repository layer. |

## 2. Product architecture

```
┌──────────────────────────── Browser (static Next.js app) ─────────────────────────────┐
│  UI routes (src/app)  ──►  Orchestration (src/lib/quest.ts)                           │
│                             │                                                         │
│        ┌────────────────────┼─────────────────────────┬─────────────────────────┐     │
│        ▼                    ▼                         ▼                         ▼     │
│  Question engine      Timer (timestamps)      Scoring & completion     Skill analysis │
│  engine.ts            timer.ts                scoring.ts, progression  analysis.ts    │
│        │                                                                              │
│        ▼                                                                              │
│  Content (src/content): subjects, levels, skills, blueprints, lessons, banks (JSON)   │
│        │                                                                              │
│  Storage repository (src/lib/db.ts) ──► IndexedDB "avianaa"  (+ backup.ts export/import)│
└───────────────────────────────────────────────────────────────────────────────────────┘

Offline authoring (never shipped to children):
  scripts/generate-banks.ts   → template-generated math banks + hand-authored science
  scripts/validate-content.ts → blueprint/bank/lesson checks
  content-tools/ (Python)     → Pydantic schemas, bank validation, review-gated AI drafts
```

Key modules:

- **`src/content/`** — all content is data: `catalog.ts` (subjects, 12 levels, assessment rules), `skills.ts` (skills with standards codes + assessment blueprints), `lessons.ts`, `diary.ts`, `brain-gym.ts`, `banks/*.json` (lazy-loaded per subject/grade).
- **`src/lib/engine.ts`** — blueprint-driven assembly. Exact per-skill counts and difficulty mixes, no duplicates, unseen-first for Mastery Challenges, easy→hard ordering, seeded shuffling of questions/options/ordering items.
- **`src/lib/content-validation.ts`** — the availability gate. A level opens only when the blueprint totals the level's question count **and** the bank has enough *approved* questions for every slot. Never pads.
- **`src/lib/timer.ts`** — remaining time is always recomputed from `startedAt`, `pausedMs`, `pausedAt` and the limit. Survives refresh, sleep and throttled tabs. Breaks pause the clock.
- **`src/lib/scoring.ts` / `progression.ts`** — scoring, threshold and topic-minimum completion rules, daily retake cap, certificate issuance.
- **`src/lib/analysis.ts`** — explainable skill labels, long-term mastery rules, learn → practice → check recommendations.

## 3. Navigation & screen structure

Child navigation (bottom tab bar on mobile, top bar on desktop): **Home · Quest · Learn · Brain Gym · Diary · Progress**. A separate **Grown-ups** link (behind a simple "what is 7 × 8?" check, clearly labelled as not a password).

| Route | Screen |
|---|---|
| `/` | Daily dashboard: Today's Mission, This week, Continue Learning, Quizzy Quest, Today's Challenge, Learning Lab, Brain Gym, Progress, Certificates, Diary |
| `/quest/` | Quizzy Quest hero, subject picker (core + additional), 12-level map with availability & completion |
| `/quest/briefing/?subject&grade` | Level details, instructions, formats; Explore / Level or Mastery Challenge / Practice Again; resume |
| `/quest/play/?id` (or `?new=mode&…`) | Focused player — **no app navigation**. Timer, progress, navigator, flags, breaks, review & submit |
| `/quest/results/?id` | Score, stats, completion status, skill and topic performance, learning path, answers & explanations |
| `/learn/`, `/learn/skill/?id` | Learning Lab: recommendations + 9-step lessons (meaning, why, idea, example, everyday, interactive, quick practice, mini quiz, mastery check) |
| `/brain-gym/` | Patterns, Memory, Odd One Out, Word Builder, Logic Lab, Imagine It |
| `/diary/`, `/diary/entry/` | Templates, list/calendar, search, filter, mood, tags, stickers, drawing, print, export |
| `/progress/` | Levels, skills, certificates library, Brain Gym, learning history |
| `/certificates/view/?id` | Printable certificate (print / save as PDF, export info) |
| `/grown-ups/` | Learner settings, extended time, daily plan, display, backup / restore / delete, privacy, availability table |

Query-string routes (instead of dynamic segments) keep the app a pure static export.

## 4. Question & assessment data model

See `src/content/types.ts` (TypeScript) and `content-tools/avianaa_content/models.py` (Pydantic). Every question carries: id, subject, grade, topic, learning objective, skill, difficulty (1–3), type, style, prompt, optional passage/media (declarative SVG illustrations with alt text), options/items, answer key, explanation, hint, estimated time, standards alignment, content version and publication status.

**Interaction types:** multiple choice, multiple select, true/false, fill in the blank, numeric, matching (select-based), ordering (up/down buttons — the accessible alternative to drag-and-drop).

**Styles** layer the brief's richer list on top: word problem, reading comprehension, diagram, image-based, interactive math, logic puzzle, scenario, code sequencing.

**Assessment blueprint** — per subject and grade: per-skill counts, optional difficulty mix, optional threshold or topic-minimum overrides, standards framework and version.

**Attempt** (`src/lib/types.ts`) — mode, seed, question ids, option and item orders, responses, checked/hint flags, flags, current index, timer timestamps, breaks, status and result.

## 5. Grade-level curriculum structure

`Subject → Level (= Grade 1–12) → Skill (topic, objective, standards[]) → Questions + Lesson`, plus a blueprint per subject/grade.

Standards codes are stored with each skill and question: CCSS Mathematics (e.g. `CCSS.MATH.3.NF.A.3`) and NGSS (e.g. `NGSS.3-PS2-1`). State-specific mappings can be added as additional codes without changing the model. The app never claims official approval or universal state alignment.

**Content available in this release** (only complete, validated banks are opened):

| Bank | Level | Questions in bank | Blueprint | Method |
|---|---|---|---|---|
| Math Grade 1 | 1 | 177 | 35 across 6 skills | Template-generated, answers computed |
| Math Grade 3 | 3 | 247 | 35 across 7 skills | Template-generated, answers computed |
| Math Grade 5 | 5 | 252 | 50 across 7 skills | Template-generated, answers computed |
| Science Grade 3 | 3 | 40 | 35 across 5 skills | Hand-authored |

All other subject/level combinations display "being built" and cannot be started.

## 6. Local persistence design

IndexedDB database `avianaa` (version 1):

| Store | Key | Indexes | Holds |
|---|---|---|---|
| `attempts` | `id` | `[subject, grade]`, `status` | every Explore, Challenge, Practice, Mastery, skill-check and daily attempt |
| `certificates` | `id` | — | issued certificates |
| `diary` | `id` | `date` | diary entries (incl. drawing PNG data URL) |
| `brainGym` | `id` | `date` | workout results |
| `meta` | `key` | — | profile (display name, home grade, time multiplier, daily plan, hints) and flags |

- **Autosave:** the player debounces writes (250 ms) and flushes on `pagehide` / `visibilitychange`. The diary autosaves after 500 ms.
- **Backup:** `{ format: "avianaa-backup", schemaVersion, exportedAt, data: {store: records[]} }`. Imports are validated before touching the database (format, version, required keys), then **merge** (upsert) or **replace**.
- **Delete:** one transaction clears every store, and preferences are reset.
- **Future sync:** UI code only talks to `src/lib/db.ts`, so an opt-in sync adapter can be added there without touching screens.

## 7. Visual design system

- **Canvas:** warm paper `#FFF8EE`; ink `#1D1640` text; 2px ink outlines with a solid "pop" drop shadow, giving a sticker-book feel rather than a generic template.
- **Type:** Fredoka (display, rounded and friendly) + Nunito (body), self-hosted via `@fontsource`.
- **Palette:** grape (primary), sun, coral, mint, sky, berry, leaf, ocean, amber, slate. Each has a 600/700 shade for AA-contrast text. Every subject owns one accent.
- **Mascot:** **Quizzy**, an original round star-antenna explorer drawn in SVG, with moods: happy, cheer, think, calm, wave.
- **Components:** `btn` (primary/sun/mint/ghost/danger), `card`/`card-flat`, chips, rings, progress bars, native `<dialog>` modals, a mastery chip, subject icons, an SVG icon set.
- **Illustrations as data:** clocks, fraction bars and circles, base-ten blocks, arrays, grids, prisms, coordinate planes and science scenes are rendered from question metadata, with alt text.
- **Motion:** small, meaningful animations (pop, rise, float). These are disabled for `prefers-reduced-motion` or the in-app "Reduced" setting.
- **Accessibility:** 44px+ touch targets, visible focus rings, skip link, radio/checkbox semantics for answers, live regions for timer warnings and feedback, larger-text option. axe (WCAG 2 A/AA) runs in end-to-end tests.

## 8. Phase plan & status

| Phase | Scope | Status in this release |
|---|---|---|
| 0 | Inspect & plan | ✅ This document |
| 1 | Quizzy Quest foundation: homepage, subject/grade selection, 12-level interface, instructions, question engine, timer, answers, results, local persistence | ✅ Done |
| 2 | Topic & skill analysis, Learning Lab lessons, targeted practice, retakes, mastery progression | ✅ Done for every skill in the four banks |
| 3 | Completion rules, certificates, certificate library, progress dashboard, history, export/import | ✅ Done |
| 4 | Diary (5 templates, calendar, prompts, drawing) and Brain Gym (6 activities, tracking) | ✅ Done |
| 4b | **Superpower Academy** (life skills): 18 powers, 13 mini-game types, tiered badges with spaced review, ranks, Champion certificate | ✅ Done |
| 5 | Subject expansion (ELA, Social Studies, CS, Digital, Financial Literacy, more grades) | ⏳ Framework ready; banks not yet written |
| 6 | Personalised daily learning, simulations, CMS, optional sync | ⏳ Not started (Today's Challenge and Mission are a first step) |

### Adding a new bank (e.g. Grade 4 Math)

1. Add skills and a blueprint in `src/content/skills.ts`. Blueprint counts must total the level's count (50 for Grade 4).
2. Add a lesson per skill in `src/content/lessons.ts`.
3. Author or generate the questions (`scripts/generators/…` or `scripts/authored/…`) and register them in `scripts/generate-banks.ts`. Run `npm run content:generate`.
4. Register the JSON loader in `src/content/banks/index.ts`.
5. Run `npm run content:validate`, `npm test` and `python3 content-tools/validate_banks.py`. The level opens automatically once validation passes.

## Superpower Academy (life skills)

- **Content:** `src/content/powers/` holds 12 book-chapter powers (`book.ts`) and 6 new ones (`extra.ts`): Inner Coach, Wait Wizard, Team Captain, Needs Ninja, Saving Superstar and Smart Shopper. Each has a scene, 3 power tips, a training activity, 4 scenario questions with per-choice feedback, "I can" statements, a real-life mission and research notes for grown-ups.
- **Journey (`/powers/play/`):** Scene (interactive choices with reacting characters) → Power cards (flip) → Train (one of 13 mini-game types in `PowerActivities.tsx`) → Boss Challenge → Mission.
- **Badges (`src/lib/powers.ts`):**
  - Bronze: scene + training.
  - Silver: Boss Challenge, 3 of 4 right on the first try.
  - Gold: a mission confirmed by a grown-up, plus a Power-Up review passed on a later calendar day.
  - Points and ranks run from Rookie to Legend. Champion = all powers at silver or better.
- **Storage:** IndexedDB v2 adds a `powers` store. Upgrading from v1 keeps all existing data, and backups include it.
- **Safety:** body safety, stranger safety and after-scary-events powers start with a "with a grown-up" step. No child free-text is requested there, and the phone-number practice is never stored. "Read to me" uses on-device voices only.
