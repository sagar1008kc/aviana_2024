import type { Difficulty, Question } from "../../src/content/types";
import { build, choices, type Draft } from "../lib/builders";

/**
 * Hand-authored Level 2 English (CCSS ELA Grade 2 informed). 8 questions per
 * skill; the blueprint draws 7, so a Mastery Challenge differs from the first
 * try. Words and names are chosen to read naturally around the world, and no
 * question depends on a spelling that differs between English varieties.
 */
type Entry = [Difficulty, Draft];

const phonics: Entry[] = [
  [1, { type: "multiple-choice", prompt: "Which word has the same vowel sound as \"rain\"?", ...choices("train", ["ran", "rice", "run"]), explanation: "The letters \"ai\" in rain and train make the long A sound you hear in their names.", hint: "Say each word slowly. Which one sounds like \"ay\"?" }],
  [1, { type: "multiple-choice", prompt: "Which word begins with the \"sh\" sound?", ...choices("shell", ["sell", "chin", "thin"]), explanation: "\"sh\" is two letters that make one sound, like in shell, ship and shoe.", hint: "Say \"shhh\" like you are in a library." }],
  [1, { type: "multiple-choice", prompt: "Which word rhymes with \"night\"?", ...choices("light", ["nice", "net", "nap"]), explanation: "Night and light both end with \"-ight\", so they rhyme.", hint: "Rhyming words sound the same at the end." }],
  [2, { type: "numeric", prompt: "How many syllables (beats) are in the word \"butterfly\"?", answer: { kind: "number", value: 3 }, explanation: "But-ter-fly: clap once for each beat. That is 3 syllables.", hint: "Clap your hands as you say the word." }],
  [2, { type: "multiple-choice", prompt: "Add a silent e to \"kit\". What new word do you make?", ...choices("kite", ["kitten", "kits", "kid"]), explanation: "A silent e at the end makes the vowel say its name: kit becomes kite.", hint: "The silent e makes the i say its name." }],
  [2, { type: "multiple-choice", prompt: "What does \"un\" mean in the word \"unhappy\"?", ...choices("not", ["again", "very", "before"]), explanation: "The prefix un- means \"not\". Unhappy means not happy.", hint: "Think of unlock, untie and unkind." }],
  [3, { type: "multiple-choice", prompt: "Which word has the same vowel sound as \"boat\"?", ...choices("snow", ["cow", "book", "bat"]), explanation: "\"oa\" in boat and \"ow\" in snow both make the long O sound. Different letters can spell the same sound!", hint: "Listen for the \"oh\" sound." }],
  [3, { type: "multiple-choice", prompt: "Which word means \"to read again\"?", ...choices("reread", ["unread", "reader", "reading"]), explanation: "The prefix re- means \"again\", so reread means read again.", hint: "Think of redo and retell." }],
];

const vocabulary: Entry[] = [
  [1, { type: "multiple-choice", prompt: "Which word means the OPPOSITE of \"hot\"?", ...choices("cold", ["warm", "sunny", "big"]), explanation: "Hot and cold are opposites (antonyms).", hint: "Think of ice." }],
  [1, { type: "multiple-choice", prompt: "Which word means almost the SAME as \"happy\"?", ...choices("glad", ["sad", "angry", "tired"]), explanation: "Happy and glad mean nearly the same thing. Words like this are called synonyms.", hint: "Which word would make you smile?" }],
  [1, { type: "multiple-choice", prompt: "Which two words make the compound word \"sunflower\"?", ...choices("sun + flower", ["sunf + lower", "sunflow + er", "su + nflower"]), explanation: "A compound word is two small words joined together: sun + flower.", hint: "Look for two whole words you know." }],
  [2, { type: "multiple-choice", style: "reading-comprehension", prompt: "Read the sentence: \"The puppy was so tiny it could fit in my hand.\" What does \"tiny\" mean?", ...choices("very small", ["very loud", "very fast", "very old"]), explanation: "If it fits in a hand, it must be very small. The sentence gives us a clue.", hint: "Use the clue: it could fit in my hand." }],
  [2, { type: "multiple-choice", prompt: "Which word means the OPPOSITE of \"brave\"?", ...choices("scared", ["bold", "strong", "kind"]), explanation: "Brave means facing something hard. Scared or afraid is the opposite.", hint: "How do you feel before facing something hard?" }],
  [2, { type: "multiple-choice", prompt: "Which word is the most exciting way to say \"big\"?", ...choices("enormous", ["little", "ok", "short"]), explanation: "Enormous means really, really big. Strong words make writing more exciting.", hint: "Which word sounds BIGGER than big?" }],
  [3, { type: "multiple-choice", style: "reading-comprehension", prompt: "Read: \"Amara was famished after soccer, so she ate two bowls of rice.\" What does \"famished\" mean?", ...choices("very hungry", ["very sleepy", "very cold", "very proud"]), explanation: "She ate two bowls of rice, so famished must mean very hungry.", hint: "What did she do because she was famished?" }],
  [3, { type: "multiple-choice", prompt: "Which word fits both sentences? \"I can ___ a ball.\" \"The ___ flew out of the cave.\"", ...choices("bat", ["kick", "bird", "throw"]), explanation: "Some words have two meanings. A bat can hit a ball, and a bat is also an animal that flies.", hint: "One word, two meanings!" }],
];

const grammar: Entry[] = [
  [1, { type: "multiple-choice", prompt: "Which word is a noun (a person, place or thing)?", ...choices("garden", ["jump", "quickly", "green"]), explanation: "A garden is a place, so it is a noun.", hint: "Can you see it or touch it?" }],
  [1, { type: "multiple-choice", prompt: "Which word is a verb (an action word)?", ...choices("swim", ["table", "blue", "happy"]), explanation: "Swim is something you can do. Action words are verbs.", hint: "Which one can you DO?" }],
  [1, { type: "multiple-choice", prompt: "What is the plural (more than one) of \"box\"?", ...choices("boxes", ["boxs", "boxen", "box"]), explanation: "Words ending in x, s, sh or ch add -es: box → boxes.", hint: "Say it out loud: one box, two…" }],
  [2, { type: "multiple-choice", prompt: "Choose the adjective (describing word): \"The fluffy cat slept.\"", ...choices("fluffy", ["cat", "slept", "the"]), explanation: "Fluffy tells us what the cat is like, so it is an adjective.", hint: "Which word describes the cat?" }],
  [2, { type: "multiple-choice", prompt: "Yesterday I ___ to the park.", ...choices("went", ["go", "goes", "going"]), explanation: "Yesterday is in the past. The past tense of go is went.", hint: "\"Yesterday\" means it already happened." }],
  [2, { type: "multiple-choice", prompt: "What is the plural of \"child\"?", ...choices("children", ["childs", "childes", "childrens"]), explanation: "Child is an irregular noun: one child, many children.", hint: "This one doesn't just add -s." }],
  [3, { type: "multiple-choice", prompt: "Which sentence is correct?", ...choices("The dogs run in the yard.", ["The dogs runs in the yard.", "The dog run in the yard.", "The dogs running in the yard."]), explanation: "More than one dog takes \"run\"; one dog takes \"runs\".", hint: "Does the action word match how many dogs there are?" }],
  [3, { type: "multiple-choice", prompt: "Which word can replace the words in brackets? \"Mia and Leo played chess. [Mia and Leo] laughed a lot.\"", ...choices("They", ["She", "He", "It"]), explanation: "Mia and Leo are two people, so we use the pronoun \"they\".", hint: "How many people are we talking about?" }],
];

const punctuation: Entry[] = [
  [1, { type: "multiple-choice", prompt: "Which end mark belongs here? \"Where is my red hat\"", ...choices("?", [".", "!", ","]), explanation: "The sentence asks something, so it needs a question mark.", hint: "Is it telling or asking?" }],
  [1, { type: "multiple-choice", prompt: "Which word should start with a capital letter? \"We visited my aunt in cairo.\"", ...choices("cairo", ["visited", "aunt", "in"]), explanation: "Cairo is the name of a city. Names of people and places always start with a capital letter.", hint: "Look for the name of a place." }],
  [1, { type: "true-false", prompt: "True or false: The word \"I\" is always written with a capital letter.", answer: { kind: "boolean", value: true }, explanation: "When we talk about ourselves, \"I\" is always a capital letter, even in the middle of a sentence.", hint: "Think of \"Today I can read.\"" }],
  [2, { type: "multiple-choice", prompt: "Which end mark shows strong feeling? \"Look out, a big wave\"", ...choices("!", [".", "?", ","]), explanation: "An exclamation mark shows strong feeling or surprise.", hint: "Is someone shouting a warning?" }],
  [2, { type: "multiple-choice", prompt: "Which is the short way (contraction) to write \"do not\"?", ...choices("don't", ["dont", "do'nt", "don,t"]), explanation: "In a contraction the apostrophe takes the place of the missing letter o: do not → don't.", hint: "The apostrophe goes where a letter is missing." }],
  [2, { type: "multiple-choice", prompt: "Which list uses commas correctly?", ...choices("I packed apples, bread, and juice.", ["I packed, apples bread and juice.", "I packed apples bread, and, juice.", "I, packed apples bread and juice."]), explanation: "Commas separate the things in a list: apples, bread, and juice.", hint: "Put a comma between the things in the list." }],
  [3, { type: "multiple-choice", prompt: "Which shows that the ball belongs to Ravi?", ...choices("Ravi's ball", ["Ravis ball", "Ravis' ball", "Ravi ball's"]), explanation: "To show that something belongs to one person, add 's: Ravi's ball.", hint: "Use an apostrophe and an s." }],
  [3, { type: "multiple-choice", prompt: "Which date is written correctly in a letter?", ...choices("May 4, 2026", ["may 4 2026", "May, 4 2026", "may, 4, 2026"]), explanation: "Months start with a capital, and a comma goes between the day and the year.", hint: "Months are names, so they need a capital." }],
];

const SEED = "Lila planted a bean seed in a cup of soil. Every morning she gave it a little water and put it by the sunny window. After five days, a tiny green shoot poked out. Lila clapped her hands. \"You are growing!\" she said.";
const OCTOPUS = "An octopus has eight arms and no bones, so it can squeeze into very small spaces. When it is in danger, it can change color to hide, or squirt dark ink and swim away fast. Octopuses are also clever: some can open jars to get food.";
const TEAM = "Kofi's team lost the race by one second. Kofi kicked a stone and felt hot tears coming. Then his coach sat down next to him. \"You ran your fastest time ever,\" she said. Kofi took a deep breath and smiled a little. \"Next time, we'll practice our handoffs,\" he said.";

const reading: Entry[] = [
  [1, { type: "multiple-choice", style: "reading-comprehension", passage: SEED, prompt: "What did Lila plant?", ...choices("a bean seed", ["a flower", "an apple tree", "a carrot"]), explanation: "The first sentence says Lila planted a bean seed.", hint: "Look at the first sentence." }],
  [1, { type: "multiple-choice", style: "reading-comprehension", passage: OCTOPUS, prompt: "How many arms does an octopus have?", ...choices("eight", ["six", "ten", "four"]), explanation: "The text says an octopus has eight arms.", hint: "Find the number in the first sentence." }],
  [1, { type: "multiple-choice", style: "reading-comprehension", passage: SEED, prompt: "Where did Lila put the cup?", ...choices("by the sunny window", ["under her bed", "in the fridge", "in a dark box"]), explanation: "She put it by the sunny window, because plants need light.", hint: "Plants need sunlight." }],
  [2, { type: "ordering", style: "reading-comprehension", passage: SEED, prompt: "Put what happened in order.", items: ["A green shoot poked out.", "Lila planted a seed.", "Lila watered it every morning."], answer: { kind: "ordering", order: ["Lila planted a seed.", "Lila watered it every morning.", "A green shoot poked out."] }, explanation: "First she planted, then she watered every morning, and after five days the shoot came out.", hint: "What had to happen first before anything could grow?" }],
  [2, { type: "multiple-choice", style: "reading-comprehension", passage: OCTOPUS, prompt: "Why can an octopus squeeze into small spaces?", ...choices("It has no bones", ["It has eight arms", "It is very clever", "It squirts ink"]), explanation: "The text says it has no bones, so it can squeeze into very small spaces. \"So\" tells us the reason.", hint: "Look for the word \"so\"." }],
  [2, { type: "multiple-choice", style: "reading-comprehension", passage: TEAM, prompt: "How did Kofi feel when his team lost?", ...choices("upset", ["bored", "sleepy", "excited"]), explanation: "He kicked a stone and felt tears coming. Those clues show he was upset.", hint: "What did Kofi do with his feet and his eyes?" }],
  [3, { type: "multiple-choice", style: "reading-comprehension", passage: TEAM, prompt: "What lesson does the story teach?", ...choices("Doing your best and learning from losing matters", ["Winning is the only thing that counts", "Coaches should not talk to players", "You should never run races"]), explanation: "Kofi ran his fastest ever and planned how to improve. The story shows that effort and learning matter more than one loss.", hint: "How did Kofi change at the end?" }],
  [3, { type: "multiple-select", style: "reading-comprehension", passage: OCTOPUS, prompt: "Which are ways an octopus stays safe? Choose all that are correct.", options: [{ id: "a", text: "It changes color to hide" }, { id: "b", text: "It squirts dark ink" }, { id: "c", text: "It opens jars" }, { id: "d", text: "It swims away fast" }], answer: { kind: "options", optionIds: ["a", "b", "d"] }, explanation: "Changing color, squirting ink and swimming away help it escape danger. Opening jars is how it gets food.", hint: "Which ones happen \"when it is in danger\"?" }],
];

export function authoredElaGrade2(): Question[] {
  const out: Question[] = [];
  const add = (skill: string, entries: Entry[]) => {
    const counters: Record<number, number> = { 1: 0, 2: 0, 3: 0 };
    for (const [d, draft] of entries) out.push(build(skill, d, ++counters[d], { seconds: 45 + d * 15 + (draft.passage ? 30 : 0), ...draft }));
  };
  add("g2e.phonics", phonics);
  add("g2e.vocabulary", vocabulary);
  add("g2e.grammar", grammar);
  add("g2e.punctuation", punctuation);
  add("g2e.reading", reading);
  return out;
}
