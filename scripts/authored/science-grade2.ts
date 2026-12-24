import type { Difficulty, Question } from "../../src/content/types";
import { build, choices, type Draft } from "../lib/builders";

/**
 * Hand-authored Level 2 Science (NGSS Grade 2 informed). 8 questions per
 * skill; the blueprint draws 7.
 */
type Entry = [Difficulty, Draft];

const pic = (emoji: string, count: number, alt: string) => ({ media: { kind: "objects" as const, emoji, count, alt } });

const matter: Entry[] = [
  [1, { type: "multiple-choice", prompt: "Which one is a liquid?", ...choices("milk", ["a brick", "a pencil", "a coin"]), explanation: "A liquid flows and takes the shape of its container, like milk in a glass.", hint: "Which one can you pour?" }],
  [1, { type: "multiple-choice", prompt: "Which one is a solid?", ...choices("a wooden block", ["orange juice", "water", "steam"]), explanation: "A solid keeps its own shape. A wooden block stays a block wherever you put it.", hint: "Which one keeps its shape?" }],
  [1, { type: "multiple-choice", prompt: "Which word describes how a pillow feels?", ...choices("soft", ["sharp", "heavy as a car", "see-through"]), explanation: "We describe materials by their properties, like soft, hard, rough, smooth, heavy or bendy.", hint: "How does it feel when you squeeze it?" }],
  [2, { type: "multiple-choice", style: "scenario", prompt: "You put water in the freezer overnight. What happens?", ...pic("🧊", 3, "Ice cubes"), ...choices("It turns into ice", ["It turns into juice", "It disappears", "It turns into sand"]), explanation: "Cooling water enough makes it freeze into solid ice.", hint: "What do you find in the freezer tray?" }],
  [2, { type: "multiple-choice", prompt: "Which material is best for a raincoat?", ...choices("plastic, because water can't get through", ["paper, because it is light", "cotton wool, because it is soft", "glass, because it is clear"]), explanation: "A raincoat needs a waterproof material. Plastic keeps water out; paper and cotton soak it up.", hint: "Which one keeps you dry?" }],
  [2, { type: "true-false", style: "scenario", prompt: "True or false: A chocolate bar left in a hot car can melt.", answer: { kind: "boolean", value: true }, explanation: "Heating can change a solid into a liquid. Chocolate melts when it gets warm.", hint: "What happens to chocolate in your warm hand?" }],
  [3, { type: "multiple-choice", prompt: "Which change CAN be undone?", ...choices("freezing water into ice", ["baking cake batter into a cake", "burning paper into ash", "cooking an egg"]), explanation: "Ice can melt back into water. A baked cake, ash or cooked egg can't go back to how they were.", hint: "Which one can go back to how it started?" }],
  [3, { type: "multiple-choice", style: "scenario", prompt: "A tower is built from 10 small blocks. The blocks are taken apart and built into a car. What is true?", ...choices("The same pieces can make a different object", ["The car has more blocks than the tower", "The blocks changed into new material", "The tower had different blocks"]), explanation: "Things made of small pieces can be taken apart and built into something new, using the same pieces.", hint: "Did any blocks get added or taken away?" }],
];

const plants: Entry[] = [
  [1, { type: "multiple-choice", prompt: "What do seeds need to start growing (sprout)?", ...choices("water and warmth", ["darkness and ice", "salt and sand", "only wind"]), explanation: "Most seeds need water and warmth to sprout. Then the plant needs sunlight to grow.", hint: "What do you give seeds after you plant them?" }],
  [1, { type: "multiple-choice", style: "image", prompt: "What do bees carry from flower to flower?", ...pic("🐝", 1, "A bee"), ...choices("pollen", ["rocks", "water", "leaves"]), explanation: "Bees carry pollen between flowers. This helps plants make seeds and fruit.", hint: "It's a yellow powder inside flowers." }],
  [1, { type: "true-false", prompt: "True or false: Plants need light to grow well.", answer: { kind: "boolean", value: true }, explanation: "Plants use light to make their food. Without light, they grow weak and pale.", hint: "Why do plants grow toward windows?" }],
  [2, { type: "multiple-choice", style: "scenario", prompt: "Two bean plants get the same water. One is kept in a dark cupboard, one by a sunny window. After two weeks, which is healthier?", ...choices("the one by the window", ["the one in the cupboard", "They will look exactly the same", "Neither will grow at all"]), explanation: "Only the amount of light was different, and the plant with light grew better. That shows plants need light.", hint: "What was different between the two plants?" }],
  [2, { type: "multiple-choice", prompt: "How does a dandelion spread its seeds?", ...choices("The wind blows its fluffy seeds", ["It rolls them down hills", "It throws them with its leaves", "It buries them with its roots"]), explanation: "Dandelion seeds have fluffy parachutes so the wind can carry them far away.", hint: "What happens when you blow on a dandelion?" }],
  [2, { type: "multiple-choice", prompt: "How do some animals help spread seeds?", ...choices("Seeds stick to their fur or they eat fruit and drop the seeds", ["They plant seeds with shovels", "They water the seeds every day", "They keep seeds in nests forever"]), explanation: "Burrs stick to fur, and animals that eat fruit drop the seeds in new places.", hint: "Have you ever found sticky seeds on your socks?" }],
  [3, { type: "multiple-choice", style: "scenario", prompt: "Ava wants to test if plants need water. Which is a fair test?", ...choices("Two same plants, same light; water only one", ["Water both plants, put one in the dark", "Use a big plant and a tiny plant", "Change the light, water and soil all at once"]), explanation: "In a fair test you change only one thing (water) and keep everything else the same.", hint: "Change only the thing you're testing." }],
  [3, { type: "multiple-choice", prompt: "Why do many flowers have bright colors and sweet smells?", ...choices("To attract animals that move pollen", ["To scare animals away", "To keep the plant warm", "To soak up rain"]), explanation: "Bright petals and smells attract bees, butterflies and birds, which carry pollen so plants can make seeds.", hint: "Who visits flowers?" }],
];

const habitats: Entry[] = [
  [1, { type: "multiple-choice", style: "image", prompt: "Which animal lives in the ocean?", ...choices("a whale 🐋", ["a camel 🐫", "a squirrel 🐿️", "a horse 🐴"]), explanation: "Whales live in the ocean. Camels live in deserts, squirrels in forests and parks.", hint: "Which one swims in salt water?" }],
  [1, { type: "multiple-choice", style: "image", prompt: "Which plant grows well in a dry desert?", media: { kind: "scene", scene: "desert", alt: "A desert with sand and a cactus" }, ...choices("a cactus", ["a water lily", "seaweed", "moss"]), explanation: "A cactus stores water in its thick stem, so it can live where it rarely rains.", hint: "Look at the picture." }],
  [1, { type: "multiple-choice", prompt: "What is a habitat?", ...choices("The place where a plant or animal lives", ["A kind of food", "A type of weather", "An animal's baby"]), explanation: "A habitat gives living things what they need: food, water, shelter and space.", hint: "Think of it as a home." }],
  [2, { type: "multiple-choice", style: "image", prompt: "Which animal is best suited to the snowy Arctic?", media: { kind: "scene", scene: "arctic", alt: "A snowy arctic landscape" }, ...choices("a polar bear", ["a parrot", "a lizard", "a monkey"]), explanation: "Polar bears have thick fur and fat to stay warm in the freezing Arctic.", hint: "Which one has thick fur?" }],
  [2, { type: "multiple-choice", style: "image", prompt: "Which animals might you find living in a pond?", media: { kind: "scene", scene: "pond", alt: "A pond" }, ...choices("frogs and ducks", ["lions and zebras", "camels and scorpions", "penguins and seals"]), explanation: "Ponds are home to frogs, ducks, fish, insects and water plants.", hint: "Which animals like fresh water?" }],
  [2, { type: "true-false", prompt: "True or false: A rainforest has many more kinds of plants and animals than a sandy desert.", answer: { kind: "boolean", value: true }, explanation: "Rainforests are warm and wet, so they have a huge variety (diversity) of living things.", hint: "Which habitat has more water and plants?" }],
  [3, { type: "multiple-choice", style: "scenario", prompt: "A fish from a warm coral reef is moved into a cold mountain lake. What will most likely happen?", ...choices("It may not survive, because it is suited to warm water", ["It will grow fur", "It will be happier in cold water", "It will turn into a lake fish"]), explanation: "Living things are suited to their own habitats. A warm-water fish may not survive in cold water.", hint: "Is the fish suited to cold water?" }],
  [3, { type: "multiple-select", prompt: "Which things does a forest give a squirrel? Choose all that are correct.", options: [{ id: "a", text: "Nuts and seeds to eat" }, { id: "b", text: "Trees for shelter" }, { id: "c", text: "Ocean waves to swim in" }, { id: "d", text: "Water from streams and rain" }], answer: { kind: "options", optionIds: ["a", "b", "d"] }, explanation: "A forest gives a squirrel food (nuts), shelter (trees) and water. There are no ocean waves in a forest.", hint: "Think: food, water, shelter." }],
];

const earth: Entry[] = [
  [1, { type: "multiple-choice", prompt: "Where is most of Earth's water?", ...choices("in the oceans", ["in rivers", "in puddles", "in clouds"]), explanation: "Most of Earth's water is salty ocean water. Rivers, lakes and ice hold much less.", hint: "Look at a globe: what color covers most of it?" }],
  [1, { type: "multiple-choice", prompt: "What is a very tall landform with a peak at the top?", ...choices("a mountain", ["a valley", "a plain", "a lake"]), explanation: "A mountain is very high land with a peak. A valley is low land between hills.", hint: "People climb it to reach the top." }],
  [1, { type: "multiple-choice", prompt: "Which water is frozen solid?", ...choices("a glacier", ["a river", "a waterfall", "the sea"]), explanation: "A glacier is a huge, slow-moving body of ice.", hint: "It's ice!" }],
  [2, { type: "multiple-choice", prompt: "Wind and water slowly wear away rock and carry soil away. What is this called?", ...choices("erosion", ["melting", "growing", "freezing"]), explanation: "Erosion is when wind, water or ice move bits of rock and soil from one place to another.", hint: "It starts with \"e\"." }],
  [2, { type: "multiple-choice", prompt: "Which change to land happens FAST?", ...choices("a landslide", ["a canyon being carved by a river", "a mountain wearing down", "a beach slowly shrinking"]), explanation: "A landslide happens in minutes. Carving canyons and wearing down mountains take thousands of years.", hint: "Which one could happen in one day?" }],
  [2, { type: "true-false", prompt: "True or false: Plant roots can help stop soil from washing away.", answer: { kind: "boolean", value: true }, explanation: "Roots hold soil together, so planting grass and trees helps prevent erosion.", hint: "Roots grip the soil." }],
  [3, { type: "multiple-choice", style: "scenario", prompt: "A town's riverbank keeps washing away in storms. Which idea would help most?", ...choices("Plant bushes and put rocks along the bank", ["Remove all plants near the river", "Paint the riverbank", "Build a slide into the river"]), explanation: "Plants and rocks protect the bank from fast water, slowing erosion.", hint: "What holds soil in place and blocks water?" }],
  [3, { type: "multiple-choice", prompt: "A map uses blue for water and green for land. What is a map useful for?", ...choices("Showing where land and water are", ["Telling the time", "Measuring temperature", "Weighing rocks"]), explanation: "Maps show the shapes and places of land and water so we can find our way.", hint: "What do you use a map for on a trip?" }],
];

const engineering: Entry[] = [
  [1, { type: "multiple-choice", prompt: "What is the FIRST step when solving a problem like an engineer?", ...choices("Ask: what is the problem?", ["Build the first idea", "Give up", "Pick your favourite color"]), explanation: "Engineers start by understanding the problem. Then they imagine, plan, build and test.", hint: "You need to know what to solve before you solve it." }],
  [1, { type: "multiple-choice", prompt: "What do engineers do?", ...choices("Design things that solve problems", ["Only paint pictures", "Only grow food", "Only teach music"]), explanation: "Engineers design and build things that solve problems, like bridges, phones and wheelchairs.", hint: "They solve problems by building things." }],
  [1, { type: "true-false", prompt: "True or false: If your first design doesn't work, you can change it and try again.", answer: { kind: "boolean", value: true }, explanation: "Engineers test, learn from what went wrong, and improve their designs.", hint: "Do mistakes help us learn?" }],
  [2, { type: "multiple-choice", style: "scenario", prompt: "Noah's paper boat sinks. What should he do next?", ...choices("Find out why it sank and improve the design", ["Never build a boat again", "Use the exact same design", "Blame the water"]), explanation: "Testing shows what to fix. Maybe the boat needs to be waterproof or a better shape.", hint: "What would an engineer do after a test?" }],
  [2, { type: "multiple-choice", prompt: "Why do engineers draw a plan before building?", ...choices("To think through the idea and share it with others", ["Because drawing is faster than building", "So they never have to test", "To make the build heavier"]), explanation: "A sketch helps you plan and explain your idea so others can help.", hint: "How does a drawing help a team?" }],
  [2, { type: "multiple-choice", style: "scenario", prompt: "Two bridges made of straws both hold up a toy car. Bridge A holds 10 coins; Bridge B holds 4 coins. Which design is stronger?", ...choices("Bridge A", ["Bridge B", "They are the same", "Neither"]), explanation: "Comparing test results helps us choose the better design. Bridge A held more weight.", hint: "Which one held more coins?" }],
  [3, { type: "multiple-choice", style: "scenario", prompt: "The class wants to keep an ice pop frozen for longer at lunch. Which plan is best to test?", ...choices("Wrap it in different materials and time how long each takes to melt", ["Leave it in the sun and watch", "Eat it fast", "Paint the ice pop"]), explanation: "Testing several materials in the same way shows which one keeps the ice pop cold the longest.", hint: "Test different ideas and measure." }],
  [3, { type: "multiple-choice", prompt: "A tool for picking up litter must be light and reach the ground. Which design fits best?", ...choices("A long, light pole with a grabber", ["A short, heavy metal box", "A tiny spoon", "A big wooden chair"]), explanation: "A good design matches what it must do: long to reach, light to carry, a grabber to pick up.", hint: "Check each design against what the tool needs." }],
];

export function authoredScienceGrade2(): Question[] {
  const out: Question[] = [];
  const add = (skill: string, entries: Entry[]) => {
    const counters: Record<number, number> = { 1: 0, 2: 0, 3: 0 };
    for (const [d, draft] of entries) out.push(build(skill, d, ++counters[d], { seconds: 50 + d * 15, ...draft }));
  };
  add("g2s.matter", matter);
  add("g2s.plants", plants);
  add("g2s.habitats", habitats);
  add("g2s.earth", earth);
  add("g2s.engineering", engineering);
  return out;
}
