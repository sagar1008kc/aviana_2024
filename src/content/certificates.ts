import { skillsFor } from "./skills";

/**
 * "What they learned" on each Quest certificate: two or three sentences in
 * plain words that a child and a grown-up can both read. Keyed by bank
 * ("math-1"). A level without its own text gets one built from its skills.
 */
export const CERTIFICATE_SUMMARIES: Record<string, string> = {
  "math-1": "Counted, read and compared numbers up to 120, and added and subtracted within 20. Explored tens and ones, named shapes and their parts, and told time to the hour and half hour.",
  "math-2": "Read and compared numbers to 1,000 with hundreds, tens and ones, and added and subtracted within 100. Solved word problems, worked with equal groups and even and odd numbers, told time to five minutes and counted money.",
  "math-3": "Multiplied and divided within 100 and understood fractions as equal parts. Found area and perimeter, rounded to the nearest 10 or 100, added and subtracted within 1,000 and solved elapsed-time problems.",
  "math-4": "Read, compared and rounded big numbers, multiplied multi-digit numbers and divided with remainders. Explored factors, multiples and primes, equivalent fractions, tenths and hundredths, angles and units of measure.",
  "math-5": "Worked with decimals and powers of 10, and added, subtracted, multiplied and divided decimals. Added, subtracted and multiplied fractions, found volume, used the order of operations and plotted points on a coordinate grid.",
  "ela-1": "Heard and blended the sounds in words, read sight words and rhyming word families, and learned opposites and word groups. Wrote first sentences with capitals and end marks, and answered questions about short stories.",
  "ela-2": "Read vowel teams, prefixes and syllables, and grew vocabulary with synonyms, antonyms and context clues. Used nouns, verbs, adjectives, pronouns, capitals and punctuation, and read stories and facts for meaning.",
  "ela-3": "Used prefixes, suffixes and base words to read and spell new words, and explored context clues, idioms and shades of meaning. Used verb tenses, comparisons and dialogue punctuation, and found the main idea, problem and lesson in a text.",
  "science-1": "Learned what living things need and how plant and animal parts help them survive. Explored light, shadows and sound, the patterns of the sun, moon and seasons, and how to observe the weather.",
  "science-2": "Sorted materials into solids and liquids and saw how heating and cooling change them. Learned how plants grow and spread their seeds, compared habitats, explored how land and water change, and designed and tested solutions like an engineer.",
  "science-3": "Studied life cycles and inherited traits, and how living things survive in their habitats. Investigated forces and magnets, used weather and climate data, and planned fair tests like a scientist.",
  "science-4": "Explored energy, electric circuits and how waves and light carry information. Learned how body structures and senses work, how Earth's surface changes over time, and how to compare energy resources.",
};

const joinList = (xs: string[]) => (xs.length <= 1 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`);

export function certificateSummary(subject: string, grade: number): string {
  const own = CERTIFICATE_SUMMARIES[`${subject}-${grade}`];
  if (own) return own;
  const names = skillsFor(subject, grade).map((s) => s.name.toLowerCase());
  return names.length ? `Practised ${joinList(names)}, and showed what they know in a full level challenge.` : "Completed a full level challenge and showed what they know.";
}
