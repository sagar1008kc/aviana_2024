/**
 * Clue Club: the ten cases as plain data, with no drawing or game state.
 *
 * One source of truth: every drawn detail, every caption and every answer check comes from the
 * attributes below. A candidate is right when it agrees with the evidence (`target`) on every
 * attribute; `answer` is only the authoring key, and the unit tests check that the evidence picks
 * exactly that one candidate. The pipe and robot cases derive their attributes from the pipe map and
 * the robot program, which the drawing and the reveal also use.
 */

export type Val = string | number | boolean;
export type Attrs = Record<string, Val>;

export type CaseKind = "kite" | "shoe" | "play" | "bags" | "books" | "puppet" | "pipes" | "museum" | "robot" | "lantern";

export interface Candidate {
  id: string;
  /** Short name on buttons, e.g. "Red kite". */
  label: string;
  attrs: Attrs;
  /** Shown after a wrong check: a specific mismatch, without giving the answer away. */
  feedback: string;
  /** For wrong candidates: the plausible detail they share with the evidence. */
  shares?: string;
}

export interface View {
  id: string;
  label: string;
  /** Attributes a child can see in this view (only these are captioned). */
  shows: string[];
}

export interface ClueDef {
  id: string;
  label: string;
  /** Evidence attributes this clue shows. */
  shows: string[];
  /** Opening words of the caption; the observed details follow. */
  lead: string;
  /** An extra fixed observation (e.g. a script or a rule). */
  note?: string;
}

export interface GuidedStep {
  text: string;
  /** The clue to show for this step. */
  clue?: string;
  /** Attribute compared in this step: candidates that disagree are crossed out. */
  attr?: string;
}

export interface CaseDef {
  id: string;
  n: number;
  kind: CaseKind;
  title: string;
  difficulty: string;
  question: string;
  /** One inline cue for the first case. */
  cue?: string;
  noun: string;
  /** How each attribute reads in a caption. */
  phrase: Record<string, (v: Val) => string>;
  target: Attrs;
  candidates: Candidate[];
  clues: ClueDef[];
  /** Inspection views for candidates. */
  views: View[];
  answer: string;
  hint: string;
  explanation: string;
  guided: GuidedStep[];
  /** For the casebook stamp. */
  stamp: string;
}

// ───────────────────────── pipe map (case 7) ─────────────────────────

export type Pt = [number, number];
export interface Pipe {
  id: string;
  /** Points along the pipe; each point is a joint where other pipes may connect. */
  pts: Pt[];
  /** A valve on this pipe, placed at its middle. */
  valve?: { open: boolean; name: string };
}
export interface PipeMap {
  cols: number;
  rows: number;
  tanks: { id: string; name: string; shape: "star" | "circle" | "triangle"; at: Pt }[];
  pots: { id: string; name: string; at: Pt }[];
  pipes: Pipe[];
  /** Where one pipe crosses over another without joining. */
  bridges: { at: Pt; over: string; under: string }[];
}

export const PIPE_MAP: PipeMap = {
  cols: 7,
  rows: 6,
  tanks: [
    { id: "star", name: "star tank", shape: "star", at: [0, 0] },
    { id: "circle", name: "circle tank", shape: "circle", at: [2, 0] },
    { id: "triangle", name: "triangle tank", shape: "triangle", at: [6, 0] },
  ],
  pots: [
    { id: "tulip", name: "tulip", at: [2, 5] },
    { id: "daisy", name: "daisy", at: [3, 5] },
    { id: "fern", name: "fern", at: [5, 5] },
    { id: "cactus", name: "cactus", at: [6, 5] },
  ],
  pipes: [
    { id: "star-down", pts: [[0, 0], [0, 2]] },
    { id: "star-across", pts: [[0, 2], [4, 2]] },
    { id: "left-branch", pts: [[4, 2], [4, 3], [3, 3]], valve: { open: false, name: "left valve" } },
    { id: "daisy-drop", pts: [[3, 3], [3, 5]] },
    { id: "right-branch", pts: [[4, 2], [5, 2]], valve: { open: true, name: "right valve" } },
    { id: "fern-drop", pts: [[5, 2], [5, 5]] },
    { id: "circle-line", pts: [[2, 0], [2, 5]] },
    { id: "triangle-line", pts: [[6, 0], [6, 5]] },
  ],
  bridges: [{ at: [2, 2], over: "star-across", under: "circle-line" }],
};

const key = (p: Pt) => `${p[0]},${p[1]}`;

/** Joints: only the end points of pipes (and their corners) connect. A crossing in the middle of two pipes does not. */
export function pipeGraph(map: PipeMap) {
  const adj = new Map<string, { to: string; pipe: Pipe }[]>();
  const link = (a: Pt, b: Pt, pipe: Pipe) => {
    for (const [x, y] of [[a, b], [b, a]] as [Pt, Pt][]) {
      const list = adj.get(key(x)) ?? [];
      list.push({ to: key(y), pipe });
      adj.set(key(x), list);
    }
  };
  for (const p of map.pipes) for (let i = 0; i + 1 < p.pts.length; i++) link(p.pts[i], p.pts[i + 1], p);
  return adj;
}

/** Every joint water reaches from a tank, and the route to each one (closed valves stop the water). */
export function flowFrom(map: PipeMap, tankId: string) {
  const tank = map.tanks.find((t) => t.id === tankId)!;
  const adj = pipeGraph(map);
  const prev = new Map<string, string | null>([[key(tank.at), null]]);
  const queue = [key(tank.at)];
  while (queue.length) {
    const cur = queue.shift()!;
    for (const e of adj.get(cur) ?? []) {
      if (e.pipe.valve && !e.pipe.valve.open) continue;
      if (prev.has(e.to)) continue;
      prev.set(e.to, cur);
      queue.push(e.to);
    }
  }
  const route = (to: Pt): Pt[] => {
    const out: Pt[] = [];
    let k: string | null | undefined = key(to);
    if (!prev.has(k)) return [];
    while (k) {
      const [x, y] = k.split(",").map(Number);
      out.unshift([x, y]);
      k = prev.get(k);
    }
    return out;
  };
  return { reaches: (p: Pt) => prev.has(key(p)), route };
}

/** Which tank's water reaches a pot ("none" if no tank does). */
export function potSource(map: PipeMap, potId: string): string {
  const pot = map.pots.find((p) => p.id === potId)!;
  const tanks = map.tanks.filter((t) => flowFrom(map, t.id).reaches(pot.at));
  return tanks.length === 1 ? tanks[0].id : tanks.length ? "many" : "none";
}

/** Points where two pipe segments cross without a shared joint. Every one must be a declared bridge. */
export function pipeCrossings(map: PipeMap): { at: Pt; a: string; b: string }[] {
  const segs: { a: Pt; b: Pt; id: string }[] = [];
  for (const p of map.pipes) for (let i = 0; i + 1 < p.pts.length; i++) segs.push({ a: p.pts[i], b: p.pts[i + 1], id: p.id });
  const out: { at: Pt; a: string; b: string }[] = [];
  for (let i = 0; i < segs.length; i++)
    for (let j = i + 1; j < segs.length; j++) {
      const s = segs[i], t = segs[j];
      const sh = s.a[1] === s.b[1], th = t.a[1] === t.b[1];
      if (sh === th) continue;
      const h = sh ? s : t, v = sh ? t : s;
      const x = v.a[0], y = h.a[1];
      const inH = x > Math.min(h.a[0], h.b[0]) && x < Math.max(h.a[0], h.b[0]);
      const inV = y > Math.min(v.a[1], v.b[1]) && y < Math.max(v.a[1], v.b[1]);
      if (inH && inV) out.push({ at: [x, y], a: h.id, b: v.id });
    }
  return out;
}

// ───────────────────────── robot (case 9) ─────────────────────────

export type Dir = "up" | "right" | "down" | "left";
export type Move = { kind: "forward"; n: number } | { kind: "turn"; to: "left" | "right" };
export interface RobotState {
  col: number; // 0 = A
  row: number; // 0 = row 1 (top)
  dir: Dir;
}
export const ROBOT = {
  size: 4,
  start: { col: 1, row: 2, dir: "up" } as RobotState, // B3 facing up
  program: [
    { kind: "forward", n: 1 },
    { kind: "turn", to: "right" },
    { kind: "forward", n: 2 },
    { kind: "turn", to: "left" },
  ] as Move[],
};
const DIRS: Dir[] = ["up", "right", "down", "left"];
const STEP: Record<Dir, [number, number]> = { up: [0, -1], right: [1, 0], down: [0, 1], left: [-1, 0] };

export const tileName = (s: { col: number; row: number }) => `${"ABCD"[s.col]}${s.row + 1}`;

/** One move. Forward stops at the edge of the board; turns happen in place. */
export function applyMove(s: RobotState, m: Move, size = ROBOT.size): RobotState {
  if (m.kind === "turn") {
    const i = DIRS.indexOf(s.dir);
    return { ...s, dir: DIRS[(i + (m.to === "right" ? 1 : 3)) % 4] };
  }
  let { col, row } = s;
  for (let k = 0; k < m.n; k++) {
    const nc = col + STEP[s.dir][0], nr = row + STEP[s.dir][1];
    if (nc < 0 || nr < 0 || nc >= size || nr >= size) break;
    col = nc;
    row = nr;
  }
  return { ...s, col, row };
}

/** Every state from the start through each card of the program. */
export function runProgram(start = ROBOT.start, program = ROBOT.program): RobotState[] {
  const out = [start];
  for (const m of program) out.push(applyMove(out[out.length - 1], m));
  return out;
}

export const moveText = (m: Move) => (m.kind === "forward" ? `Forward ${m.n}` : `Turn ${m.to}`);

// ───────────────────────── the cases ─────────────────────────

const yesNo = (yes: string, no: string) => (v: Val) => (v ? yes : no);

const ROBOT_END = tileName(runProgram()[ROBOT.program.length]);

const SCRIPT: { role: string; line: string }[] = [
  { role: "KING", line: "Someone help the King! My crown is stuck!" },
  { role: "BEAR", line: "I'll fetch the doctor for the poor bear!" },
  { role: "OWL", line: "Help, help! I can't find my way home!" },
  { role: "FOX", line: "The moon is up. Time for the big race!" },
];
export const PLAY_SCRIPT = SCRIPT;

const SHELF = { symbolOrder: ["leaf", "wave"], books: [
  { symbol: "leaf", n: 12 }, { symbol: "leaf", n: 13 }, { symbol: "leaf", n: 14 },
  { symbol: "wave", n: 13 }, { symbol: "wave", n: 14 }, null, { symbol: "wave", n: 16 }, { symbol: "wave", n: 17 },
] as ({ symbol: string; n: number } | null)[] };
export const BOOK_SHELF = SHELF;

function gapTarget() {
  const i = SHELF.books.indexOf(null);
  const l = SHELF.books[i - 1]!, r = SHELF.books[i + 1]!;
  return { symbol: l.symbol === r.symbol ? l.symbol : "?", number: (l.n + r.n) / 2 };
}

function says(role: string) {
  return SCRIPT.find((s) => s.role === role)!.line;
}

export const CASES: CaseDef[] = [
  {
    id: "kite", n: 1, kind: "kite", title: "The Torn Kite Photo", difficulty: "Easy", stamp: "🪁",
    question: "Which kite belongs in this photo?",
    cue: "Tap the torn photo.",
    noun: "kite",
    phrase: {
      bows: (v) => (v === 2 ? "two bows tied on the tail string" : "one bow tied on the tail string"),
      tail: (v) => (v === "split" ? "a tail that splits into two ends" : "a tail that ends in one straight ribbon"),
    },
    target: { bows: 2, tail: "split" },
    candidates: [
      { id: "red", label: "Red kite", attrs: { bows: 2, tail: "straight" }, feedback: "Both kites have two bows. Look where their tails end.", shares: "two bows" },
      { id: "blue", label: "Blue kite", attrs: { bows: 2, tail: "split" }, feedback: "" },
      { id: "yellow", label: "Yellow kite", attrs: { bows: 1, tail: "split" }, feedback: "Both tails split at the end. Now count the bows.", shares: "a split tail" },
    ],
    clues: [{ id: "photo", label: "Torn photo", shows: ["bows", "tail"], lead: "The torn photo shows the bottom of a kite tail:" }],
    views: [{ id: "close", label: "Knots and tail", shows: ["bows", "tail"] }],
    answer: "blue",
    hint: "Count the bows on the photo, then look at the very end of its tail.",
    explanation: "The photo shows two bows above a split tail. Only the blue kite has both, so the torn photo lines up with its tail.",
    guided: [
      { clue: "photo", attr: "bows", text: "The photo has two bows. Cross out any kite with one bow." },
      { clue: "photo", attr: "tail", text: "The photo's tail splits into two ends. Cross out any kite with a straight tail." },
    ],
  },
  {
    id: "shoe", n: 2, kind: "shoe", title: "The Footprint by the Paint", difficulty: "Easy", stamp: "👟",
    question: "Which shoe made this print?",
    noun: "shoe",
    phrase: {
      bars: (v) => `${v === 3 ? "three" : "two"} bars across the middle`,
      heel: (v) => `a ${v} shape at the heel`,
    },
    target: { bars: 3, heel: "star" },
    candidates: [
      { id: "green", label: "Green sneaker", attrs: { bars: 3, heel: "star" }, feedback: "" },
      { id: "orange", label: "Orange sneaker", attrs: { bars: 3, heel: "circle" }, feedback: "The bars match. Now look at the shape on the heel.", shares: "three bars" },
      { id: "purple", label: "Purple sneaker", attrs: { bars: 2, heel: "star" }, feedback: "Both heels have a star. Count the bars across the middle.", shares: "a star heel" },
    ],
    clues: [{ id: "print", label: "Paint print", shows: ["bars", "heel"], lead: "Under the paint mat is a print with" }],
    views: [
      { id: "side", label: "Side", shows: [] },
      { id: "sole", label: "Turn over", shows: ["bars", "heel"] },
    ],
    answer: "green",
    hint: "Turn each shoe over. Compare its bars and its heel with the print.",
    explanation: "The print has three bars and a star at the heel. Only the green sneaker's sole has both, so its stamp fits the print exactly.",
    guided: [
      { clue: "print", attr: "bars", text: "The print has three bars. Cross out the shoe with two." },
      { clue: "print", attr: "heel", text: "The print has a star at the heel. Cross out the shoe with a circle." },
    ],
  },
  {
    id: "play", n: 3, kind: "play", title: "Backstage at the School Play", difficulty: "Easy–medium", stamp: "🎭",
    question: "Who asked you to get the school nurse?",
    noun: "child",
    phrase: {
      line: (v) => `says "${v}"`,
      inScript: yesNo("Those words are printed in the script", "Those words are not printed in the script"),
      holding: yesNo("is holding the script open", "has put the script down on the floor"),
    },
    target: { inScript: false, holding: false },
    candidates: [
      { id: "leo", label: "Leo (King)", attrs: { line: says("KING"), inScript: true, holding: true }, feedback: "Leo asks for help, but find his words in the script. Is he acting?", shares: "asks for help" },
      { id: "maya", label: "Maya (Bear)", attrs: { line: says("BEAR"), inScript: true, holding: true }, feedback: "Maya talks about a doctor. Check the script: is that her line in the play?", shares: "talks about fetching a doctor" },
      { id: "jo", label: "Jo (Fox)", attrs: { line: "Can you get the nurse for me? I want help.", inScript: false, holding: false }, feedback: "" },
      { id: "sam", label: "Sam (Owl)", attrs: { line: says("OWL"), inScript: true, holding: true }, feedback: "Sam shouts for help. Look for Sam's words in the script.", shares: "shouts for help" },
    ],
    clues: [{ id: "script", label: "Rehearsal script", shows: [], lead: "The rehearsal script has four lines:", note: SCRIPT.map((s) => `${s.role}: "${s.line}"`).join(" ") }],
    views: [{ id: "talk", label: "Speech bubble", shows: ["line", "holding"] }],
    answer: "jo",
    hint: "Read the script. Then check whose words are not in it.",
    explanation: "Leo, Maya and Sam are saying lines printed in the script: they are acting. Jo put the script down and said something new, so Jo really wants the nurse.",
    guided: [
      { clue: "script", attr: "inScript", text: "Leo, Maya and Sam say lines printed in the script. They are rehearsing. Cross them out." },
      { attr: "holding", text: "Jo has put the script down. Jo is the only one who stopped acting." },
    ],
  },
  {
    id: "bags", n: 4, kind: "bags", title: "The Mixed-Up Lunch Bags", difficulty: "Medium", stamp: "🎒",
    question: "Which bag matches Mina's claim ticket?",
    noun: "bag",
    phrase: {
      patch: (v) => `a ${v} patch on the front`,
      pull: (v) => `a ${v} zipper pull`,
    },
    target: { patch: "leaf", pull: "square" },
    candidates: [
      { id: "bag1", label: "Bag 1", attrs: { patch: "moon", pull: "square" }, feedback: "The zipper pull matches. Look at the patch on the front.", shares: "a square zipper pull" },
      { id: "bag2", label: "Bag 2", attrs: { patch: "leaf", pull: "round" }, feedback: "The leaf patch matches. Turn the bag and look at the zipper pull.", shares: "a leaf patch" },
      { id: "bag3", label: "Bag 3", attrs: { patch: "moon", pull: "round" }, feedback: "Compare the patch and the zipper pull with the ticket. Neither matches.", shares: "the same blue bag" },
      { id: "bag4", label: "Bag 4", attrs: { patch: "leaf", pull: "square" }, feedback: "" },
    ],
    clues: [{ id: "ticket", label: "Claim ticket", shows: ["patch", "pull"], lead: "Mina's claim ticket shows" }],
    views: [
      { id: "front", label: "Front", shows: ["patch"] },
      { id: "top", label: "Turn around", shows: ["pull"] },
    ],
    answer: "bag4",
    hint: "The ticket shows two things. Check both on every bag.",
    explanation: "The ticket shows a leaf patch and a square zipper pull. Bag 4 is the only bag with both.",
    guided: [
      { clue: "ticket", attr: "patch", text: "The ticket has a leaf patch. Cross out the bags with a moon." },
      { clue: "ticket", attr: "pull", text: "The ticket has a square zipper pull. Cross out the bag with a round pull." },
    ],
  },
  {
    id: "books", n: 5, kind: "books", title: "The Book Cart Gap", difficulty: "Medium", stamp: "📚",
    question: "Which book belongs in the empty spot?",
    noun: "book",
    phrase: {
      symbol: (v) => `a ${v} symbol`,
      number: (v) => `the number ${v}`,
    },
    target: gapTarget(),
    candidates: [
      { id: "leaf15", label: "Leaf 15", attrs: { symbol: "leaf", number: 15 }, feedback: "The number fits the gap. Look at the symbols on both sides of it.", shares: "the number 15" },
      { id: "wave15", label: "Wave 15", attrs: { symbol: "wave", number: 15 }, feedback: "" },
      { id: "wave17", label: "Wave 17", attrs: { symbol: "wave", number: 17 }, feedback: "The wave matches. Which number comes between 14 and 16?", shares: "a wave symbol" },
      { id: "leaf16", label: "Leaf 16", attrs: { symbol: "leaf", number: 16 }, feedback: "16 is already next to the gap. Check the symbol and the number between 14 and 16.", shares: "a number next to the gap" },
    ],
    clues: [
      { id: "guide", label: "Shelf guide", shows: [], lead: "The shelf guide says:", note: "Books are grouped by symbol first: all leaf books, then all wave books. Inside each group they go in number order." },
      { id: "gap", label: "The gap", shows: ["symbol", "number"], lead: "The gap sits between wave 14 and wave 16, so the missing book has" },
    ],
    views: [{ id: "spine", label: "Spine", shows: ["symbol", "number"] }],
    answer: "wave15",
    hint: "Read the books on both sides of the gap. What symbol and number fit between them?",
    explanation: "The gap is inside the wave group, between 14 and 16. Wave 15 completes the run: wave 13, 14, 15, 16, 17.",
    guided: [
      { clue: "guide", attr: "symbol", text: "The gap is in the wave group. Cross out the leaf books." },
      { clue: "gap", attr: "number", text: "Between 14 and 16 comes 15. Cross out wave 17." },
    ],
  },
  {
    id: "puppet", n: 6, kind: "puppet", title: "The Puppet's Shadow", difficulty: "Medium", stamp: "🐉",
    question: "Which puppet made this shadow?",
    noun: "puppet",
    phrase: {
      facing: (v) => `facing ${v}`,
      tail: (v) => (v === "forked" ? "a forked tail" : "a round tail"),
      wing: (v) => (v === "raised" ? "one wing raised up" : "both wings down"),
    },
    target: { facing: "right", tail: "forked", wing: "raised" },
    candidates: [
      { id: "p1", label: "Puppet 1", attrs: { facing: "right", tail: "forked", wing: "raised" }, feedback: "" },
      { id: "p2", label: "Puppet 2", attrs: { facing: "left", tail: "forked", wing: "raised" }, feedback: "The tail and wing match. Which way does the head point?", shares: "forked tail and raised wing" },
      { id: "p3", label: "Puppet 3", attrs: { facing: "right", tail: "round", wing: "raised" }, feedback: "It faces the right way with a raised wing. Look at the tail tip.", shares: "facing right with a raised wing" },
      { id: "p4", label: "Puppet 4", attrs: { facing: "right", tail: "forked", wing: "down" }, feedback: "It faces right with a forked tail. Look at the wings.", shares: "facing right with a forked tail" },
    ],
    clues: [{ id: "shadow", label: "Frozen shadow", shows: ["facing", "tail", "wing"], lead: "The shadow on the curtain is" }],
    views: [{ id: "pose", label: "Puppet", shows: ["facing", "tail", "wing"] }],
    answer: "p1",
    hint: "Turn on the lamp. Compare three things: which way it faces, the tail and the wings.",
    explanation: "The shadow faces right, has a forked tail and one raised wing. Puppet 1 matches all three, so its shadow covers the frozen one exactly.",
    guided: [
      { clue: "shadow", attr: "facing", text: "The shadow faces right. Cross out the puppet facing left." },
      { clue: "shadow", attr: "tail", text: "The shadow has a forked tail. Cross out the round tail." },
      { clue: "shadow", attr: "wing", text: "The shadow has one wing raised. Cross out the puppet with both wings down." },
    ],
  },
  {
    id: "pipes", n: 7, kind: "pipes", title: "The Greenhouse Water Trail", difficulty: "Medium–hard", stamp: "🪴",
    question: "Which pot gets water from the star tank?",
    noun: "pot",
    phrase: {
      source: (v) => (v === "none" ? "no tank's water reaches it" : `water from the ${v} tank reaches it`),
    },
    target: { source: "star" },
    candidates: PIPE_MAP.pots.map((p) => ({
      id: p.id,
      label: p.name[0].toUpperCase() + p.name.slice(1),
      attrs: { source: potSource(PIPE_MAP, p.id) },
      feedback: {
        tulip: "The star pipe crosses the tulip's pipe at a bridge. Does water jump between pipes at a bridge?",
        daisy: "The daisy is on a branch of the star pipe. Check the valve on that branch.",
        fern: "",
        cactus: "The cactus pipe runs close to the fern. Follow it up: which tank does it start at?",
      }[p.id]!,
      shares: { tulip: "its pipe touches the star pipe at the bridge", daisy: "it is on a branch of the star pipe", cactus: "its pipe runs right beside the fern", fern: undefined }[p.id],
    })),
    clues: [
      { id: "rules", label: "How pipes work", shows: [], lead: "Pipe rules:", note: "At a bridge one pipe hops over the other: the water stays in its own pipe. An open valve (green, handle along the pipe) lets water through. A closed valve (red, handle across the pipe) stops it." },
      { id: "trace", label: "Trace the star pipe", shows: [], lead: "Follow the pipe from the star tank with the arrows." },
    ],
    views: [{ id: "pot", label: "Pot", shows: [] }],
    answer: "fern",
    hint: "Trace the star pipe. Stay on it at the bridge and check each valve at the fork.",
    explanation: "Star water goes over the bridge (it does not join the tulip's pipe). At the fork the left valve is closed and the right valve is open, so the water runs down to the fern.",
    guided: [
      { clue: "rules", text: "Start at the star tank and go down, then right along the pipe." },
      { clue: "rules", text: "At the bridge the star pipe hops over the tulip's pipe. The tulip gets circle-tank water, not star water." },
      { clue: "rules", text: "At the fork, the left valve is closed, so no water reaches the daisy. The right valve is open." },
      { clue: "rules", text: "The cactus pipe starts at the triangle tank. Only the fern is left." },
    ],
  },
  {
    id: "museum", n: 8, kind: "museum", title: "The Museum Delivery", difficulty: "Hard", stamp: "🪨",
    question: "Which cart delivered the moon rock?",
    noun: "cart",
    phrase: {
      crate: (v) => (v === "striped" ? "a striped crate" : "a plain crate"),
      seal: (v) => `a ${v} seal`,
      time: (v) => `arrived at ${v}`,
      beforeNoon: yesNo("that is before noon", "that is after noon"),
    },
    target: { crate: "striped", seal: "triangle", beforeNoon: true },
    candidates: [
      { id: "cartA", label: "Cart A", attrs: { crate: "plain", seal: "triangle", time: "10:50", beforeNoon: true }, feedback: "Its seal and time match the ticket. Compare its crate with the loading photo.", shares: "triangle seal, before noon" },
      { id: "cartB", label: "Cart B", attrs: { crate: "striped", seal: "circle", time: "11:05", beforeNoon: true }, feedback: "The crate and time fit. Look at the shape of its seal.", shares: "striped crate, before noon" },
      { id: "cartC", label: "Cart C", attrs: { crate: "striped", seal: "triangle", time: "12:20", beforeNoon: false }, feedback: "Stripes and triangle both match. Check its arrival time against noon.", shares: "striped crate and triangle seal" },
      { id: "cartD", label: "Cart D", attrs: { crate: "striped", seal: "triangle", time: "11:40", beforeNoon: true }, feedback: "" },
    ],
    clues: [
      { id: "photo", label: "Loading photo", shows: ["crate"], lead: "The loading photo shows the moon rock packed in" },
      { id: "ticket", label: "Receiving ticket", shows: ["seal", "beforeNoon"], lead: "The receiving ticket shows", note: "It says: Arrived before 12:00 noon." },
    ],
    views: [{ id: "cart", label: "Cart label", shows: ["crate", "seal", "time"] }],
    answer: "cartD",
    hint: "Flip between both records. Each cart must match the crate, the seal and the time.",
    explanation: "The photo shows a striped crate; the ticket shows a triangle seal and a time before noon. Cart D has stripes, a triangle seal and arrived at 11:40.",
    guided: [
      { clue: "photo", attr: "crate", text: "The photo shows a striped crate. Cross out the cart with a plain crate." },
      { clue: "ticket", attr: "seal", text: "The ticket shows a triangle seal. Cross out the circle seal." },
      { clue: "ticket", attr: "beforeNoon", text: "It arrived before noon. 12:20 is after noon: cross out that cart." },
    ],
  },
  {
    id: "robot", n: 9, kind: "robot", title: "The Robot's Last Stop", difficulty: "Hard", stamp: "🤖",
    question: "Where will Pip stop?",
    noun: "tile",
    phrase: { tile: (v) => `tile ${v}` },
    target: { tile: ROBOT_END },
    candidates: ["C2", "D2", "B2", "D3"].map((t) => ({
      id: t,
      label: `Tile ${t}`,
      attrs: { tile: t },
      feedback: {
        C2: "Pip goes forward two after turning right. Count both steps from B2.",
        B2: "B2 is where Pip is after the first card. Keep going: there are three more cards.",
        D3: "The last card is a turn. Does Pip move to a new tile when it turns?",
        D2: "",
      }[t]!,
      shares: { C2: "it is on Pip's path", B2: "Pip passes through it", D3: "it is in column D, where Pip ends", D2: undefined }[t],
    })),
    clues: [{ id: "program", label: "Program cards", shows: [], lead: "Pip starts on B3 facing up. The cards say:", note: ROBOT.program.map(moveText).join(", then ") + "." }],
    views: [{ id: "tile", label: "Tile", shows: ["tile"] }],
    answer: ROBOT_END,
    hint: "Move the practice marker one card at a time. Turns happen in place.",
    explanation: `Forward 1 takes Pip from B3 to B2. Turn right faces east. Forward 2 reaches ${ROBOT_END}. The last turn only changes the way Pip faces, so Pip stays on ${ROBOT_END}.`,
    guided: ROBOT.program.map((m, i) => {
      const s = runProgram()[i + 1];
      return { clue: "program", text: `Card ${i + 1}: ${moveText(m)}. Pip is now on ${tileName(s)}, facing ${s.dir}.` };
    }),
  },
  {
    id: "lantern", n: 10, kind: "lantern", title: "The Festival Lantern", difficulty: "Final case", stamp: "🏮",
    question: "Which crate should go to the Moon Stage?",
    noun: "crate",
    phrase: {
      cutout: (v) => `a ${v} cutout`,
      tassels: (v) => `${v === 2 ? "two tassels" : "one tassel"}`,
      gate: (v) => `a ${String(v).toUpperCase()} GATE tag`,
    },
    target: { cutout: "crescent", tassels: 2, gate: "east" },
    candidates: [
      { id: "crate1", label: "Crate 1", attrs: { cutout: "crescent", tassels: 1, gate: "east" }, feedback: "Crescent and east gate fit. Peek inside and count the tassels.", shares: "crescent cutout, east gate" },
      { id: "crate2", label: "Crate 2", attrs: { cutout: "star", tassels: 2, gate: "east" }, feedback: "Two tassels and the east gate fit. Compare the cutout with the stage sketch.", shares: "two tassels, east gate" },
      { id: "crate3", label: "Crate 3", attrs: { cutout: "crescent", tassels: 2, gate: "west" }, feedback: "Crescent and two tassels match. Read its gate tag, then the dispatch board.", shares: "crescent cutout, two tassels" },
      { id: "crate4", label: "Crate 4", attrs: { cutout: "crescent", tassels: 2, gate: "east" }, feedback: "" },
    ],
    clues: [
      { id: "sketch", label: "Stage sketch", shows: ["cutout"], lead: "The Moon Stage sketch shows a lantern with" },
      { id: "packing", label: "Packing photo", shows: ["tassels"], lead: "The packing photo of the Moon Stage lantern shows" },
      { id: "board", label: "Dispatch board", shows: ["gate"], lead: "The dispatch board says: Moon Stage, EAST GATE. Sun Stage, WEST GATE. So the crate needs", note: "" },
    ],
    views: [
      { id: "outside", label: "Outside", shows: ["cutout", "gate"] },
      { id: "inside", label: "Peek inside", shows: ["tassels"] },
    ],
    answer: "crate4",
    hint: "Pin all three clues. Then compare one crate at a time: cutout, tassels and gate.",
    explanation: "The sketch shows a crescent, the photo shows two tassels and the board sends the Moon Stage lantern to the east gate. Crate 4 has all three.",
    guided: [
      { clue: "sketch", attr: "cutout", text: "The sketch shows a crescent cutout. Cross out the star." },
      { clue: "packing", attr: "tassels", text: "The packing photo shows two tassels. Cross out the crate with one." },
      { clue: "board", attr: "gate", text: "The Moon Stage uses the east gate. Cross out the west-gate crate." },
    ],
  },
];

// ───────────────────────── checks and captions ─────────────────────────

/** Candidates that agree with the evidence on every attribute (computed, not from `answer`). */
export function solve(c: CaseDef): string[] {
  return c.candidates.filter((cand) => Object.entries(c.target).every(([k, v]) => cand.attrs[k] === v)).map((cand) => cand.id);
}

export function isCorrect(c: CaseDef, candidateId: string): boolean {
  const s = solve(c);
  return s.length === 1 && s[0] === candidateId;
}

/** The evidence attributes a candidate gets wrong. */
export function mismatches(c: CaseDef, candidateId: string): string[] {
  const cand = c.candidates.find((x) => x.id === candidateId);
  if (!cand) return [];
  return Object.entries(c.target).filter(([k, v]) => cand.attrs[k] !== v).map(([k]) => k);
}

const join = (xs: string[]) => (xs.length <= 1 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`);

export function clueCaption(c: CaseDef, clueId: string): string {
  const cl = c.clues.find((x) => x.id === clueId)!;
  const bits = cl.shows.map((k) => c.phrase[k](c.target[k]));
  return [cl.lead, bits.length ? `${join(bits)}.` : "", cl.note ?? ""].filter(Boolean).join(" ").replace(/:\s*\./, ":").trim();
}

export function candidateCaption(c: CaseDef, candidateId: string, viewId: string): string {
  const cand = c.candidates.find((x) => x.id === candidateId)!;
  const view = c.views.find((v) => v.id === viewId) ?? c.views[0];
  const bits = view.shows.filter((k) => k in cand.attrs).map((k) => c.phrase[k](cand.attrs[k]));
  if (c.kind === "play") return `${cand.label.split(" ")[0]} ${bits.join(" and ")}.`;
  if (!bits.length) return c.kind === "shoe" ? `${cand.label}, seen from the side. Turn it over to see the sole.` : `${cand.label}.`;
  return `${cand.label}: ${join(bits)}.`;
}

/** Candidates a guided comparison still keeps after the first `upTo` steps. */
export function guidedKeeps(c: CaseDef, upTo: number): string[] {
  let keep = c.candidates.map((x) => x.id);
  c.guided.slice(0, upTo).forEach((st, i) => {
    if (st.attr) keep = keep.filter((id) => c.candidates.find((x) => x.id === id)!.attrs[st.attr!] === c.target[st.attr!]);
    // Pipe and robot steps follow the map and the program instead of one attribute.
    if (c.kind === "pipes") {
      const out = ["", "tulip", "daisy", "cactus"][i];
      keep = keep.filter((id) => id !== out);
    }
    if (c.kind === "robot" && i === c.guided.length - 1) keep = keep.filter((id) => id === tileName(runProgram()[ROBOT.program.length]));
  });
  return keep;
}

export const caseById = (id: string) => CASES.find((c) => c.id === id);
