import type { Difficulty, Question } from "../../src/content/types";
import { build, choices, type Draft } from "../lib/builders";

/**
 * Hand-authored Level 1 Science (NGSS K–1 informed). 8 questions per skill;
 * the blueprint draws 7. Questions are short and many show a picture, so a
 * beginning reader can answer with "Read this to me".
 */
type Entry = [Difficulty, Draft];

const pic = (emoji: string, count: number, alt: string) => ({ media: { kind: "objects" as const, emoji, count, alt } });

const living: Entry[] = [
  [1, { type: "multiple-choice", style: "image", prompt: "Which one is a living thing?", ...choices("a dog 🐶", ["a rock 🪨", "a ball ⚽", "a spoon 🥄"]), explanation: "A dog is alive: it eats, breathes, grows and can have babies. Rocks, balls and spoons cannot.", hint: "Which one eats and grows?" }],
  [1, { type: "true-false", style: "image", prompt: "True or false: A tree is a living thing.", ...pic("🌳", 1, "A tree"), answer: { kind: "boolean", value: true }, explanation: "Trees are alive. They need water, air and sunlight, and they grow.", hint: "Does a tree grow?" }],
  [1, { type: "multiple-choice", prompt: "What do ALL animals need to stay alive?", ...choices("food and water", ["toys and games", "shoes and hats", "books and pencils"]), explanation: "Every animal needs food, water and air to live.", hint: "What do you need every day to stay healthy?" }],
  [2, { type: "multiple-choice", style: "image", prompt: "What do plants need to grow?", ...pic("🌱", 1, "A small plant"), ...choices("water, air and sunlight", ["candy and juice", "darkness and ice", "only sand"]), explanation: "Plants make their own food using sunlight, air and water from the soil.", hint: "Plants drink and love the sun." }],
  [2, { type: "multiple-choice", prompt: "Which one is NOT a living thing?", ...choices("a cloud", ["a bird", "a flower", "a fish"]), explanation: "A cloud doesn't eat, grow or have babies. Birds, flowers and fish are alive.", hint: "Which one can't grow or have babies?" }],
  [2, { type: "multiple-choice", prompt: "Why does a bird build a nest?", ...choices("To keep its eggs and babies safe", ["To play hide and seek", "To keep the rain off the tree", "To store its toys"]), explanation: "Animals need shelter. A nest keeps eggs and baby birds safe and warm.", hint: "What does a bird put in its nest?" }],
  [3, { type: "multiple-select", prompt: "Which of these are signs that something is alive? Choose all that are correct.", options: [{ id: "a", text: "It grows" }, { id: "b", text: "It needs food or water" }, { id: "c", text: "It is shiny" }, { id: "d", text: "It can have babies (or seeds)" }], answer: { kind: "options", optionIds: ["a", "b", "d"] }, explanation: "Living things grow, need food or water, and make new living things. Being shiny doesn't mean something is alive.", hint: "Think about what plants and animals both do." }],
  [3, { type: "multiple-choice", style: "scenario", prompt: "Mia forgot to water her plant for two weeks. What will most likely happen?", ...pic("🪴", 1, "A potted plant"), ...choices("The plant will droop and may die", ["The plant will grow faster", "The plant will turn into a tree", "Nothing will change"]), explanation: "Plants need water to live. Without it, they droop (wilt) and can die.", hint: "What happens to you if you don't drink?" }],
];

const partsParents: Entry[] = [
  [1, { type: "multiple-choice", prompt: "Which part of a plant takes in water from the soil?", ...choices("roots", ["flowers", "leaves", "fruit"]), explanation: "Roots grow under the ground and soak up water like a straw.", hint: "This part is hidden under the ground." }],
  [1, { type: "multiple-choice", style: "image", prompt: "What does a fish use to swim?", ...pic("🐟", 1, "A fish"), ...choices("fins and tail", ["wings", "legs", "horns"]), explanation: "Fish move their fins and tail to swim through the water.", hint: "Look at the parts that stick out of the fish." }],
  [1, { type: "multiple-choice", prompt: "A baby dog is called a…", ...choices("puppy", ["kitten", "calf", "chick"]), explanation: "A baby dog is a puppy. A kitten is a baby cat, a calf a baby cow, a chick a baby bird.", hint: "Woof woof!" }],
  [2, { type: "multiple-choice", prompt: "Which part of a plant makes food using sunlight?", ...choices("leaves", ["roots", "stem", "seeds"]), explanation: "Green leaves catch sunlight and use it to make food for the plant.", hint: "This part is usually green and flat." }],
  [2, { type: "multiple-choice", style: "image", prompt: "What do a turtle's hard shell and a porcupine's sharp quills both do?", ...pic("🐢", 1, "A turtle"), ...choices("Protect the animal", ["Help it fly", "Help it see", "Keep it cool"]), explanation: "A shell and quills are body parts that help keep the animal safe from danger.", hint: "How do they help when a hungry animal comes near?" }],
  [2, { type: "true-false", prompt: "True or false: Baby animals usually look a lot like their parents, but not exactly the same.", answer: { kind: "boolean", value: true }, explanation: "Babies look like their parents (a kitten looks like a cat) but each one is a little different.", hint: "Think of puppies in one family." }],
  [3, { type: "multiple-choice", style: "scenario", prompt: "A baby bird is hungry and chirps loudly. What does the parent bird do?", ...choices("Brings it food", ["Flies far away", "Builds a new nest", "Hides in the grass"]), explanation: "Parent animals help their babies survive, for example by feeding them when they cry or chirp.", hint: "How do parents help when babies are hungry?" }],
  [3, { type: "multiple-choice", prompt: "Some people invented helmets after looking at hard shells on animals. What do helmets do?", ...choices("Protect our heads", ["Help us swim", "Help us hear better", "Keep our feet warm"]), explanation: "People copy ideas from plants and animals. A shell protects a turtle; a helmet protects our head.", hint: "What does a shell do for a turtle?" }],
];

const lightSound: Entry[] = [
  [1, { type: "multiple-choice", prompt: "What do we need to be able to see things?", ...choices("light", ["sound", "wind", "water"]), explanation: "We see when light bounces off things and into our eyes. In total darkness we can't see.", hint: "What do you turn on in a dark room?" }],
  [1, { type: "multiple-choice", style: "image", prompt: "Which one gives off its own light?", ...choices("the sun ☀️", ["a mirror 🪞", "a rock 🪨", "a book 📖"]), explanation: "The sun makes its own light. A mirror only reflects light from somewhere else.", hint: "Which one shines even with all the lamps off?" }],
  [1, { type: "multiple-choice", prompt: "What makes a sound when you pluck it?", ...choices("a guitar string", ["a pillow", "a cotton ball", "a sock"]), explanation: "A plucked string shakes back and forth (vibrates). Vibrations make sound.", hint: "Which one can play music?" }],
  [2, { type: "multiple-choice", prompt: "Why do you have a shadow on a sunny day?", ...choices("Your body blocks the sunlight", ["The sun is behind a cloud", "Shadows are made of water", "The ground is wet"]), explanation: "Light can't pass through your body, so it makes a dark shape (a shadow) behind you.", hint: "Something is blocking the light." }],
  [2, { type: "multiple-choice", prompt: "Light passes through which one so you can see through it?", ...choices("a clear window", ["a wooden door", "a brick wall", "a cardboard box"]), explanation: "Clear glass lets light pass through. Wood, brick and cardboard block light.", hint: "Which one can you see through?" }],
  [2, { type: "true-false", prompt: "True or false: When you touch a ringing bell, you can feel it shaking.", answer: { kind: "boolean", value: true }, explanation: "Sound is made by vibrations. A ringing bell shakes very fast, and you can feel it.", hint: "Sound comes from things that vibrate." }],
  [3, { type: "multiple-choice", style: "scenario", prompt: "Leo shines a flashlight at a mirror. What happens to the light?", ...choices("It bounces off the mirror", ["It disappears inside the mirror", "It turns into sound", "It makes the mirror melt"]), explanation: "Mirrors reflect light: the light bounces off and goes in a new direction.", hint: "What do you see when you look in a mirror?" }],
  [3, { type: "multiple-choice", style: "scenario", prompt: "Two friends make a phone from two cups and a string. Why can they hear each other?", ...choices("The string vibrates and carries the sound", ["The cups have tiny speakers", "The string is full of water", "Light travels along the string"]), explanation: "Talking makes the cup vibrate, the string carries the vibrations, and the other cup turns them back into sound.", hint: "Sound is made of vibrations." }],
];

const sky: Entry[] = [
  [1, { type: "multiple-choice", prompt: "When can we usually see the sun in the sky?", ...choices("in the daytime", ["only at midnight", "never", "only when it rains"]), explanation: "We see the sun during the day. At night our side of Earth faces away from the sun.", hint: "Is it light or dark outside when you see the sun?" }],
  [1, { type: "multiple-choice", style: "image", prompt: "What can we often see in the sky at night?", ...pic("🌙", 1, "A crescent moon"), ...choices("the moon and stars", ["rainbows", "the noon sun", "butterflies"]), explanation: "At night we can often see the moon and many stars.", hint: "Look at the picture." }],
  [1, { type: "multiple-choice", prompt: "Which season is usually the coldest?", ...choices("winter", ["summer", "spring", "autumn (fall)"]), explanation: "Winter is usually the coldest season. (In some warm places near the equator, it stays warm all year!)", hint: "When might it snow?" }],
  [2, { type: "multiple-choice", prompt: "Where does the sun seem to be in the morning?", ...choices("low in the east", ["high overhead", "low in the west", "under the ground"]), explanation: "The sun seems to rise in the east in the morning, is high around noon, and sets in the west.", hint: "The sun rises in the east." }],
  [2, { type: "multiple-choice", prompt: "Why does it get dark at night?", ...choices("Earth turns, and our side faces away from the sun", ["The sun turns off", "Clouds cover the whole sky", "The moon blocks the sun every night"]), explanation: "Earth spins like a top. When our side faces away from the sun, it is night.", hint: "Earth is spinning." }],
  [2, { type: "true-false", prompt: "True or false: Summer days have more hours of daylight than winter days.", answer: { kind: "boolean", value: true }, explanation: "In summer the sun rises earlier and sets later, so there are more hours of daylight.", hint: "Is it still light at dinner time in summer?" }],
  [3, { type: "multiple-choice", prompt: "The moon looks a little different each night over a month. This is a…", ...choices("pattern we can predict", ["sign the moon is breaking", "trick of the clouds", "change that never repeats"]), explanation: "The moon's shape seems to change in a pattern that repeats about every month, so we can predict it.", hint: "Does the moon's shape repeat?" }],
  [3, { type: "multiple-choice", style: "scenario", prompt: "Zara measures her shadow in the morning and at noon. When is her shadow shortest?", ...choices("at noon, when the sun is high", ["in the morning, when the sun is low", "It is always the same", "Shadows only happen at night"]), explanation: "When the sun is high in the sky at noon, shadows are short. Low sun makes long shadows.", hint: "Think about where the sun is." }],
];

const weather: Entry[] = [
  [1, { type: "multiple-choice", style: "image", prompt: "What is the weather like in the picture?", ...pic("🌧️", 3, "Three rain clouds"), ...choices("rainy", ["sunny", "snowy", "windy"]), explanation: "The clouds are dropping rain, so it is rainy.", hint: "What is falling from the clouds?" }],
  [1, { type: "multiple-choice", prompt: "What should you wear on a cold, snowy day?", ...choices("a warm coat and gloves", ["a swimsuit", "sandals and shorts", "a sun hat only"]), explanation: "Warm clothes like coats, hats and gloves keep your body warm in the snow.", hint: "How do you stay warm?" }],
  [1, { type: "multiple-choice", style: "image", prompt: "What tool shows how hot or cold it is?", media: { kind: "scene", scene: "thermometer", alt: "A thermometer" }, ...choices("a thermometer", ["a ruler", "a spoon", "a clock"]), explanation: "A thermometer measures temperature: how hot or cold something is.", hint: "Look at the picture." }],
  [2, { type: "multiple-choice", prompt: "Why do weather forecasters tell us about big storms?", ...choices("So people can get ready and stay safe", ["So people can play outside", "To make the storm stronger", "To stop the storm"]), explanation: "Forecasts help people prepare for storms, like staying indoors and keeping safe.", hint: "How does knowing early help you?" }],
  [2, { type: "multiple-choice", style: "image", prompt: "What tool collects rain so we can measure how much fell?", media: { kind: "scene", scene: "rain-gauge", alt: "A rain gauge" }, ...choices("a rain gauge", ["a magnet", "a thermometer", "a mirror"]), explanation: "A rain gauge catches rain so we can measure how much fell.", hint: "Look at the picture." }],
  [2, { type: "true-false", prompt: "True or false: Sunlight warms the ground, water and air.", answer: { kind: "boolean", value: true }, explanation: "The sun warms Earth's surface. That's why a sidewalk feels hot on a sunny day.", hint: "Have you touched a slide in the sun?" }],
  [3, { type: "multiple-choice", style: "scenario", prompt: "Sam leaves an ice cube in the sun and another in the shade. Which melts first?", ...choices("the one in the sun", ["the one in the shade", "Both at exactly the same time", "Neither will melt"]), explanation: "Sunlight warms things, so the ice in the sun gets warmer and melts first.", hint: "Which spot is warmer?" }],
  [3, { type: "multiple-choice", style: "scenario", prompt: "Kids want to keep the sandbox cool on hot days. What is the best idea?", ...choices("Put up a shade cover over it", ["Paint the sand black", "Move it closer to a sunny wall", "Cover it with a dark plastic sheet"]), explanation: "A shade cover blocks sunlight, so the sand stays cooler. Dark colors soak up more heat.", hint: "What blocks the sun?" }],
];

export function authoredScienceGrade1(): Question[] {
  const out: Question[] = [];
  const add = (skill: string, entries: Entry[]) => {
    const counters: Record<number, number> = { 1: 0, 2: 0, 3: 0 };
    for (const [d, draft] of entries) out.push(build(skill, d, ++counters[d], { seconds: 45 + d * 15, ...draft }));
  };
  add("g1s.living", living);
  add("g1s.parts-parents", partsParents);
  add("g1s.light-sound", lightSound);
  add("g1s.sky", sky);
  add("g1s.weather", weather);
  return out;
}
