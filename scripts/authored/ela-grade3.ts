import type { Difficulty, Question } from "../../src/content/types";
import { build, choices, type Draft } from "../lib/builders";

/**
 * Hand-authored Level 3 English (CCSS ELA Grade 3 informed). 8 questions per
 * skill; the blueprint draws 7. Words and names are chosen to read naturally
 * around the world, and no question depends on a spelling that differs
 * between English varieties.
 */
type Entry = [Difficulty, Draft];

const wordStudy: Entry[] = [
  [1, { type: "multiple-choice", prompt: "What does the suffix \"-ful\" mean in \"helpful\"?", ...choices("full of", ["without", "again", "not"]), explanation: "-ful means \"full of\". Helpful means full of help.", hint: "Think of cheerful and careful." }],
  [1, { type: "multiple-choice", prompt: "What does \"pre-\" mean in \"preheat\"?", ...choices("before", ["after", "again", "not"]), explanation: "pre- means before. You preheat an oven before you bake.", hint: "Think of preview: you see it before." }],
  [1, { type: "numeric", prompt: "How many syllables are in the word \"dinosaur\"?", answer: { kind: "number", value: 3 }, explanation: "di-no-saur: 3 syllables.", hint: "Clap the beats as you say it." }],
  [2, { type: "multiple-choice", prompt: "What does \"careless\" mean?", ...choices("without care", ["full of care", "caring again", "before caring"]), explanation: "-less means without. Careless means without care.", hint: "Think of homeless, fearless, endless." }],
  [2, { type: "multiple-choice", prompt: "Which word means \"to not agree\"?", ...choices("disagree", ["reagree", "agreeful", "agreeless"]), explanation: "dis- means not or the opposite of. Disagree means not agree.", hint: "Think of dislike and disappear." }],
  [2, { type: "multiple-choice", prompt: "What is the base (root) word in \"unbreakable\"?", ...choices("break", ["able", "un", "breaka"]), explanation: "un + break + able. The base word is break. Unbreakable means not able to be broken.", hint: "Cover the beginning and the ending. What is left?" }],
  [3, { type: "multiple-choice", prompt: "Add \"-ing\" to \"hop\". Which spelling is correct?", ...choices("hopping", ["hoping", "hopeing", "hopying"]), explanation: "For a short word with one short vowel and one final consonant, double the consonant: hop → hopping. (\"hoping\" comes from hope!)", hint: "hop has a short o. Do you double the p?" }],
  [3, { type: "multiple-choice", prompt: "Which word means \"one who teaches\"?", ...choices("teacher", ["teaching", "taught", "teachable"]), explanation: "The suffix -er can mean \"a person who\": teach → teacher, paint → painter.", hint: "Think of baker and farmer." }],
];

const vocabulary: Entry[] = [
  [1, { type: "multiple-choice", style: "reading-comprehension", prompt: "\"The ancient castle was built over 800 years ago.\" What does \"ancient\" mean?", ...choices("very old", ["very tall", "brand new", "very small"]), explanation: "The clue \"over 800 years ago\" tells us ancient means very old.", hint: "Use the clue: when was it built?" }],
  [1, { type: "multiple-choice", prompt: "Which word is an antonym (opposite) of \"generous\"?", ...choices("selfish", ["kind", "giving", "friendly"]), explanation: "Generous means happy to share. Selfish means not wanting to share.", hint: "Generous people share. What is the opposite?" }],
  [1, { type: "multiple-choice", prompt: "Which word is a synonym (same meaning) of \"quick\"?", ...choices("fast", ["slow", "quiet", "late"]), explanation: "Quick and fast mean the same thing.", hint: "A cheetah is quick. It is also…" }],
  [2, { type: "multiple-choice", prompt: "\"It's raining cats and dogs!\" What does this mean?", ...choices("It is raining very hard", ["Pets are falling from the sky", "It is a little cloudy", "Animals are playing outside"]), explanation: "This is an idiom: a saying that doesn't mean exactly what the words say. It means it's raining very hard.", hint: "Idioms are not meant to be taken word for word." }],
  [2, { type: "multiple-choice", prompt: "Which word shows the strongest feeling? (warm, hot, boiling)", ...choices("boiling", ["warm", "hot", "cool"]), explanation: "warm → hot → boiling. Words can show shades of meaning, from a little to a lot.", hint: "Which one is the hottest?" }],
  [2, { type: "multiple-choice", prompt: "In which sentence does \"light\" mean \"not heavy\"?", ...choices("The bag is light enough to carry.", ["Turn on the light, please.", "The sun gives us light.", "Light the candle carefully."]), explanation: "Some words have more than one meaning. \"Light enough to carry\" means not heavy.", hint: "Which one is about how much something weighs?" }],
  [3, { type: "multiple-choice", prompt: "\"Ravi was all ears when his grandpa told stories.\" What does \"all ears\" mean?", ...choices("listening carefully", ["having big ears", "falling asleep", "talking loudly"]), explanation: "\"All ears\" is an idiom that means listening very carefully.", hint: "What do you use your ears for?" }],
  [3, { type: "multiple-choice", style: "reading-comprehension", prompt: "\"The hikers were exhausted after climbing all day, so they rested.\" What does \"exhausted\" mean?", ...choices("very tired", ["very excited", "very lost", "very cold"]), explanation: "They climbed all day and then rested, so exhausted must mean very tired.", hint: "Why did they need to rest?" }],
];

const grammar: Entry[] = [
  [1, { type: "multiple-choice", prompt: "Choose the past tense: \"Yesterday, we ___ a song.\"", ...choices("sang", ["sing", "sings", "singing"]), explanation: "Sing is an irregular verb. Its past tense is sang.", hint: "Yesterday means it already happened." }],
  [1, { type: "multiple-choice", prompt: "Choose the future tense: \"Tomorrow, I ___ my grandma.\"", ...choices("will visit", ["visited", "visits", "was visiting"]), explanation: "\"Will\" shows that something is going to happen in the future.", hint: "Tomorrow hasn't happened yet." }],
  [1, { type: "multiple-choice", prompt: "Which word is an adverb (it tells HOW)? \"The turtle walked slowly.\"", ...choices("slowly", ["turtle", "walked", "the"]), explanation: "Slowly tells how the turtle walked. Many adverbs end in -ly.", hint: "Which word tells how it walked?" }],
  [2, { type: "multiple-choice", prompt: "Which is correct? \"A cheetah is ___ than a lion.\"", ...choices("faster", ["fast", "fastest", "more fast"]), explanation: "To compare two things, add -er: fast → faster. Use -est for three or more.", hint: "You are comparing two animals." }],
  [2, { type: "multiple-choice", prompt: "Which sentence is correct?", ...choices("My brother plays the drums.", ["My brother play the drums.", "My brother playing the drums.", "My brother are playing the drums."]), explanation: "One person (my brother) takes \"plays\". The subject and verb must agree.", hint: "One brother → plays." }],
  [2, { type: "multiple-choice", prompt: "Choose the best joining word: \"I wanted to go outside, ___ it was raining.\"", ...choices("but", ["and", "so", "because"]), explanation: "\"But\" joins two ideas that go against each other: wanting to go out, but rain.", hint: "The second part is a problem for the first part." }],
  [3, { type: "multiple-choice", prompt: "Which is correct? \"Of the three hills, this one is the ___.\"", ...choices("highest", ["higher", "high", "most high"]), explanation: "Comparing three or more things uses -est: highest.", hint: "How many hills are being compared?" }],
  [3, { type: "multiple-choice", prompt: "What is the plural of \"mouse\"?", ...choices("mice", ["mouses", "mousies", "meese"]), explanation: "Mouse is an irregular noun: one mouse, two mice.", hint: "This one changes its middle, like foot → feet." }],
];

const punctuation: Entry[] = [
  [1, { type: "multiple-choice", prompt: "Which sentence uses quotation marks correctly?", ...choices("Lena said, \"Let's play.\"", ["Lena said, Let's play.\"", "\"Lena said, Let's play.", "Lena \"said, Let's play.\""]), explanation: "Quotation marks go around the exact words someone says: \"Let's play.\"", hint: "Put the marks around only the words Lena says." }],
  [1, { type: "multiple-choice", prompt: "Which shows the toys belong to one dog?", ...choices("the dog's toys", ["the dogs toys", "the dogs' toy", "the dog toys's"]), explanation: "For one owner, add 's: the dog's toys.", hint: "One dog: apostrophe, then s." }],
  [1, { type: "multiple-choice", prompt: "A book is called \"the lost kite\". Which words in the title need capital letters?", ...choices("The, Lost and Kite", ["only The", "only Kite", "none of them"]), explanation: "In titles, the first word and the important words start with capital letters: The Lost Kite.", hint: "The first word and the important words get capitals." }],
  [2, { type: "multiple-choice", prompt: "Which is the contraction for \"they are\"?", ...choices("they're", ["their", "there", "theyre"]), explanation: "they're = they are. The apostrophe takes the place of the missing letter a.", hint: "Which one has an apostrophe?" }],
  [2, { type: "multiple-choice", prompt: "Where does the comma go? \"After lunch we went swimming.\"", ...choices("After lunch, we went swimming.", ["After, lunch we went swimming.", "After lunch we, went swimming.", "After lunch we went, swimming."]), explanation: "A comma goes after an opening phrase like \"After lunch\" so the reader pauses.", hint: "Where would you take a little breath?" }],
  [2, { type: "multiple-choice", prompt: "Which sentence uses \"their\" correctly?", ...choices("The children packed their bags.", ["Their going to the zoo.", "Put the box over their.", "Their is a cat outside."]), explanation: "\"Their\" means belonging to them. \"They're\" means they are, and \"there\" is a place.", hint: "Which one is about something that belongs to them?" }],
  [3, { type: "multiple-choice", prompt: "Which shows the bikes belong to two girls?", ...choices("the girls' bikes", ["the girl's bikes", "the girls bikes", "the girls's bikes"]), explanation: "For a plural owner that ends in s, put the apostrophe after the s: the girls' bikes.", hint: "Two girls → girls, then the apostrophe." }],
  [3, { type: "multiple-choice", prompt: "Which sentence is punctuated correctly?", ...choices("\"Watch out!\" shouted Mo.", ["\"Watch out\" shouted Mo!", "Watch out! \"shouted Mo.\"", "\"Watch out!\" shouted Mo!"]), explanation: "The exclamation mark belongs to Mo's words, so it goes inside the quotation marks.", hint: "Which words are Mo's exact words?" }],
];

const BEES = "Bees are tiny, but they do a giant job. As bees fly from flower to flower to drink nectar, they carry pollen with them. This helps plants make fruits and seeds. Without bees, we would have far fewer apples, berries and almonds. That is why many people plant flowers to help bees.";
const KITE = "Sana's kite would not fly. She ran and ran, but it kept crashing. Her friend Jun said, \"Let's look at it.\" Together they found that the tail was too short. Sana tied on a longer ribbon. This time, the kite climbed high into the sky. \"We fixed it together!\" Sana cheered.";
const SHELL = "Hermit crabs do not grow their own shells. Instead, they live in empty shells left by other animals. As a hermit crab grows, its shell gets too tight. Then it searches for a bigger shell and moves in. Some hermit crabs even line up from biggest to smallest to swap shells!";

const reading: Entry[] = [
  [1, { type: "multiple-choice", style: "reading-comprehension", passage: BEES, prompt: "What is the main idea of this text?", ...choices("Bees do an important job helping plants", ["Bees are very small", "Almonds grow on trees", "Flowers come in many colors"]), explanation: "Most of the sentences explain how bees help plants make fruit and seeds. That is the main idea.", hint: "What is the whole text mostly about?" }],
  [1, { type: "multiple-choice", style: "reading-comprehension", passage: KITE, prompt: "What was the problem in the story?", ...choices("The kite would not fly", ["Sana lost her friend", "It started to rain", "The kite was the wrong color"]), explanation: "The story starts with the problem: Sana's kite would not fly.", hint: "What went wrong at the beginning?" }],
  [1, { type: "multiple-choice", style: "reading-comprehension", passage: SHELL, prompt: "Where do hermit crabs live?", ...choices("in empty shells from other animals", ["in shells they grow themselves", "in holes in trees", "in nests made of grass"]), explanation: "The text says they live in empty shells left by other animals.", hint: "Look at the second sentence." }],
  [2, { type: "multiple-choice", style: "reading-comprehension", passage: SHELL, prompt: "Why does a hermit crab look for a new shell?", ...choices("Its shell gets too tight as it grows", ["It wants a prettier color", "Its shell breaks every day", "Other crabs tell it to move"]), explanation: "As it grows, its shell gets too tight. That is the cause; finding a new shell is the effect.", hint: "Look for what happens \"as a hermit crab grows\"." }],
  [2, { type: "multiple-choice", style: "reading-comprehension", passage: KITE, prompt: "How did Sana and Jun solve the problem?", ...choices("They tied on a longer tail", ["They bought a new kite", "They waited for more wind", "They gave up and went home"]), explanation: "They found the tail was too short, so Sana tied on a longer ribbon.", hint: "What did they find and change?" }],
  [2, { type: "multiple-choice", style: "reading-comprehension", passage: BEES, prompt: "Which sentence is an opinion, not a fact?", ...choices("Bees are the most beautiful insects.", ["Bees carry pollen from flower to flower.", "Bees drink nectar.", "Bees help plants make seeds."]), explanation: "A fact can be checked. \"Most beautiful\" is what someone thinks or feels, so it is an opinion.", hint: "Which one can't be proved true for everyone?" }],
  [3, { type: "multiple-choice", style: "reading-comprehension", passage: KITE, prompt: "What lesson does the story teach?", ...choices("Working together can help solve problems", ["Kites are too hard to fly", "Always buy a long kite", "Never ask friends for help"]), explanation: "Sana cheers, \"We fixed it together!\" The lesson is about teamwork and not giving up.", hint: "What does Sana say at the end?" }],
  [3, { type: "multiple-choice", style: "reading-comprehension", passage: BEES, prompt: "Why do many people plant flowers? Use the text.", ...choices("To help bees", ["To scare bees away", "To make honey themselves", "To grow almonds in the garden"]), explanation: "The last sentence says people plant flowers to help bees.", hint: "Look for the words \"That is why\"." }],
];

export function authoredElaGrade3(): Question[] {
  const out: Question[] = [];
  const add = (skill: string, entries: Entry[]) => {
    const counters: Record<number, number> = { 1: 0, 2: 0, 3: 0 };
    for (const [d, draft] of entries) out.push(build(skill, d, ++counters[d], { seconds: 50 + d * 15 + (draft.passage ? 40 : 0), ...draft }));
  };
  add("g3e.word-study", wordStudy);
  add("g3e.vocabulary", vocabulary);
  add("g3e.grammar", grammar);
  add("g3e.punctuation", punctuation);
  add("g3e.reading", reading);
  return out;
}
