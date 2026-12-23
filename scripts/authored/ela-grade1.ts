import type { Difficulty, Question } from "../../src/content/types";
import { build, choices, type Draft } from "../lib/builders";

/**
 * Hand-authored Level 1 English (CCSS ELA Grade 1 informed). 8 questions per
 * skill; the blueprint draws 7. Early questions lean on pictures, so a child
 * who is just starting to read can still answer (with "Read this to me").
 * Names and words are chosen to read naturally around the world.
 */
type Entry = [Difficulty, Draft];

const pic = (emoji: string, alt: string) => ({ media: { kind: "objects" as const, emoji, count: 1, alt } });

const lettersSounds: Entry[] = [
  [1, { type: "multiple-choice", style: "image", prompt: "What sound does this word start with? 🐟 fish", ...pic("🐟", "A fish"), ...choices("f", ["s", "m", "t"]), explanation: "Fish starts with the \"fff\" sound, like a little fan blowing.", hint: "Say \"fish\" slowly. What does your mouth do first?" }],
  [1, { type: "multiple-choice", style: "image", prompt: "What sound does this word start with? 🐝 bee", ...pic("🐝", "A bee"), ...choices("b", ["d", "p", "v"]), explanation: "Bee starts with \"b\": your lips pop together.", hint: "Put your lips together and pop!" }],
  [1, { type: "multiple-choice", style: "image", prompt: "Which word starts with the same sound as ☀️ sun?", ...pic("☀️", "The sun"), ...choices("sock", ["moon", "fox", "cup"]), explanation: "Sun and sock both start with \"sss\", like a snake.", hint: "Listen for the snake sound: sss." }],
  [2, { type: "multiple-choice", style: "image", prompt: "What sound does this word END with? 🐱 cat", ...pic("🐱", "A cat"), ...choices("t", ["c", "a", "p"]), explanation: "c-a-t: the last sound is \"t\".", hint: "Say the word and listen to the very end." }],
  [2, { type: "multiple-choice", prompt: "Which word has the short \"a\" sound, like in \"apple\"?", ...choices("hat", ["hot", "hit", "hut"]), explanation: "h-a-t has the short \"a\" sound, just like apple.", hint: "Say \"a-a-apple\". Which word has that sound in the middle?" }],
  [2, { type: "multiple-choice", prompt: "Put the sounds together: c - u - p. What word is it?", ...choices("cup", ["cap", "pup", "cut"]), explanation: "c + u + p blends into \"cup\".", hint: "Say the sounds faster and faster until they join." }],
  [3, { type: "numeric", style: "image", prompt: "How many sounds do you hear in the word \"ship\"? 🚢", ...pic("🚢", "A ship"), answer: { kind: "number", value: 3 }, explanation: "sh - i - p: 3 sounds. \"sh\" is two letters but only one sound!", hint: "Tap a finger for each sound you hear." }],
  [3, { type: "multiple-choice", prompt: "Change the first sound in \"pig\" to \"w\". What new word do you make?", ...choices("wig", ["wag", "win", "pin"]), explanation: "pig → wig. Only the first sound changes.", hint: "Keep \"-ig\" and put \"w\" in front." }],
];

const sightWords: Entry[] = [
  [1, { type: "multiple-choice", prompt: "Which word is \"the\"?", ...choices("the", ["then", "they", "he"]), explanation: "\"the\" is one of the most used words in English. Learning it by sight helps you read fast.", hint: "It is a short word with 3 letters: t-h-e." }],
  [1, { type: "multiple-choice", prompt: "Which word rhymes with \"cat\"?", ...choices("hat", ["cup", "dog", "car"]), explanation: "cat and hat both end with \"-at\". They are in the same word family.", hint: "Rhyming words sound the same at the end." }],
  [1, { type: "multiple-choice", prompt: "Finish the sentence: \"I ___ a dog.\"", ...choices("see", ["sea", "she", "so"]), explanation: "\"I see a dog.\" makes sense. \"see\" means look with your eyes.", hint: "Which word means look?" }],
  [2, { type: "multiple-choice", prompt: "Which word belongs in the \"-op\" family, like \"top\"?", ...choices("hop", ["hip", "hat", "hot"]), explanation: "top, hop, mop and stop all end with \"-op\".", hint: "Look at the end of each word." }],
  [2, { type: "multiple-choice", prompt: "Finish the sentence: \"Can you come ___ my house?\"", ...choices("to", ["go", "no", "do"]), explanation: "\"Can you come to my house?\" uses \"to\".", hint: "Read the sentence with each word. Which one sounds right?" }],
  [2, { type: "multiple-choice", prompt: "Finish the sentence: \"They ___ playing in the park.\"", ...choices("are", ["is", "am", "be"]), explanation: "We say \"they are\": more than one person takes \"are\".", hint: "They means more than one person." }],
  [3, { type: "multiple-choice", prompt: "Which word does NOT rhyme with the others: \"cake, lake, bike, make\"?", ...choices("bike", ["cake", "lake", "make"]), explanation: "cake, lake and make end with \"-ake\". bike ends with \"-ike\".", hint: "Say each word and listen to the end." }],
  [3, { type: "multiple-choice", prompt: "Finish the sentence: \"___ is your name?\"", ...choices("What", ["Who", "Where", "When"]), explanation: "\"What is your name?\" asks for a name. Who asks for a person, where for a place, when for a time.", hint: "You are asking for a name, not a place or a time." }],
];

const words: Entry[] = [
  [1, { type: "multiple-choice", prompt: "Which one is a fruit?", ...choices("banana 🍌", ["chair 🪑", "shoe 👟", "car 🚗"]), explanation: "A banana is a fruit. The others are things we use.", hint: "Which one can you eat?" }],
  [1, { type: "multiple-choice", prompt: "What is the opposite of \"big\"?", ...choices("small", ["tall", "huge", "round"]), explanation: "Big and small are opposites.", hint: "Think of an elephant and a mouse." }],
  [1, { type: "multiple-choice", prompt: "Which word tells about color?", ...choices("red", ["run", "ten", "soft"]), explanation: "Red is a color. Words that describe things are called describing words.", hint: "Look around: which word is a color?" }],
  [2, { type: "multiple-choice", prompt: "Which word does NOT belong: dog, cat, cow, apple?", ...choices("apple", ["dog", "cat", "cow"]), explanation: "Dog, cat and cow are animals. An apple is a fruit.", hint: "Three of them are animals." }],
  [2, { type: "multiple-choice", prompt: "What is the opposite of \"up\"?", ...choices("down", ["out", "on", "over"]), explanation: "Up and down are opposites.", hint: "Where does a ball go after you throw it up?" }],
  [2, { type: "multiple-choice", prompt: "Which word means almost the same as \"happy\"?", ...choices("glad", ["sad", "mad", "bad"]), explanation: "Happy and glad mean nearly the same thing.", hint: "Which word would make you smile?" }],
  [3, { type: "multiple-choice", prompt: "Which word is the biggest way to say \"big\"?", ...choices("giant", ["big", "large", "little"]), explanation: "Big → large → giant. Giant is the strongest word.", hint: "Which word sounds the most enormous?" }],
  [3, { type: "multiple-choice", prompt: "A spoon, a fork and a cup are all things we use to…", ...choices("eat and drink", ["write", "play music", "sleep"]), explanation: "We use a spoon, a fork and a cup when we eat and drink.", hint: "Where do you use these things?" }],
];

const sentences: Entry[] = [
  [1, { type: "multiple-choice", prompt: "Which one is a complete sentence?", ...choices("The bird can fly.", ["the bird", "can fly", "bird fly the"]), explanation: "A sentence tells a whole idea: who (the bird) and what it does (can fly).", hint: "Which one tells a whole idea?" }],
  [1, { type: "multiple-choice", prompt: "Which end mark goes here? \"I like to read\"", ...choices(".", ["?", ",", "-"]), explanation: "It is a telling sentence, so it ends with a period (full stop).", hint: "Is it telling or asking?" }],
  [1, { type: "multiple-choice", prompt: "Which word should start with a capital letter? \"my dog is fun.\"", ...choices("my", ["dog", "is", "fun"]), explanation: "The first word of a sentence always starts with a capital letter: \"My dog is fun.\"", hint: "Look at the very first word." }],
  [2, { type: "multiple-choice", prompt: "Which end mark goes here? \"Do you like pizza\"", ...choices("?", [".", "!", ","]), explanation: "The sentence asks something, so it needs a question mark.", hint: "Is it asking?" }],
  [2, { type: "multiple-choice", prompt: "Which word is an action word (something you can do)?", ...choices("jump", ["ball", "blue", "tree"]), explanation: "You can jump! Action words are called verbs.", hint: "Which one can you DO?" }],
  [2, { type: "multiple-choice", prompt: "One cat, two…", ...choices("cats", ["cat", "cates", "catz"]), explanation: "For more than one, we usually add -s: cat → cats.", hint: "Add a letter to show more than one." }],
  [3, { type: "multiple-choice", prompt: "Which word needs a capital letter? \"I play with ali at the park.\"", ...choices("ali", ["play", "with", "park"]), explanation: "Ali is a person's name. Names of people start with a capital letter: \"I play with Ali at the park.\"", hint: "Look for a person's name." }],
  [3, { type: "ordering", prompt: "Put the words in order to make a sentence.", items: ["park.", "We", "the", "to", "went"], answer: { kind: "ordering", order: ["We", "went", "to", "the", "park."] }, explanation: "\"We went to the park.\" It starts with a capital and ends with a period.", hint: "The word with a capital goes first; the word with the period goes last." }],
];

const BALL = "Tom has a red ball. He kicks the ball to his sister Nia. Nia kicks it back. The ball goes up, up, up into a tree! Dad gets it down. Tom and Nia say, \"Thank you, Dad!\"";
const DUCK = "A little duck lives on a pond. Every morning she swims to find food. She eats bugs and plants. At night she sleeps in the tall grass where she is safe and warm.";
const RAIN = "It was raining. Zoe was sad because she could not go outside. Then Grandma had an idea. They built a big blanket fort and read books inside it. Zoe laughed. \"Rainy days can be fun!\"";

const reading: Entry[] = [
  [1, { type: "multiple-choice", style: "reading-comprehension", passage: BALL, prompt: "What color is Tom's ball?", ...choices("red", ["blue", "green", "yellow"]), explanation: "The first sentence says Tom has a red ball.", hint: "Look at the first sentence." }],
  [1, { type: "multiple-choice", style: "reading-comprehension", passage: DUCK, prompt: "Where does the duck live?", ...choices("on a pond", ["in a house", "in a tree", "at school"]), explanation: "The story says the little duck lives on a pond.", hint: "Look at the first sentence." }],
  [1, { type: "multiple-choice", style: "reading-comprehension", passage: RAIN, prompt: "What was the weather like?", ...choices("rainy", ["sunny", "snowy", "windy"]), explanation: "The story starts: \"It was raining.\"", hint: "Read the first sentence." }],
  [2, { type: "multiple-choice", style: "reading-comprehension", passage: BALL, prompt: "Where did the ball go?", ...choices("into a tree", ["into the sea", "under a car", "into a box"]), explanation: "The ball went up, up, up into a tree.", hint: "What did Dad have to get it down from?" }],
  [2, { type: "multiple-choice", style: "reading-comprehension", passage: DUCK, prompt: "What does the duck eat?", ...choices("bugs and plants", ["pizza and cake", "rocks and sand", "fish and bread"]), explanation: "The story says she eats bugs and plants.", hint: "Find the sentence with the word \"eats\"." }],
  [2, { type: "multiple-choice", style: "reading-comprehension", passage: RAIN, prompt: "Why was Zoe sad at first?", ...choices("She could not go outside", ["She lost her book", "Grandma went home", "Her fort fell down"]), explanation: "The story says Zoe was sad because she could not go outside.", hint: "Look for the word \"because\"." }],
  [3, { type: "multiple-choice", style: "reading-comprehension", passage: RAIN, prompt: "How did Zoe feel at the end?", ...choices("happy", ["sad", "angry", "scared"]), explanation: "Zoe laughed and said rainy days can be fun, so she felt happy.", hint: "What did Zoe do and say at the end?" }],
  [3, { type: "ordering", style: "reading-comprehension", passage: BALL, prompt: "Put what happened in order.", items: ["Dad got the ball down.", "Tom kicked the ball to Nia.", "The ball went into a tree."], answer: { kind: "ordering", order: ["Tom kicked the ball to Nia.", "The ball went into a tree.", "Dad got the ball down."] }, explanation: "First Tom kicked the ball, then it went into the tree, then Dad got it down.", hint: "What happened first in the story?" }],
];

export function authoredElaGrade1(): Question[] {
  const out: Question[] = [];
  const add = (skill: string, entries: Entry[]) => {
    const counters: Record<number, number> = { 1: 0, 2: 0, 3: 0 };
    for (const [d, draft] of entries) out.push(build(skill, d, ++counters[d], { seconds: 40 + d * 15 + (draft.passage ? 30 : 0), ...draft }));
  };
  add("g1e.letters-sounds", lettersSounds);
  add("g1e.sight-words", sightWords);
  add("g1e.words", words);
  add("g1e.sentences", sentences);
  add("g1e.reading", reading);
  return out;
}
