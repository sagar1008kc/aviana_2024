import type { AssessmentBlueprint, Skill } from "./types";

/**
 * Skill catalogue. Standards codes reference the Common Core State Standards
 * for Mathematics (CCSS.MATH.CONTENT) and the Next Generation Science
 * Standards (NGSS). Alignment is Avianaa' own mapping for learning purposes —
 * not an official certification of alignment for any state.
 */
export const SKILLS: Skill[] = [
  // ── Mathematics · Grade 1 ───────────────────────────────────────────
  { id: "g1.counting", subject: "math", grade: 1, topic: "Number sense", name: "Counting & comparing", objective: "Count, read and compare numbers up to 120.", standards: ["CCSS.MATH.1.NBT.A.1", "CCSS.MATH.1.NBT.B.3"] },
  { id: "g1.add", subject: "math", grade: 1, topic: "Operations", name: "Addition within 20", objective: "Add within 20 and solve adding word problems.", standards: ["CCSS.MATH.1.OA.C.6", "CCSS.MATH.1.OA.A.1"] },
  { id: "g1.sub", subject: "math", grade: 1, topic: "Operations", name: "Subtraction within 20", objective: "Subtract within 20 and solve taking-away word problems.", standards: ["CCSS.MATH.1.OA.C.6", "CCSS.MATH.1.OA.A.1"] },
  { id: "g1.place-value", subject: "math", grade: 1, topic: "Place value", name: "Tens and ones", objective: "Understand that two-digit numbers are made of tens and ones.", standards: ["CCSS.MATH.1.NBT.B.2"] },
  { id: "g1.shapes", subject: "math", grade: 1, topic: "Geometry", name: "Shapes and their parts", objective: "Name shapes by their sides and corners; split shapes into halves and fourths.", standards: ["CCSS.MATH.1.G.A.1", "CCSS.MATH.1.G.A.3"] },
  { id: "g1.time", subject: "math", grade: 1, topic: "Measurement", name: "Telling time", objective: "Tell time to the hour and half hour on a clock.", standards: ["CCSS.MATH.1.MD.B.3"] },

  // ── Mathematics · Grade 3 ───────────────────────────────────────────
  { id: "g3.multiply", subject: "math", grade: 3, topic: "Operations", name: "Multiplication", objective: "Multiply within 100 using equal groups, arrays and facts.", standards: ["CCSS.MATH.3.OA.A.1", "CCSS.MATH.3.OA.A.3", "CCSS.MATH.3.OA.C.7"] },
  { id: "g3.divide", subject: "math", grade: 3, topic: "Operations", name: "Division", objective: "Divide within 100 by sharing and by thinking of multiplication.", standards: ["CCSS.MATH.3.OA.A.2", "CCSS.MATH.3.OA.B.6", "CCSS.MATH.3.OA.C.7"] },
  { id: "g3.fractions", subject: "math", grade: 3, topic: "Fractions", name: "Understanding fractions", objective: "Understand fractions as equal parts; compare and find equivalent fractions.", standards: ["CCSS.MATH.3.NF.A.1", "CCSS.MATH.3.NF.A.3"] },
  { id: "g3.area-perimeter", subject: "math", grade: 3, topic: "Measurement", name: "Area & perimeter", objective: "Find the area and perimeter of rectangles.", standards: ["CCSS.MATH.3.MD.C.7", "CCSS.MATH.3.MD.D.8"] },
  { id: "g3.rounding", subject: "math", grade: 3, topic: "Place value", name: "Rounding", objective: "Round whole numbers to the nearest 10 or 100.", standards: ["CCSS.MATH.3.NBT.A.1"] },
  { id: "g3.add-sub", subject: "math", grade: 3, topic: "Operations", name: "Add & subtract within 1,000", objective: "Fluently add and subtract within 1,000.", standards: ["CCSS.MATH.3.NBT.A.2"] },
  { id: "g3.time", subject: "math", grade: 3, topic: "Measurement", name: "Time & elapsed time", objective: "Tell time to the minute and solve elapsed-time problems.", standards: ["CCSS.MATH.3.MD.A.1"] },

  // ── Mathematics · Grade 5 ───────────────────────────────────────────
  { id: "g5.place-value", subject: "math", grade: 5, topic: "Place value", name: "Decimals & powers of 10", objective: "Read, compare and round decimals; multiply and divide by powers of 10.", standards: ["CCSS.MATH.5.NBT.A.1", "CCSS.MATH.5.NBT.A.2", "CCSS.MATH.5.NBT.A.3", "CCSS.MATH.5.NBT.A.4"] },
  { id: "g5.decimal-ops", subject: "math", grade: 5, topic: "Operations", name: "Decimal operations", objective: "Add, subtract, multiply and divide decimals to hundredths.", standards: ["CCSS.MATH.5.NBT.B.7"] },
  { id: "g5.fraction-add-sub", subject: "math", grade: 5, topic: "Fractions", name: "Adding & subtracting fractions", objective: "Add and subtract fractions with unlike denominators.", standards: ["CCSS.MATH.5.NF.A.1", "CCSS.MATH.5.NF.A.2"] },
  { id: "g5.fraction-multiply", subject: "math", grade: 5, topic: "Fractions", name: "Multiplying fractions", objective: "Multiply a fraction by a whole number or a fraction.", standards: ["CCSS.MATH.5.NF.B.4", "CCSS.MATH.5.NF.B.6"] },
  { id: "g5.volume", subject: "math", grade: 5, topic: "Measurement", name: "Volume", objective: "Find the volume of rectangular prisms.", standards: ["CCSS.MATH.5.MD.C.3", "CCSS.MATH.5.MD.C.5"] },
  { id: "g5.expressions", subject: "math", grade: 5, topic: "Algebraic thinking", name: "Expressions & order of operations", objective: "Evaluate and write numerical expressions with parentheses.", standards: ["CCSS.MATH.5.OA.A.1", "CCSS.MATH.5.OA.A.2"] },
  { id: "g5.coordinate", subject: "math", grade: 5, topic: "Geometry", name: "The coordinate plane", objective: "Plot and read points on a coordinate grid.", standards: ["CCSS.MATH.5.G.A.1", "CCSS.MATH.5.G.A.2"] },

  // ── Science · Grade 3 ───────────────────────────────────────────────
  { id: "g3s.life-cycles", subject: "science", grade: 3, topic: "Life science", name: "Life cycles & traits", objective: "Describe life cycles and how offspring inherit traits from parents.", standards: ["NGSS.3-LS1-1", "NGSS.3-LS3-1", "NGSS.3-LS3-2"] },
  { id: "g3s.environments", subject: "science", grade: 3, topic: "Life science", name: "Habitats & survival", objective: "Explain how living things survive, adapt and live in groups in their environments.", standards: ["NGSS.3-LS2-1", "NGSS.3-LS4-3", "NGSS.3-LS4-4"] },
  { id: "g3s.forces", subject: "science", grade: 3, topic: "Physical science", name: "Forces & magnets", objective: "Describe pushes, pulls, balanced forces and magnetic forces.", standards: ["NGSS.3-PS2-1", "NGSS.3-PS2-2", "NGSS.3-PS2-3"] },
  { id: "g3s.weather", subject: "science", grade: 3, topic: "Earth & space science", name: "Weather & climate", objective: "Use weather data and describe climates in different regions.", standards: ["NGSS.3-ESS2-1", "NGSS.3-ESS2-2", "NGSS.3-ESS3-1"] },
  { id: "g3s.investigation", subject: "science", grade: 3, topic: "Scientific reasoning", name: "Investigating like a scientist", objective: "Plan fair tests, make observations and use evidence.", standards: ["NGSS.3-5-ETS1-1", "NGSS.3-5-ETS1-3"] },
];

export function getSkill(id: string): Skill | undefined {
  return SKILLS.find((s) => s.id === id);
}

export function skillsFor(subject: string, grade: number): Skill[] {
  return SKILLS.filter((s) => s.subject === subject && s.grade === grade);
}

/**
 * Assessment blueprints — one per (subject, grade). The question engine draws
 * exactly `count` questions per skill and validates the bank first.
 * Totals must equal the level's question count (35 for Grades 1–3, 50 after).
 */
export const BLUEPRINTS: AssessmentBlueprint[] = [
  {
    id: "math-1@1.0.0", subject: "math", grade: 1, version: "1.0.0", standardsFramework: "CCSS Mathematics (2010)",
    topics: [
      { skill: "g1.counting", count: 6, difficultyMix: { 1: 2, 2: 3, 3: 1 } },
      { skill: "g1.add", count: 7, difficultyMix: { 1: 3, 2: 3, 3: 1 } },
      { skill: "g1.sub", count: 6, difficultyMix: { 1: 2, 2: 3, 3: 1 } },
      { skill: "g1.place-value", count: 6, difficultyMix: { 1: 2, 2: 3, 3: 1 } },
      { skill: "g1.shapes", count: 5, difficultyMix: { 1: 2, 2: 2, 3: 1 } },
      { skill: "g1.time", count: 5, difficultyMix: { 1: 2, 2: 2, 3: 1 } },
    ],
  },
  {
    id: "math-3@1.0.0", subject: "math", grade: 3, version: "1.0.0", standardsFramework: "CCSS Mathematics (2010)",
    topics: [
      { skill: "g3.multiply", count: 7, difficultyMix: { 1: 2, 2: 3, 3: 2 } },
      { skill: "g3.divide", count: 6, difficultyMix: { 1: 2, 2: 3, 3: 1 } },
      { skill: "g3.fractions", count: 6, difficultyMix: { 1: 2, 2: 3, 3: 1 } },
      { skill: "g3.area-perimeter", count: 5, difficultyMix: { 1: 2, 2: 2, 3: 1 } },
      { skill: "g3.rounding", count: 4, difficultyMix: { 1: 1, 2: 2, 3: 1 } },
      { skill: "g3.add-sub", count: 4, difficultyMix: { 1: 1, 2: 2, 3: 1 } },
      { skill: "g3.time", count: 3, difficultyMix: { 1: 1, 2: 1, 3: 1 } },
    ],
  },
  {
    id: "math-5@1.0.0", subject: "math", grade: 5, version: "1.0.0", standardsFramework: "CCSS Mathematics (2010)",
    topics: [
      { skill: "g5.place-value", count: 7, difficultyMix: { 1: 2, 2: 3, 3: 2 } },
      { skill: "g5.decimal-ops", count: 8, difficultyMix: { 1: 2, 2: 4, 3: 2 } },
      { skill: "g5.fraction-add-sub", count: 8, difficultyMix: { 1: 2, 2: 4, 3: 2 } },
      { skill: "g5.fraction-multiply", count: 7, difficultyMix: { 1: 2, 2: 3, 3: 2 } },
      { skill: "g5.volume", count: 6, difficultyMix: { 1: 2, 2: 2, 3: 2 } },
      { skill: "g5.expressions", count: 7, difficultyMix: { 1: 2, 2: 3, 3: 2 } },
      { skill: "g5.coordinate", count: 7, difficultyMix: { 1: 2, 2: 3, 3: 2 } },
    ],
  },
  {
    id: "science-3@1.0.0", subject: "science", grade: 3, version: "1.0.0", standardsFramework: "NGSS (2013)",
    topics: [
      { skill: "g3s.life-cycles", count: 7 },
      { skill: "g3s.environments", count: 7 },
      { skill: "g3s.forces", count: 7 },
      { skill: "g3s.weather", count: 7 },
      { skill: "g3s.investigation", count: 7 },
    ],
  },
];

export function getBlueprint(subject: string, grade: number): AssessmentBlueprint | undefined {
  return BLUEPRINTS.find((b) => b.subject === subject && b.grade === grade);
}
