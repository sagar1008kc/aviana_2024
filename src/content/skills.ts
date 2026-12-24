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
  // ── Mathematics · Grade 2 ───────────────────────────────────────────
  { id: "g2.place-value", subject: "math", grade: 2, topic: "Place value", name: "Hundreds, tens & ones", objective: "Read, write and compare numbers to 1,000 using hundreds, tens and ones.", standards: ["CCSS.MATH.2.NBT.A.1", "CCSS.MATH.2.NBT.A.3", "CCSS.MATH.2.NBT.A.4"] },
  { id: "g2.add-sub", subject: "math", grade: 2, topic: "Operations", name: "Add & subtract within 100", objective: "Add and subtract within 100, including regrouping.", standards: ["CCSS.MATH.2.NBT.B.5", "CCSS.MATH.2.NBT.B.6", "CCSS.MATH.2.NBT.B.8"] },
  { id: "g2.word-problems", subject: "math", grade: 2, topic: "Operations", name: "Word problems", objective: "Solve one- and two-step adding and subtracting word problems.", standards: ["CCSS.MATH.2.OA.A.1"] },
  { id: "g2.groups", subject: "math", grade: 2, topic: "Algebraic thinking", name: "Equal groups, even & odd", objective: "Use arrays and equal groups, skip count, and tell even from odd.", standards: ["CCSS.MATH.2.OA.C.3", "CCSS.MATH.2.OA.C.4", "CCSS.MATH.2.NBT.A.2"] },
  { id: "g2.time", subject: "math", grade: 2, topic: "Measurement", name: "Time to 5 minutes", objective: "Tell time to the nearest five minutes and use a.m. and p.m.", standards: ["CCSS.MATH.2.MD.C.7"] },
  { id: "g2.money", subject: "math", grade: 2, topic: "Measurement", name: "Money", objective: "Count coins and bills and work out change.", standards: ["CCSS.MATH.2.MD.C.8"] },

  { id: "g3.multiply", subject: "math", grade: 3, topic: "Operations", name: "Multiplication", objective: "Multiply within 100 using equal groups, arrays and facts.", standards: ["CCSS.MATH.3.OA.A.1", "CCSS.MATH.3.OA.A.3", "CCSS.MATH.3.OA.C.7"] },
  { id: "g3.divide", subject: "math", grade: 3, topic: "Operations", name: "Division", objective: "Divide within 100 by sharing and by thinking of multiplication.", standards: ["CCSS.MATH.3.OA.A.2", "CCSS.MATH.3.OA.B.6", "CCSS.MATH.3.OA.C.7"] },
  { id: "g3.fractions", subject: "math", grade: 3, topic: "Fractions", name: "Understanding fractions", objective: "Understand fractions as equal parts; compare and find equivalent fractions.", standards: ["CCSS.MATH.3.NF.A.1", "CCSS.MATH.3.NF.A.3"] },
  { id: "g3.area-perimeter", subject: "math", grade: 3, topic: "Measurement", name: "Area & perimeter", objective: "Find the area and perimeter of rectangles.", standards: ["CCSS.MATH.3.MD.C.7", "CCSS.MATH.3.MD.D.8"] },
  { id: "g3.rounding", subject: "math", grade: 3, topic: "Place value", name: "Rounding", objective: "Round whole numbers to the nearest 10 or 100.", standards: ["CCSS.MATH.3.NBT.A.1"] },
  { id: "g3.add-sub", subject: "math", grade: 3, topic: "Operations", name: "Add & subtract within 1,000", objective: "Fluently add and subtract within 1,000.", standards: ["CCSS.MATH.3.NBT.A.2"] },
  { id: "g3.time", subject: "math", grade: 3, topic: "Measurement", name: "Time & elapsed time", objective: "Tell time to the minute and solve elapsed-time problems.", standards: ["CCSS.MATH.3.MD.A.1"] },

  // ── Mathematics · Grade 4 ───────────────────────────────────────────
  { id: "g4.place-value", subject: "math", grade: 4, topic: "Place value", name: "Big numbers & rounding", objective: "Read, compare and round multi-digit whole numbers.", standards: ["CCSS.MATH.4.NBT.A.1", "CCSS.MATH.4.NBT.A.2", "CCSS.MATH.4.NBT.A.3"] },
  { id: "g4.multiply", subject: "math", grade: 4, topic: "Operations", name: "Multi-digit multiplication", objective: "Multiply up to four digits by one digit, and two digits by two digits.", standards: ["CCSS.MATH.4.NBT.B.5"] },
  { id: "g4.divide", subject: "math", grade: 4, topic: "Operations", name: "Division with remainders", objective: "Divide by one-digit numbers and make sense of remainders.", standards: ["CCSS.MATH.4.NBT.B.6", "CCSS.MATH.4.OA.A.3"] },
  { id: "g4.factors", subject: "math", grade: 4, topic: "Algebraic thinking", name: "Factors, multiples & primes", objective: "Find factors and multiples, and tell prime from composite numbers.", standards: ["CCSS.MATH.4.OA.B.4"] },
  { id: "g4.fractions", subject: "math", grade: 4, topic: "Fractions", name: "Fractions: equivalence & operations", objective: "Compare fractions, add and subtract like fractions, and multiply a fraction by a whole number.", standards: ["CCSS.MATH.4.NF.A.1", "CCSS.MATH.4.NF.A.2", "CCSS.MATH.4.NF.B.3", "CCSS.MATH.4.NF.B.4"] },
  { id: "g4.decimals", subject: "math", grade: 4, topic: "Fractions", name: "Tenths & hundredths", objective: "Write tenths and hundredths as decimals and compare them.", standards: ["CCSS.MATH.4.NF.C.5", "CCSS.MATH.4.NF.C.6", "CCSS.MATH.4.NF.C.7"] },
  { id: "g4.angles-measure", subject: "math", grade: 4, topic: "Measurement & geometry", name: "Angles & measurement", objective: "Classify angles, find unknown angles, convert units and use area and perimeter.", standards: ["CCSS.MATH.4.MD.A.1", "CCSS.MATH.4.MD.A.3", "CCSS.MATH.4.MD.C.5", "CCSS.MATH.4.MD.C.7"] },

  // ── Mathematics · Grade 5 ───────────────────────────────────────────
  { id: "g5.place-value", subject: "math", grade: 5, topic: "Place value", name: "Decimals & powers of 10", objective: "Read, compare and round decimals; multiply and divide by powers of 10.", standards: ["CCSS.MATH.5.NBT.A.1", "CCSS.MATH.5.NBT.A.2", "CCSS.MATH.5.NBT.A.3", "CCSS.MATH.5.NBT.A.4"] },
  { id: "g5.decimal-ops", subject: "math", grade: 5, topic: "Operations", name: "Decimal operations", objective: "Add, subtract, multiply and divide decimals to hundredths.", standards: ["CCSS.MATH.5.NBT.B.7"] },
  { id: "g5.fraction-add-sub", subject: "math", grade: 5, topic: "Fractions", name: "Adding & subtracting fractions", objective: "Add and subtract fractions with unlike denominators.", standards: ["CCSS.MATH.5.NF.A.1", "CCSS.MATH.5.NF.A.2"] },
  { id: "g5.fraction-multiply", subject: "math", grade: 5, topic: "Fractions", name: "Multiplying fractions", objective: "Multiply a fraction by a whole number or a fraction.", standards: ["CCSS.MATH.5.NF.B.4", "CCSS.MATH.5.NF.B.6"] },
  { id: "g5.volume", subject: "math", grade: 5, topic: "Measurement", name: "Volume", objective: "Find the volume of rectangular prisms.", standards: ["CCSS.MATH.5.MD.C.3", "CCSS.MATH.5.MD.C.5"] },
  { id: "g5.expressions", subject: "math", grade: 5, topic: "Algebraic thinking", name: "Expressions & order of operations", objective: "Evaluate and write numerical expressions with parentheses.", standards: ["CCSS.MATH.5.OA.A.1", "CCSS.MATH.5.OA.A.2"] },
  { id: "g5.coordinate", subject: "math", grade: 5, topic: "Geometry", name: "The coordinate plane", objective: "Plot and read points on a coordinate grid.", standards: ["CCSS.MATH.5.G.A.1", "CCSS.MATH.5.G.A.2"] },

  // ── English Language Arts · Grade 1 ─────────────────────────────────
  { id: "g1e.letters-sounds", subject: "ela", grade: 1, topic: "Foundational skills", name: "Letters & sounds", objective: "Hear first, middle and last sounds; blend sounds into words and swap sounds to make new words.", standards: ["CCSS.ELA-LITERACY.RF.1.2", "CCSS.ELA-LITERACY.RF.1.3"] },
  { id: "g1e.sight-words", subject: "ela", grade: 1, topic: "Foundational skills", name: "Sight words & word families", objective: "Read common sight words and words that rhyme in the same word family.", standards: ["CCSS.ELA-LITERACY.RF.1.3.G", "CCSS.ELA-LITERACY.RF.1.2"] },
  { id: "g1e.words", subject: "ela", grade: 1, topic: "Vocabulary", name: "Word meanings", objective: "Sort words into groups, find opposites and use describing words.", standards: ["CCSS.ELA-LITERACY.L.1.5"] },
  { id: "g1e.sentences", subject: "ela", grade: 1, topic: "Language", name: "First sentences", objective: "Build complete sentences with capitals, end marks, action words and plurals.", standards: ["CCSS.ELA-LITERACY.L.1.1", "CCSS.ELA-LITERACY.L.1.2"] },
  { id: "g1e.reading", subject: "ela", grade: 1, topic: "Reading", name: "Reading short stories", objective: "Answer questions about key details and retell short stories in order.", standards: ["CCSS.ELA-LITERACY.RL.1.1", "CCSS.ELA-LITERACY.RL.1.2", "CCSS.ELA-LITERACY.RI.1.1"] },

  // ── English Language Arts · Grade 2 ─────────────────────────────────
  { id: "g2e.phonics", subject: "ela", grade: 2, topic: "Foundational skills", name: "Phonics & word parts", objective: "Hear and spell vowel sounds, digraphs and syllables; use prefixes like un- and re-.", standards: ["CCSS.ELA-LITERACY.RF.2.3"] },
  { id: "g2e.vocabulary", subject: "ela", grade: 2, topic: "Vocabulary", name: "Word meanings", objective: "Use synonyms, antonyms, compound words and context clues.", standards: ["CCSS.ELA-LITERACY.L.2.4", "CCSS.ELA-LITERACY.L.2.5"] },
  { id: "g2e.grammar", subject: "ela", grade: 2, topic: "Language", name: "Grammar", objective: "Use nouns, verbs, adjectives, pronouns, plurals and past tense correctly.", standards: ["CCSS.ELA-LITERACY.L.2.1"] },
  { id: "g2e.punctuation", subject: "ela", grade: 2, topic: "Language", name: "Capitals & punctuation", objective: "Use capital letters, end marks, commas and apostrophes.", standards: ["CCSS.ELA-LITERACY.L.2.2"] },
  { id: "g2e.reading", subject: "ela", grade: 2, topic: "Reading", name: "Reading for meaning", objective: "Answer who, what, where, why and how questions about stories and facts.", standards: ["CCSS.ELA-LITERACY.RL.2.1", "CCSS.ELA-LITERACY.RI.2.1", "CCSS.ELA-LITERACY.RL.2.2"] },

  // ── English Language Arts · Grade 3 ─────────────────────────────────
  { id: "g3e.word-study", subject: "ela", grade: 3, topic: "Foundational skills", name: "Prefixes, suffixes & spelling", objective: "Use prefixes, suffixes and base words to read and spell new words.", standards: ["CCSS.ELA-LITERACY.RF.3.3", "CCSS.ELA-LITERACY.L.3.4.B"] },
  { id: "g3e.vocabulary", subject: "ela", grade: 3, topic: "Vocabulary", name: "Context clues & idioms", objective: "Use context clues, multiple meanings, shades of meaning and idioms.", standards: ["CCSS.ELA-LITERACY.L.3.4", "CCSS.ELA-LITERACY.L.3.5"] },
  { id: "g3e.grammar", subject: "ela", grade: 3, topic: "Language", name: "Tenses, adverbs & comparing", objective: "Use verb tenses, adverbs, comparatives, joining words and subject-verb agreement.", standards: ["CCSS.ELA-LITERACY.L.3.1"] },
  { id: "g3e.punctuation", subject: "ela", grade: 3, topic: "Language", name: "Dialogue, apostrophes & commas", objective: "Punctuate dialogue, possessives, contractions and titles correctly.", standards: ["CCSS.ELA-LITERACY.L.3.2"] },
  { id: "g3e.reading", subject: "ela", grade: 3, topic: "Reading", name: "Main idea, problem & lesson", objective: "Find the main idea, problem and solution, cause and effect, facts and opinions, and the lesson of a story.", standards: ["CCSS.ELA-LITERACY.RL.3.2", "CCSS.ELA-LITERACY.RL.3.3", "CCSS.ELA-LITERACY.RI.3.2", "CCSS.ELA-LITERACY.RI.3.3"] },

  // ── Science · Grade 1 ───────────────────────────────────────────────
  { id: "g1s.living", subject: "science", grade: 1, topic: "Life science", name: "Living things & their needs", objective: "Tell living from non-living things and describe what plants and animals need.", standards: ["NGSS.K-LS1-1", "NGSS.K-ESS3-1"] },
  { id: "g1s.parts-parents", subject: "science", grade: 1, topic: "Life science", name: "Plant & animal parts", objective: "Describe how plant and animal parts help them survive, and how parents and young are alike.", standards: ["NGSS.1-LS1-1", "NGSS.1-LS1-2", "NGSS.1-LS3-1"] },
  { id: "g1s.light-sound", subject: "science", grade: 1, topic: "Physical science", name: "Light & sound", objective: "Explain that light lets us see, objects block or let light through, and vibrations make sound.", standards: ["NGSS.1-PS4-1", "NGSS.1-PS4-2", "NGSS.1-PS4-3", "NGSS.1-PS4-4"] },
  { id: "g1s.sky", subject: "science", grade: 1, topic: "Earth & space science", name: "Sun, moon & seasons", objective: "Describe patterns of the sun, moon and stars, day and night, and daylight in different seasons.", standards: ["NGSS.1-ESS1-1", "NGSS.1-ESS1-2"] },
  { id: "g1s.weather", subject: "science", grade: 1, topic: "Earth & space science", name: "Weather & sunlight", objective: "Observe weather, use weather tools, and explain how sunlight warms Earth.", standards: ["NGSS.K-ESS2-1", "NGSS.K-ESS3-2", "NGSS.K-PS3-1", "NGSS.K-PS3-2"] },

  // ── Science · Grade 2 ───────────────────────────────────────────────
  { id: "g2s.matter", subject: "science", grade: 2, topic: "Physical science", name: "Solids, liquids & materials", objective: "Describe and sort materials by their properties, and explain changes from heating and cooling.", standards: ["NGSS.2-PS1-1", "NGSS.2-PS1-2", "NGSS.2-PS1-3", "NGSS.2-PS1-4"] },
  { id: "g2s.plants", subject: "science", grade: 2, topic: "Life science", name: "Plants, seeds & pollinators", objective: "Explain what plants need to grow and how animals help spread pollen and seeds.", standards: ["NGSS.2-LS2-1", "NGSS.2-LS2-2"] },
  { id: "g2s.habitats", subject: "science", grade: 2, topic: "Life science", name: "Habitats", objective: "Compare the variety of living things in different habitats.", standards: ["NGSS.2-LS4-1"] },
  { id: "g2s.earth", subject: "science", grade: 2, topic: "Earth & space science", name: "Land, water & erosion", objective: "Describe landforms and water on Earth, and fast and slow changes like erosion.", standards: ["NGSS.2-ESS1-1", "NGSS.2-ESS2-1", "NGSS.2-ESS2-2", "NGSS.2-ESS2-3"] },
  { id: "g2s.engineering", subject: "science", grade: 2, topic: "Engineering", name: "Design & test", objective: "Define a problem, plan and build a solution, and compare designs by testing.", standards: ["NGSS.K-2-ETS1-1", "NGSS.K-2-ETS1-2", "NGSS.K-2-ETS1-3"] },

  // ── Science · Grade 3 ───────────────────────────────────────────────
  { id: "g3s.life-cycles", subject: "science", grade: 3, topic: "Life science", name: "Life cycles & traits", objective: "Describe life cycles and how offspring inherit traits from parents.", standards: ["NGSS.3-LS1-1", "NGSS.3-LS3-1", "NGSS.3-LS3-2"] },
  { id: "g3s.environments", subject: "science", grade: 3, topic: "Life science", name: "Habitats & survival", objective: "Explain how living things survive, adapt and live in groups in their environments.", standards: ["NGSS.3-LS2-1", "NGSS.3-LS4-3", "NGSS.3-LS4-4"] },
  { id: "g3s.forces", subject: "science", grade: 3, topic: "Physical science", name: "Forces & magnets", objective: "Describe pushes, pulls, balanced forces and magnetic forces.", standards: ["NGSS.3-PS2-1", "NGSS.3-PS2-2", "NGSS.3-PS2-3"] },
  { id: "g3s.weather", subject: "science", grade: 3, topic: "Earth & space science", name: "Weather & climate", objective: "Use weather data and describe climates in different regions.", standards: ["NGSS.3-ESS2-1", "NGSS.3-ESS2-2", "NGSS.3-ESS3-1"] },
  { id: "g3s.investigation", subject: "science", grade: 3, topic: "Scientific reasoning", name: "Investigating like a scientist", objective: "Plan fair tests, make observations and use evidence.", standards: ["NGSS.3-5-ETS1-1", "NGSS.3-5-ETS1-3"] },

  // ── Science · Grade 4 ───────────────────────────────────────────────
  { id: "g4s.energy", subject: "science", grade: 4, topic: "Physical science", name: "Energy & circuits", objective: "Relate speed to energy, explain energy transfer in collisions, and build circuits.", standards: ["NGSS.4-PS3-1", "NGSS.4-PS3-2", "NGSS.4-PS3-3", "NGSS.4-PS3-4"] },
  { id: "g4s.waves-light", subject: "science", grade: 4, topic: "Physical science", name: "Waves, light & information", objective: "Describe wave patterns, how light reflects so we can see, and how patterns carry information.", standards: ["NGSS.4-PS4-1", "NGSS.4-PS4-2", "NGSS.4-PS4-3"] },
  { id: "g4s.organisms", subject: "science", grade: 4, topic: "Life science", name: "Body structures & senses", objective: "Explain how internal and external structures and the senses help living things survive.", standards: ["NGSS.4-LS1-1", "NGSS.4-LS1-2"] },
  { id: "g4s.earth-changes", subject: "science", grade: 4, topic: "Earth & space science", name: "Earth's changing surface", objective: "Use rock layers and fossils as evidence, and explain weathering, erosion, earthquakes and volcanoes.", standards: ["NGSS.4-ESS1-1", "NGSS.4-ESS2-1", "NGSS.4-ESS2-2", "NGSS.4-ESS3-2"] },
  { id: "g4s.resources", subject: "science", grade: 4, topic: "Earth & space science", name: "Energy resources & hazards", objective: "Compare renewable and non-renewable energy and ways to reduce the impact of natural hazards.", standards: ["NGSS.4-ESS3-1", "NGSS.4-ESS3-2"] },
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
    id: "math-2@1.0.0", subject: "math", grade: 2, version: "1.0.0", standardsFramework: "CCSS Mathematics (2010)",
    topics: [
      { skill: "g2.place-value", count: 6, difficultyMix: { 1: 2, 2: 3, 3: 1 } },
      { skill: "g2.add-sub", count: 7, difficultyMix: { 1: 2, 2: 3, 3: 2 } },
      { skill: "g2.word-problems", count: 6, difficultyMix: { 1: 2, 2: 2, 3: 2 } },
      { skill: "g2.groups", count: 6, difficultyMix: { 1: 2, 2: 3, 3: 1 } },
      { skill: "g2.time", count: 5, difficultyMix: { 1: 2, 2: 2, 3: 1 } },
      { skill: "g2.money", count: 5, difficultyMix: { 1: 2, 2: 2, 3: 1 } },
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
    id: "math-4@1.0.0", subject: "math", grade: 4, version: "1.0.0", standardsFramework: "CCSS Mathematics (2010)",
    topics: [
      { skill: "g4.place-value", count: 7, difficultyMix: { 1: 2, 2: 3, 3: 2 } },
      { skill: "g4.multiply", count: 8, difficultyMix: { 1: 2, 2: 4, 3: 2 } },
      { skill: "g4.divide", count: 7, difficultyMix: { 1: 2, 2: 3, 3: 2 } },
      { skill: "g4.factors", count: 7, difficultyMix: { 1: 2, 2: 3, 3: 2 } },
      { skill: "g4.fractions", count: 8, difficultyMix: { 1: 2, 2: 4, 3: 2 } },
      { skill: "g4.decimals", count: 6, difficultyMix: { 1: 2, 2: 2, 3: 2 } },
      { skill: "g4.angles-measure", count: 7, difficultyMix: { 1: 2, 2: 3, 3: 2 } },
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
    id: "ela-1@1.0.0", subject: "ela", grade: 1, version: "1.0.0", standardsFramework: "CCSS English Language Arts (2010)",
    topics: [
      { skill: "g1e.letters-sounds", count: 7 },
      { skill: "g1e.sight-words", count: 7 },
      { skill: "g1e.words", count: 7 },
      { skill: "g1e.sentences", count: 7 },
      { skill: "g1e.reading", count: 7 },
    ],
  },
  {
    id: "ela-2@1.0.0", subject: "ela", grade: 2, version: "1.0.0", standardsFramework: "CCSS English Language Arts (2010)",
    topics: [
      { skill: "g2e.phonics", count: 7 },
      { skill: "g2e.vocabulary", count: 7 },
      { skill: "g2e.grammar", count: 7 },
      { skill: "g2e.punctuation", count: 7 },
      { skill: "g2e.reading", count: 7 },
    ],
  },
  {
    id: "ela-3@1.0.0", subject: "ela", grade: 3, version: "1.0.0", standardsFramework: "CCSS English Language Arts (2010)",
    topics: [
      { skill: "g3e.word-study", count: 7 },
      { skill: "g3e.vocabulary", count: 7 },
      { skill: "g3e.grammar", count: 7 },
      { skill: "g3e.punctuation", count: 7 },
      { skill: "g3e.reading", count: 7 },
    ],
  },
  {
    id: "science-1@1.0.0", subject: "science", grade: 1, version: "1.0.0", standardsFramework: "NGSS (2013)",
    topics: [
      { skill: "g1s.living", count: 7 },
      { skill: "g1s.parts-parents", count: 7 },
      { skill: "g1s.light-sound", count: 7 },
      { skill: "g1s.sky", count: 7 },
      { skill: "g1s.weather", count: 7 },
    ],
  },
  {
    id: "science-2@1.0.0", subject: "science", grade: 2, version: "1.0.0", standardsFramework: "NGSS (2013)",
    topics: [
      { skill: "g2s.matter", count: 7 },
      { skill: "g2s.plants", count: 7 },
      { skill: "g2s.habitats", count: 7 },
      { skill: "g2s.earth", count: 7 },
      { skill: "g2s.engineering", count: 7 },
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
  {
    id: "science-4@1.0.0", subject: "science", grade: 4, version: "1.0.0", standardsFramework: "NGSS (2013)",
    topics: [
      { skill: "g4s.energy", count: 10 },
      { skill: "g4s.waves-light", count: 10 },
      { skill: "g4s.organisms", count: 10 },
      { skill: "g4s.earth-changes", count: 10 },
      { skill: "g4s.resources", count: 10 },
    ],
  },
];

export function getBlueprint(subject: string, grade: number): AssessmentBlueprint | undefined {
  return BLUEPRINTS.find((b) => b.subject === subject && b.grade === grade);
}
