/**
 * Clue Club levels: one illustrated scene, one question, numbered suspects and a giveaway hidden in the picture.
 * The answer is never trusted on its own: `solve()` works it out from what each suspect visibly shows.
 */
import { features, petFeatures, HAIR, SKIN, type Look, type Pet } from "./people";
import type { Prop, Room } from "./rooms";

export type Tier = "rookie" | "detective" | "master" | "mastermind";

/** What a statement says, for logic levels: who did it, who didn't, or whether another suspect is lying. */
export type Stmt = { did: string } | { not: string } | { lying: string } | { truthful: string };

export interface Suspect {
  id: string;
  name: string;
  x: number;
  look?: Look;
  pet?: Pet;
  /** What they say (for "who is lying?" levels). */
  says?: string;
  /** Tags for what their story claims, used by the rule (shown as "says:<tag>"). */
  claims?: string[];
  /** The meaning of `says` on logic levels (checked by the solver). */
  stmt?: Stmt;
}

export interface Level {
  id: string;
  n: number;
  tier: Tier;
  /** Short name for the level map. */
  title: string;
  /** The banner question; `keyword` is highlighted inside it. */
  question: string;
  keyword: string;
  /** An extra rule shown under the question (logic levels): "Only ONE of them is telling the truth." */
  note?: string;
  room: Room;
  props: Prop[];
  suspects: Suspect[];
  /** The giveaway: the guilty one shows every `all` feature and none of the `none` features. */
  rule: {
    all: string[];
    none?: string[];
    /** Logic levels: exactly this many statements are true when the culprit is right. */
    truths?: number;
    /** "Who is telling the truth?" levels: the answer is the only one whose story fits what they look like. */
    truthful?: boolean;
  };
  answer: string;
  /** Spotlights for the reveal: "<suspectId>.<anchor>" or "prop.<anchor>". */
  reveal: { at: string; label: string }[];
  /** Why each innocent suspect is not the one (shown after a wrong guess). */
  wrong: Record<string, string>;
  hint: string;
  explain: string;
  /** One sentence describing the room for screen readers. */
  scene: string;
}

export const TIERS: { id: Tier; name: string; blurb: string }[] = [
  { id: "rookie", name: "Rookie", blurb: "One big clue in the picture." },
  { id: "detective", name: "Detective", blurb: "Small, sneaky details." },
  { id: "master", name: "Master", blurb: "Liars, and clues that must all match." },
  { id: "mastermind", name: "Mastermind", blurb: "Logic puzzles: who is lying, who is telling the truth?" },
];

const S = SKIN, H = HAIR;

export const LEVELS: Level[] = [
  {
    id: "cookies", n: 1, tier: "rookie", title: "The Cookie Jar",
    question: "Who ate the cookies?", keyword: "cookies",
    room: "kitchen", scene: "A sunny kitchen. An empty cookie jar stands open on the counter and a trail of crumbs runs across the floor.",
    props: [{ kind: "cookieJar", x: 150, y: 292 }, { kind: "crumbTrail", x1: 160, x2: 600, y: 488 }],
    suspects: [
      { id: "ava", name: "Ava", x: 240, look: { age: "adult", skin: S.fair, hair: "bob", hairColor: H.brown, top: "sweater", topColor: "#3f6fc4", bottom: "#4a6fa5", shoes: "#5d4037", pose: "hold", hold: "mug", eyes: 1 } },
      { id: "leo", name: "Leo", x: 370, look: { age: "teen", skin: S.light, hair: "short", hairColor: H.black, top: "hoodie", topColor: "#9e9e9e", bottom: "#37474f", shoes: "#212121", pose: "hold", hold: "tablet", marks: ["headphones"], face: "neutral" } },
      { id: "mia", name: "Mia", x: 495, look: { age: "kid", skin: S.tan, hair: "long", hairColor: H.auburn, top: "tee", topColor: "#2e7d32", bottom: "#4a6fa5", shoes: "#fff", pose: "hold", hold: "milkGlass", eyes: -1 } },
      { id: "sam", name: "Sam", x: 615, look: { age: "kid", skin: S.brown, hair: "curly", hairColor: H.black, top: "sweater", topColor: "#ffffff", stripe: "#e53935", bottom: "#1e3a5f", shoes: "#e53935", pose: "behind", marks: ["crumbs", "chocolate"], face: "grin", eyes: -1 } },
    ],
    rule: { all: ["crumbs", "chocolate"] }, answer: "sam",
    reveal: [{ at: "sam.torso", label: "Crumbs" }, { at: "sam.mouth", label: "Chocolate" }, { at: "prop.jar", label: "Empty jar" }],
    wrong: {
      ava: "Ava only has a cup of tea, and her sweater is spotless.",
      leo: "Leo's hands are busy with his tablet and there isn't a crumb on him.",
      mia: "A glass of milk goes well with cookies, but Mia's shirt and face are clean.",
    },
    hint: "Cookies are crumbly. Look at everyone's clothes and faces.",
    explain: "Sam has cookie crumbs all down his sweater and chocolate on his face. He's hiding his hands behind his back, too!",
  },
  {
    id: "rain", n: 2, tier: "rookie", title: "Rainy Doorway",
    question: "Who just came in from the rain?", keyword: "rain",
    room: "hallway", scene: "A hallway with coats on hooks. Rain is pouring outside the window in the front door.",
    props: [],
    suspects: [
      { id: "omar", name: "Omar", x: 130, look: { age: "adult", skin: S.tan, hair: "short", hairColor: H.black, top: "jacket", topColor: "#455a64", bottom: "#263238", shoes: "#3e2723", pose: "carry", hold: "umbrellaDry", beard: true } },
      { id: "lily", name: "Lily", x: 260, look: { age: "kid", skin: S.light, hair: "ponytail", hairColor: H.blond, top: "coat", topColor: "#fdd835", bottom: "#1565c0", shoes: "#c62828", pose: "hips" } },
      { id: "zoe", name: "Zoe", x: 395, look: { age: "teen", skin: S.deep, hair: "bun", hairColor: H.black, top: "tee", topColor: "#ec407a", bottom: "#455a64", shoes: "#fff", marks: ["wetHair", "puddle"], face: "o" } },
      { id: "grandpa", name: "Grandpa Joe", x: 510, look: { age: "elder", skin: S.fair, hair: "grey", hairColor: H.white, top: "vest", topColor: "#8d6e63", bottom: "#5d4037", shoes: "#3e2723", glasses: true, pose: "hold", hold: "newspaper" } },
    ],
    rule: { all: ["wetHair", "puddle"] }, answer: "zoe",
    reveal: [{ at: "zoe.hair", label: "Dripping hair" }, { at: "zoe.ground", label: "Puddle" }],
    wrong: {
      omar: "Omar has an umbrella, but it's closed and dry. It hasn't been out in the rain.",
      lily: "A raincoat is a good guess, but Lily's coat, hair and shoes are all dry.",
      grandpa: "Grandpa Joe is dry and comfy with his newspaper.",
    },
    hint: "Rain leaves things wet. Look at hair, and at the floor under everyone's feet.",
    explain: "Zoe's hair is dripping and she's standing in a fresh puddle. She just ran in without an umbrella.",
  },
  {
    id: "handprint", n: 3, tier: "rookie", title: "The Blue Handprint",
    question: "Who left the blue handprint?", keyword: "handprint",
    room: "artroom", scene: "An art room with paintings on the walls, pots of paint on a shelf and an easel. A blue handprint is on the wall.",
    props: [{ kind: "paintPots", x: 60, y: 300 }, { kind: "handprint", x: 600, y: 228, color: "#1e88e5" }],
    suspects: [
      { id: "noah", name: "Noah", x: 150, look: { age: "kid", skin: S.fair, hair: "spiky", hairColor: H.red, top: "tee", topColor: "#ffffff", bottom: "#455a64", shoes: "#1e88e5", marks: ["paintRed"], face: "grin" } },
      { id: "isla", name: "Isla", x: 275, look: { age: "kid", skin: S.brown, hair: "bun", hairColor: H.black, top: "sweater", topColor: "#1e88e5", bottom: "#263238", shoes: "#fff", pose: "behind", face: "smile" } },
      { id: "kai", name: "Kai", x: 400, look: { age: "kid", skin: S.light, hair: "short", hairColor: H.brown, top: "apron", topColor: "#ffb74d", bottom: "#5d4037", shoes: "#43a047", marks: ["paintBlue"], eyes: 1, face: "smirk" } },
      { id: "ms-rose", name: "Ms. Rose", x: 525, look: { age: "adult", skin: S.tan, hair: "long", hairColor: H.black, top: "dress", topColor: "#7e57c2", bottom: "#7e57c2", shoes: "#4a148c", pose: "hold", hold: "clipboard", glasses: true } },
    ],
    rule: { all: ["paintBlue"] }, answer: "kai",
    reveal: [{ at: "kai.handR", label: "Blue paint" }, { at: "prop.handprint", label: "Handprint" }],
    wrong: {
      noah: "Noah has paint on his hand, but it's red, not blue.",
      isla: "Isla is wearing blue, but her sweater isn't paint. Check her hands... none.",
      "ms-rose": "Ms. Rose's hands are holding a clipboard and they're clean.",
    },
    hint: "Paint sticks to whoever touches it. Compare everyone's hands.",
    explain: "Kai's hand is covered in blue paint, the same blue as the handprint on the wall.",
  },
  {
    id: "puppies", n: 4, tier: "rookie", title: "Puppy Trouble",
    question: "Which puppy dug up the plant?", keyword: "plant",
    room: "living", scene: "A living room with a bookshelf and a lamp. A flower pot has been knocked over and soil is spilled on the floor. Four dogs sit in a row.",
    props: [{ kind: "tippedPlant", x: 720, y: 450 }],
    suspects: [
      { id: "biscuit", name: "Biscuit", x: 140, pet: { kind: "dog", color: "#8d6e63", collar: "#1e88e5" } },
      { id: "snowy", name: "Snowy", x: 285, pet: { kind: "dog", color: "#f5f5f5", collar: "#e53935", marks: ["soilPaws", "leafHead"] } },
      { id: "shadow", name: "Shadow", x: 430, pet: { kind: "dog", color: "#5d5d66", collar: "#43a047", ears: "up", marks: ["bowRed"] } },
      { id: "goldie", name: "Goldie", x: 575, pet: { kind: "dog", color: "#ffca6a", spot: "#e0a040", collar: "#8e24aa" } },
    ],
    rule: { all: ["soilPaws", "leafHead"] }, answer: "snowy",
    reveal: [{ at: "snowy.feet", label: "Muddy paws" }, { at: "snowy.hair", label: "A leaf" }],
    wrong: {
      biscuit: "Biscuit is brown like soil, but his paws are clean.",
      shadow: "Shadow is wearing a bow, not a leaf, and his paws are clean.",
      goldie: "Goldie's paws are perfectly clean.",
    },
    hint: "Digging is messy. Look at the paws, and at the top of each head.",
    explain: "Snowy has soil on her paws and a leaf from the plant on her head. On a white dog, dirt is easy to spot!",
  },
  {
    id: "window", n: 5, tier: "rookie", title: "The Broken Window",
    question: "Who kicked the ball through the window?", keyword: "kicked",
    room: "park", scene: "A park next to a house. A soccer ball is stuck in a broken window.",
    props: [{ kind: "brokenWindow", x: 60, y: 150 }, { kind: "ball", x: 92, y: 182 }],
    suspects: [
      { id: "ben", name: "Ben", x: 350, look: { age: "kid", skin: S.light, hair: "buzz", hairColor: H.blond, top: "tee", topColor: "#ff7043", bottom: "#37474f", shoes: "#fff", pose: "hold", hold: "basketball" } },
      { id: "priya", name: "Priya", x: 465, look: { age: "kid", skin: S.tan, hair: "ponytail", hairColor: H.black, top: "tee", topColor: "#ffffff", bottom: "#ec407a", bottomKind: "skirt", shoes: "#fff", pose: "carry", hold: "racket" } },
      { id: "theo", name: "Theo", x: 580, look: { age: "kid", skin: S.deep, hair: "short", hairColor: H.black, top: "tee", topColor: "#1e88e5", stripe: "#ffffff", bottom: "#1565c0", bottomKind: "shorts", shoes: "#212121", marks: ["shinGuards", "mudShoes"], pose: "hips", face: "worried" } },
      { id: "ella", name: "Ella", x: 700, look: { age: "kid", skin: S.fair, hair: "bob", hairColor: H.red, top: "tee", topColor: "#43a047", bottom: "#455a64", shoes: "#fdd835", pose: "carry", hold: "bat", hat: "cap", hatColor: "#e53935" } },
    ],
    rule: { all: ["shinGuards"] }, answer: "theo",
    reveal: [{ at: "theo.knee", label: "Soccer shin guards" }, { at: "prop.ball", label: "Soccer ball" }],
    wrong: {
      ben: "Basketballs are thrown, not kicked, and Ben is still holding his.",
      priya: "Priya plays tennis. Her racket and ball are right here.",
      ella: "A bat could break a window, but the ball in the window is a soccer ball, and soccer balls are kicked.",
    },
    hint: "What kind of ball is in the window? Who is dressed to play that game?",
    explain: "The ball is a soccer ball, and only Theo is dressed for soccer, with shin guards and muddy boots. He looks worried, too.",
  },
  {
    id: "hamster", n: 6, tier: "detective", title: "Where's Nibbles?",
    question: "Who let the class hamster out?", keyword: "hamster",
    room: "classroom", scene: "A classroom with a chalkboard. The hamster cage on the side table is open and empty.",
    props: [{ kind: "cage", x: 120, y: 300 }],
    suspects: [
      { id: "ruby", name: "Ruby", x: 290, look: { age: "kid", skin: S.fair, hair: "curly", hairColor: H.auburn, top: "sweater", topColor: "#ab47bc", bottom: "#37474f", shoes: "#fff", pose: "hold", hold: "toyMouse" } },
      { id: "jay", name: "Jay", x: 410, look: { age: "kid", skin: S.tan, hair: "spiky", hairColor: H.black, top: "tee", topColor: "#ffca28", bottom: "#1565c0", shoes: "#e53935", pose: "hold", hold: "lettuce", face: "grin" } },
      { id: "finn", name: "Finn", x: 530, look: { age: "kid", skin: S.light, hair: "short", hairColor: H.blond, top: "hoodie", topColor: "#4db6ac", bottom: "#455a64", shoes: "#5d4037", pose: "crossed", marks: ["hamsterHood"], face: "smirk", eyes: 1 } },
      { id: "nia", name: "Nia", x: 660, look: { age: "kid", skin: S.brown, hair: "long", hairColor: H.black, top: "jacket", topColor: "#8d6e63", bottom: "#263238", shoes: "#fff", pose: "hold", hold: "notebook", marks: ["scarfRed"] } },
    ],
    rule: { all: ["hamsterHood"] }, answer: "finn",
    reveal: [{ at: "finn.hood", label: "Nibbles!" }, { at: "prop.cage", label: "Open door" }],
    wrong: {
      ruby: "That's a toy mouse. Real hamsters don't have wheels on their feet!",
      jay: "Lettuce is hamster food, but Jay only brought a snack. Look more closely at everyone.",
      nia: "Nia's scarf is soft and fluffy, but it's just a scarf.",
    },
    hint: "Nibbles is small and orange and might be hiding somewhere warm. Check pockets and hoods.",
    explain: "Look over Finn's shoulder: Nibbles is peeking out of his hood! The cage door is open, too.",
  },
  {
    id: "cake", n: 7, tier: "detective", title: "The Birthday Bite",
    question: "Who took a bite of the birthday cake?", keyword: "bite",
    room: "bakery", scene: "A bakery with a big sign. On the counter is a birthday cake with a bite taken out of the top.",
    props: [{ kind: "cake", x: 110, y: 250 }],
    suspects: [
      { id: "max", name: "Max", x: 255, look: { age: "kid", skin: S.light, hair: "spiky", hairColor: H.brown, top: "tee", topColor: "#29b6f6", bottom: "#37474f", shoes: "#fff", face: "grin" } },
      { id: "luna", name: "Luna", x: 380, look: { age: "kid", skin: S.tan, hair: "bob", hairColor: H.black, top: "dress", topColor: "#f06292", bottom: "#f06292", shoes: "#880e4f", face: "gap", pose: "behind" } },
      { id: "chef", name: "Chef Ana", x: 510, look: { age: "adult", skin: S.brown, hair: "bun", hairColor: H.black, top: "apron", topColor: "#e57373", bottom: "#455a64", shoes: "#212121", hat: "chef", marks: ["flourApron"], pose: "hips" } },
      { id: "eli", name: "Eli", x: 650, look: { age: "kid", skin: S.fair, hair: "curly", hairColor: H.blond, top: "sweater", topColor: "#66bb6a", bottom: "#455a64", shoes: "#5d4037", pose: "carry", hold: "fork", face: "grin" } },
    ],
    rule: { all: ["gapTooth"] }, answer: "luna",
    reveal: [{ at: "prop.bite", label: "Bite with a gap" }, { at: "luna.mouth", label: "Missing tooth" }],
    wrong: {
      max: "Max is grinning, but he has all his front teeth. The bite has a gap in the middle.",
      chef: "Chef Ana's apron is floury from baking, and the bite is far too small for her.",
      eli: "Eli's fork is clean. Compare his teeth with the shape of the bite.",
    },
    hint: "Zoom in on the bite mark. Is there something odd in the middle? Then look at everyone's smile.",
    explain: "The bite mark has a little ridge in the middle where a tooth is missing. Luna is the only one with a gap in her smile.",
  },
  {
    id: "sunflower", n: 8, tier: "detective", title: "The Prize Sunflower",
    question: "Who picked the prize sunflower?", keyword: "sunflower",
    room: "garden", scene: "A garden with a fence and a shed. In a row of sunflowers, the one with a PRIZE label has been cut off.",
    props: [{ kind: "sunflowers", x: 60, y: 330, cut: 2 }],
    suspects: [
      { id: "ivy", name: "Ivy", x: 320, look: { age: "kid", skin: S.fair, hair: "ponytail", hairColor: H.brown, top: "tee", topColor: "#fdd835", bottom: "#1565c0", shoes: "#fff", pose: "hips" } },
      { id: "arlo", name: "Arlo", x: 440, look: { age: "kid", skin: S.brown, hair: "buzz", hairColor: H.black, top: "tee", topColor: "#4caf50", bottom: "#5d4037", bottomKind: "shorts", shoes: "#795548", pose: "carry", hold: "wateringCan" } },
      { id: "gran", name: "Granny Mae", x: 565, look: { age: "elder", skin: S.light, hair: "bun", hairColor: H.grey, top: "sweater", topColor: "#ba68c8", bottom: "#4a148c", shoes: "#3e2723", glasses: true, pose: "hold", hold: "apple", hat: "cap", hatColor: "#8bc34a" } },
      { id: "remi", name: "Remi", x: 690, look: { age: "kid", skin: S.tan, hair: "curly", hairColor: H.brown, top: "sweater", topColor: "#ef6c00", bottom: "#37474f", shoes: "#fff", marks: ["pollen"], pose: "down", face: "smile" } },
    ],
    rule: { all: ["pollen"] }, answer: "remi",
    reveal: [{ at: "remi.nose", label: "Yellow pollen" }, { at: "remi.handR", label: "Pollen" }, { at: "prop.stem", label: "Cut stem" }],
    wrong: {
      ivy: "Ivy's yellow shirt is a trick! There's no pollen on her nose or hands.",
      arlo: "Arlo was watering the garden. His hands are clean.",
      gran: "Granny Mae brought an apple from the tree. No yellow dust on her.",
    },
    hint: "Sunflowers are full of yellow pollen dust. Who has tiny yellow dots on them?",
    explain: "Sniffing a sunflower leaves pollen behind. Remi has yellow dust on his nose and his hand, and the pollen by the cut stem matches.",
  },
  {
    id: "mitten", n: 9, tier: "detective", title: "The Lost Mitten",
    question: "Who lost the green mitten?", keyword: "mitten",
    room: "snow", scene: "A snowy garden with a snowman and a pine tree. A green mitten lies in the snow.",
    props: [{ kind: "mitten", x: 100, y: 440 }, { kind: "snowman", x: 270, y: 420 }],
    suspects: [
      { id: "olly", name: "Olly", x: 400, look: { age: "kid", skin: S.light, hair: "short", hairColor: H.red, top: "coat", topColor: "#1565c0", bottom: "#263238", shoes: "#5d4037", hat: "beanie", hatColor: "#43a047", marks: ["mittensGreen"] } },
      { id: "maya", name: "Maya", x: 510, look: { age: "kid", skin: S.brown, hair: "long", hairColor: H.black, top: "coat", topColor: "#ec407a", bottom: "#37474f", shoes: "#fff", marks: ["scarfGreen", "mittensBlue"], hat: "beanie", hatColor: "#fff" } },
      { id: "hugo", name: "Hugo", x: 620, look: { age: "kid", skin: S.tan, hair: "curly", hairColor: H.black, top: "coat", topColor: "#ff7043", bottom: "#37474f", shoes: "#3e2723", marks: ["mittenGreenLeft"], hat: "beanie", hatColor: "#1e88e5", face: "worried" } },
      { id: "cleo", name: "Cleo", x: 730, look: { age: "kid", skin: S.fair, hair: "bob", hairColor: H.blond, top: "coat", topColor: "#7e57c2", bottom: "#263238", shoes: "#c62828", marks: ["glovesWhite"], pose: "hold", hold: "camera" } },
    ],
    rule: { all: ["mittenGreenLeft"] }, answer: "hugo",
    reveal: [{ at: "hugo.handL", label: "One green mitten" }, { at: "hugo.handR", label: "Bare hand" }, { at: "prop.mitten", label: "Lost mitten" }],
    wrong: {
      olly: "Olly's mittens are green, but he's wearing both of them.",
      maya: "Maya's scarf is green, but her mittens are blue, and she has both.",
      cleo: "Cleo is wearing both of her white gloves.",
    },
    hint: "Count the mittens on each person's hands.",
    explain: "Hugo is wearing one green mitten and his other hand is bare and cold. The mitten in the snow is its partner.",
  },
  {
    id: "truth", n: 10, tier: "detective", title: "Who's Fibbing?",
    question: "Who is not telling the truth?", keyword: "truth",
    room: "living", scene: "A living room. Four people each say what they were doing this afternoon.",
    props: [],
    suspects: [
      { id: "mum", name: "Mum", x: 230, says: "I was baking cookies.", claims: ["baking"], look: { age: "adult", skin: S.fair, hair: "ponytail", hairColor: H.brown, top: "apron", topColor: "#4db6ac", bottom: "#37474f", shoes: "#5d4037", marks: ["flourApron", "flourHands"], pose: "hips" } },
      { id: "tom", name: "Tom", x: 360, says: "I was reading my book the whole time.", claims: ["reading"], look: { age: "kid", skin: S.light, hair: "spiky", hairColor: H.blond, top: "sweater", topColor: "#5c6bc0", bottom: "#37474f", shoes: "#fff", pose: "hold", hold: "bookUpside", face: "smile" } },
      { id: "aisha", name: "Aisha", x: 490, says: "I was playing football in the garden.", claims: ["football"], look: { age: "kid", skin: S.brown, hair: "bun", hairColor: H.black, top: "tee", topColor: "#e53935", bottom: "#1565c0", bottomKind: "shorts", shoes: "#212121", marks: ["grassKnees", "mudShoes"], pose: "carry", hold: "soccerBall" } },
      { id: "pops", name: "Pops", x: 620, says: "I was napping on the sofa.", claims: ["napping"], look: { age: "elder", skin: S.tan, hair: "grey", hairColor: H.grey, top: "pajamas", topColor: "#64b5f6", bottom: "#64b5f6", shoes: "#8d6e63", face: "neutral", pose: "behind", beard: true } },
    ],
    rule: { all: ["says:reading", "hold:bookUpside"] }, answer: "tom",
    reveal: [{ at: "tom.item", label: "Upside-down book" }],
    wrong: {
      mum: "Mum's apron and hands are covered in flour. That fits baking.",
      aisha: "Grass on her knees, muddy shoes and a football: Aisha's story fits.",
      pops: "Pajamas and slippers fit a nap on the sofa.",
    },
    hint: "Check each person's story against what they look like. Does anything not quite fit?",
    explain: "Tom says he was reading the whole time, but his book is upside down! Nobody reads like that.",
  },
  {
    id: "footprints", n: 11, tier: "master", title: "Prints in the Sand",
    question: "Who left these footprints?", keyword: "footprints",
    room: "beach", scene: "A sunny beach with a red umbrella. A trail of prints crosses the sand in front: one shoe print with two round holes beside it, again and again.",
    props: [{ kind: "footprints", x1: 50, x2: 330, y: 440, style: "crutches" }],
    suspects: [
      { id: "jack", name: "Jack", x: 390, look: { age: "kid", skin: S.light, hair: "short", hairColor: H.blond, top: "tee", topColor: "#26c6da", bottom: "#ff7043", bottomKind: "shorts", shoes: "#00acc1", marks: ["flippers"], pose: "hips" } },
      { id: "nana", name: "Nana Rosa", x: 505, look: { age: "elder", skin: S.tan, hair: "bob", hairColor: H.white, top: "dress", topColor: "#ffb74d", bottom: "#ffb74d", shoes: "#8d6e63", hold: "cane", glasses: true, hat: "cap", hatColor: "#fff" } },
      { id: "sol", name: "Sol", x: 620, look: { age: "kid", skin: S.brown, hair: "spiky", hairColor: H.black, top: "tee", topColor: "#ffca28", bottom: "#1565c0", bottomKind: "shorts", shoes: "#43a047", marks: ["cast", "sandFeet"], hat: "cap", hatColor: "#1e88e5" } },
      { id: "kira", name: "Kira", x: 730, look: { age: "teen", skin: S.fair, hair: "long", hairColor: H.blond, top: "tee", topColor: "#ec407a", bottom: "#ec407a", bottomKind: "shorts", shoes: "#a1887f", marks: ["sandals", "sunglasses"] } },
    ],
    rule: { all: ["cast"] }, answer: "sol",
    reveal: [{ at: "prop.prints", label: "1 shoe + 2 holes" }, { at: "sol.knee", label: "Cast and crutches" }],
    wrong: {
      jack: "Flippers would leave big flat fin shapes, not shoe prints and holes.",
      nana: "Close! A cane makes ONE hole next to TWO footprints. These prints are one shoe and two holes.",
      kira: "Kira walks on two feet in sandals, with no holes beside her steps.",
    },
    hint: "Count what touches the sand each step: one shoe and two round holes. What makes round holes?",
    explain: "Each step shows one shoe print and two round holes. That's someone walking on crutches with one foot in a cast, and that's Sol.",
  },
  {
    id: "library", n: 12, tier: "master", title: "The Rainy Library",
    question: "Who is lying about the rain?", keyword: "lying",
    room: "library", scene: "A library with tall bookshelves. Heavy rain is falling outside the window and the clock shows ten o'clock.",
    props: [],
    suspects: [
      { id: "dev", name: "Dev", x: 170, says: "I rode my bike here in the rain.", claims: ["rain"], look: { age: "teen", skin: S.tan, hair: "short", hairColor: H.black, top: "hoodie", topColor: "#26a69a", bottom: "#37474f", shoes: "#fff", pose: "carry", hold: "helmet", marks: ["wetHair"] } },
      { id: "rosa", name: "Rosa", x: 320, says: "I walked all the way here in the rain, with no umbrella!", claims: ["rain"], look: { age: "kid", skin: S.light, hair: "curly", hairColor: H.red, top: "sweater", topColor: "#ffca28", bottom: "#5d4037", shoes: "#e53935", pose: "hold", hold: "book", face: "smile" } },
      { id: "mr-lee", name: "Mr. Lee", x: 480, says: "My mum drove me right to the front door.", claims: ["car"], look: { age: "adult", skin: S.fair, hair: "buzz", hairColor: H.black, top: "jacket", topColor: "#5c6bc0", bottom: "#263238", shoes: "#212121", glasses: true, pose: "hold", hold: "book" } },
      { id: "pia", name: "Pia", x: 630, says: "I ran here from the bus stop.", claims: ["rain"], look: { age: "kid", skin: S.brown, hair: "ponytail", hairColor: H.black, top: "coat", topColor: "#ef5350", bottom: "#37474f", shoes: "#fff", marks: ["wetHair", "wetShoes"], face: "o" } },
    ],
    rule: { all: ["says:rain"], none: ["wetHair"] }, answer: "rosa",
    reveal: [{ at: "rosa.hair", label: "Bone dry" }, { at: "rosa.feet", label: "Dry shoes" }],
    wrong: {
      dev: "Dev's hair is soaked and he's carrying a bike helmet. His story fits.",
      "mr-lee": "Being driven to the door keeps you dry, so Mr. Lee being dry makes sense.",
      pia: "Pia's hair is dripping and her shoes are wet. That fits running from the bus.",
    },
    hint: "Everyone who was out in that rain should be wet. Does anyone's story not match how they look?",
    explain: "Rosa says she walked in the pouring rain without an umbrella, but her hair, sweater and shoes are completely dry.",
  },
  {
    id: "cupcakes", n: 13, tier: "master", title: "Midnight Cupcakes",
    question: "Who took the cupcakes from the top shelf?", keyword: "cupcakes",
    room: "kitchenNight", scene: "The kitchen at night. The cupcake tray on a high shelf is empty, and there is a floury handprint on the shelf edge. A flour bag has spilled.",
    props: [{ kind: "topShelf", x: 400, y: 226 }],
    suspects: [
      { id: "rory", name: "Rory", x: 130, look: { age: "kid", skin: S.fair, hair: "spiky", hairColor: H.auburn, top: "pajamas", topColor: "#81c784", bottom: "#81c784", shoes: "#8d6e63", marks: ["flourHands"], face: "grin" } },
      { id: "dad", name: "Dad", x: 255, look: { age: "adult", skin: S.tan, hair: "short", hairColor: H.brown, top: "pajamas", topColor: "#7986cb", bottom: "#7986cb", shoes: "#5d4037", marks: ["flourHands"], face: "smirk", eyes: -1 } },
      { id: "aunt", name: "Aunt Jo", x: 600, look: { age: "adult", skin: S.light, hair: "long", hairColor: H.blond, top: "pajamas", topColor: "#f48fb1", bottom: "#f48fb1", shoes: "#880e4f", pose: "hold", hold: "mug" } },
      { id: "bea", name: "Bea", x: 720, look: { age: "kid", skin: S.brown, hair: "bun", hairColor: H.black, top: "pajamas", topColor: "#ffd54f", bottom: "#ffd54f", shoes: "#8d6e63", pose: "hold", hold: "flashlight" } },
    ],
    rule: { all: ["flourHands", "tall"] }, answer: "dad",
    reveal: [{ at: "prop.print", label: "Floury handprint up high" }, { at: "dad.handL", label: "Flour" }, { at: "dad.top", label: "Tall enough" }],
    wrong: {
      rory: "Rory has flour on his hands, but he's far too short to reach that high shelf.",
      aunt: "Aunt Jo can reach the shelf, but her hands are clean, with no flour like the handprint.",
      bea: "Bea is too short to reach, and her hands are clean.",
    },
    hint: "Two clues: the handprint is floury AND it's very high up. Who has both?",
    explain: "The handprint is floury and way up high. Rory has flour but can't reach, and Aunt Jo can reach but has no flour. Only Dad is tall AND floury.",
  },
  {
    id: "present", n: 14, tier: "master", title: "The Peeked Present",
    question: "Who opened the present early?", keyword: "present",
    room: "party", scene: "A birthday party with balloons and bunting. A present on the table is torn open. A striped green ribbon lies beside it and pink glitter is spilled everywhere.",
    props: [{ kind: "table", x: 300, y: 330, w: 200 }, { kind: "present", x: 390, y: 330 }],
    suspects: [
      { id: "zara", name: "Zara", x: 130, look: { age: "kid", skin: S.tan, hair: "long", hairColor: H.black, top: "dress", topColor: "#ba68c8", bottom: "#ba68c8", shoes: "#4a148c", hat: "party", hatColor: "#42a5f5", marks: ["glitterPink"], face: "grin" } },
      { id: "milo", name: "Milo", x: 250, look: { age: "kid", skin: S.light, hair: "curly", hairColor: H.brown, top: "tee", topColor: "#ffca28", bottom: "#37474f", shoes: "#1e88e5", hat: "party", hatColor: "#ef5350", marks: ["glitterPink", "ribbonShoe"], face: "smile", eyes: 1 } },
      { id: "june", name: "June", x: 570, look: { age: "kid", skin: S.brown, hair: "bob", hairColor: H.black, top: "dress", topColor: "#4db6ac", bottom: "#4db6ac", shoes: "#fff", marks: ["bowGreen"], pose: "hold", hold: "giftBag" } },
      { id: "uncle", name: "Uncle Raj", x: 690, look: { age: "adult", skin: S.tan, hair: "short", hairColor: H.black, top: "sweater", topColor: "#ef6c00", bottom: "#37474f", shoes: "#3e2723", pose: "hold", hold: "camera", beard: true } },
    ],
    rule: { all: ["glitterPink", "ribbonShoe"] }, answer: "milo",
    reveal: [{ at: "milo.hands", label: "Pink glitter" }, { at: "milo.feet", label: "Striped ribbon" }, { at: "prop.ribbon", label: "Matching ribbon" }],
    wrong: {
      zara: "Zara has pink glitter, but she was making cards. Is there any ribbon on her?",
      june: "June's bow is green, but it's plain, not striped like the present's ribbon. And there's no glitter on her.",
      uncle: "Uncle Raj is taking photos. No glitter and no ribbon.",
    },
    hint: "The present left two clues behind: pink glitter and a piece of striped green ribbon. Who has both?",
    explain: "Milo has pink glitter on his hands AND a bit of striped green ribbon stuck to his shoe, matching the torn present.",
  },
  {
    id: "crown", n: 15, tier: "master", title: "The Golden Crown",
    question: "Who took the golden crown?", keyword: "crown",
    room: "museum", scene: "A museum hall. The tall glass case for the golden crown is empty and gold dust is left inside. A wet-floor sign stands by the door, and wet footprints cross the floor.",
    props: [{ kind: "crownCase", x: 90, y: 200 }, { kind: "wetSign", x: 740, y: 470 }, { kind: "wetPrints", x1: 170, x2: 700, y: 490 }],
    suspects: [
      { id: "guard", name: "Guard Bo", x: 210, look: { age: "adult", skin: S.brown, hair: "buzz", hairColor: H.black, top: "jacket", topColor: "#283593", bottom: "#1a237e", shoes: "#212121", hat: "cap", hatColor: "#283593", pose: "carry", hold: "flashlight", marks: ["goldDust", "glovesWhite"] } },
      { id: "lucy", name: "Lucy", x: 330, look: { age: "kid", skin: S.fair, hair: "ponytail", hairColor: H.auburn, top: "coat", topColor: "#26a69a", bottom: "#37474f", shoes: "#fff", marks: ["goldDust", "wetShoes"], face: "o" } },
      { id: "fred", name: "Fred", x: 450, look: { age: "adult", skin: S.light, hair: "curly", hairColor: H.grey, top: "coat", topColor: "#6d4c41", bottom: "#3e2723", shoes: "#212121", glasses: true, marks: ["wetShoes"], pose: "hold", hold: "map" } },
      { id: "vera", name: "Vera", x: 570, look: { age: "adult", skin: S.tan, hair: "bob", hairColor: H.black, top: "coat", topColor: "#c62828", bottom: "#263238", shoes: "#4e342e", marks: ["goldDust", "wetShoes"], pose: "behind", face: "smirk", eyes: -1 } },
      { id: "kit", name: "Kit", x: 680, look: { age: "kid", skin: S.deep, hair: "short", hairColor: H.black, top: "hoodie", topColor: "#fdd835", bottom: "#1565c0", shoes: "#e53935", pose: "hold", hold: "camera" } },
    ],
    rule: { all: ["goldDust", "wetShoes", "tall"] }, answer: "vera",
    reveal: [{ at: "prop.dust", label: "Gold dust, up high" }, { at: "prop.prints", label: "Wet prints" }, { at: "vera.hands", label: "Gold dust" }, { at: "vera.feet", label: "Wet shoes" }],
    wrong: {
      guard: "Guard Bo has gold dust from checking the case, but his shoes are dry. He didn't walk through the wet floor.",
      lucy: "Lucy has gold dust and wet shoes, but she is far too short to reach into that tall case.",
      fred: "Fred walked across the wet floor, but there's no gold dust on him.",
      kit: "Kit's shoes are dry and there's no gold dust. Kit is too short to reach, too.",
    },
    hint: "Three clues: the crown left gold dust, the thief walked across the wet floor, and the case is very high. Who matches all three?",
    explain: "The thief needed gold dust on their hands, wet shoes from the wet floor, and enough height to reach the tall case. Only Vera has all three. And she's hiding her hands!",
  },
  {
    id: "lastcookie", n: 16, tier: "mastermind", title: "The Last Cookie",
    question: "Who ate the last cookie?", keyword: "last cookie",
    note: "Only ONE of them is telling the truth.",
    room: "kitchen", scene: "The kitchen again. The cookie jar is empty. Two children have cookie crumbs on their clothes.",
    props: [{ kind: "cookieJar", x: 150, y: 292 }],
    suspects: [
      { id: "nova", name: "Nova", x: 250, says: "Rex ate it.", stmt: { did: "rex" }, look: { age: "kid", skin: S.brown, hair: "ponytail", hairColor: H.black, top: "tee", topColor: "#ab47bc", bottom: "#37474f", shoes: "#fff", marks: ["crumbs"], face: "smile" } },
      { id: "rex", name: "Rex", x: 375, says: "Nova is lying.", stmt: { lying: "nova" }, look: { age: "kid", skin: S.fair, hair: "spiky", hairColor: H.brown, top: "sweater", topColor: "#ffb300", bottom: "#1e3a5f", shoes: "#e53935", marks: ["crumbs"], pose: "crossed", face: "smirk" } },
      { id: "tia", name: "Tia", x: 505, says: "Nova ate it.", stmt: { did: "nova" }, look: { age: "teen", skin: S.tan, hair: "long", hairColor: H.auburn, top: "hoodie", topColor: "#26a69a", bottom: "#455a64", shoes: "#fff", pose: "hold", hold: "book" } },
      { id: "gus", name: "Uncle Gus", x: 635, says: "Rex is telling the truth.", stmt: { truthful: "rex" }, look: { age: "adult", skin: S.light, hair: "short", hairColor: H.black, top: "sweater", topColor: "#5c6bc0", bottom: "#263238", shoes: "#3e2723", pose: "hold", hold: "mug", beard: true } },
    ],
    rule: { all: ["crumbs"], truths: 1 }, answer: "rex",
    reveal: [{ at: "rex.torso", label: "Crumbs" }, { at: "prop.jar", label: "Empty jar" }],
    wrong: {
      nova: "If Nova ate it, Rex, Tia and Uncle Gus would ALL be telling the truth. That's three true statements, not one.",
      tia: "Tia has no crumbs on her. And if she ate it, two statements would be true, not one.",
      gus: "Uncle Gus has no crumbs on him. And if he ate it, two statements would be true, not one.",
    },
    hint: "Crumbs point to Nova or Rex. Try each one as the cookie eater, and count how many statements would be true. Only one way gives exactly ONE true statement.",
    explain: "If Rex ate it, only Nova is telling the truth: one true statement, just like the rule says. Rex lied when he said Nova was lying, and Uncle Gus believed him.",
  },
  {
    id: "stories", n: 17, tier: "mastermind", title: "Mixed-up Stories",
    question: "Who is telling the truth?", keyword: "truth",
    note: "Three of them are fibbing. Their clothes give them away.",
    room: "park", scene: "A park on a sunny afternoon. Four children each say what they were doing.",
    props: [],
    suspects: [
      { id: "wren", name: "Wren", x: 300, says: "I was swimming at the pool.", claims: ["swimming"], look: { age: "kid", skin: S.light, hair: "long", hairColor: H.blond, top: "tee", topColor: "#29b6f6", bottom: "#1565c0", bottomKind: "shorts", shoes: "#fff", marks: ["sandFeet"], face: "smile" } },
      { id: "otto", name: "Otto", x: 420, says: "I was building castles in the sandpit.", claims: ["sandpit"], look: { age: "kid", skin: S.tan, hair: "curly", hairColor: H.black, top: "tee", topColor: "#ff7043", bottom: "#455a64", bottomKind: "shorts", shoes: "#43a047", marks: ["grassKnees"], pose: "hips" } },
      { id: "lola", name: "Lola", x: 540, says: "I was playing soccer.", claims: ["soccer"], look: { age: "kid", skin: S.brown, hair: "bun", hairColor: H.black, top: "tee", topColor: "#fdd835", bottom: "#37474f", shoes: "#fff", marks: ["paintBlue"], face: "grin" } },
      { id: "ravi", name: "Ravi", x: 660, says: "I was painting the fence.", claims: ["painting"], look: { age: "kid", skin: S.fair, hair: "short", hairColor: H.red, top: "apron", topColor: "#8d6e63", bottom: "#37474f", shoes: "#5d4037", marks: ["paintGreen"], face: "smile" } },
    ],
    rule: { all: [], truthful: true }, answer: "ravi",
    reveal: [{ at: "ravi.handR", label: "Green paint" }, { at: "wren.hair", label: "Dry hair" }, { at: "lola.knee", label: "No shin guards" }],
    wrong: {
      wren: "Wren says she was swimming, but her hair is bone dry. Those sandy feet say beach, not pool.",
      otto: "Otto says sandpit, but there's no sand on him at all, only grass stains on his knees.",
      lola: "Lola says soccer, but she has no shin guards, and there's blue paint on her hand!",
    },
    hint: "Check each story against the picture. Swimming makes wet hair. A sandpit makes sandy feet. Soccer players wear shin guards. Painting leaves paint.",
    explain: "Only Ravi's story fits: he's wearing an apron and his hand is covered in green paint. Wren is dry, Otto has no sand, and Lola has no shin guards.",
  },
  {
    id: "vase", n: 18, tier: "mastermind", title: "The Broken Vase",
    question: "Who broke the vase?", keyword: "vase",
    note: "Only ONE of them is telling the truth.",
    room: "living", scene: "A living room. A blue vase has fallen off a little side table and smashed on the floor, with its flowers.",
    props: [{ kind: "brokenVase", x: 110, y: 470 }],
    suspects: [
      { id: "hana", name: "Hana", x: 320, says: "Felix broke it.", stmt: { did: "felix" }, look: { age: "kid", skin: S.tan, hair: "bob", hairColor: H.black, top: "sweater", topColor: "#ec407a", bottom: "#37474f", shoes: "#fff", pose: "hips" } },
      { id: "felix", name: "Felix", x: 440, says: "Cara broke it.", stmt: { did: "cara" }, look: { age: "kid", skin: S.light, hair: "curly", hairColor: H.blond, top: "tee", topColor: "#43a047", bottom: "#1565c0", shoes: "#212121", face: "o" } },
      { id: "cara", name: "Cara", x: 560, says: "Felix is lying.", stmt: { lying: "felix" }, look: { age: "kid", skin: S.deep, hair: "long", hairColor: H.black, top: "dress", topColor: "#7e57c2", bottom: "#7e57c2", shoes: "#4a148c", pose: "crossed" } },
      { id: "dion", name: "Dion", x: 680, says: "I didn't break it.", stmt: { not: "dion" }, look: { age: "kid", skin: S.brown, hair: "buzz", hairColor: H.black, top: "hoodie", topColor: "#ffa726", bottom: "#455a64", shoes: "#1e88e5", pose: "behind", face: "smile" } },
    ],
    rule: { all: [], truths: 1 }, answer: "dion",
    reveal: [{ at: "cara.mouth", label: "The only truth" }, { at: "dion.mouth", label: "Not true!" }, { at: "prop.vase", label: "Broken vase" }],
    wrong: {
      hana: "If Hana broke it, Cara and Dion would both be telling the truth. That's two true statements, not one.",
      felix: "If Felix broke it, Hana, Cara and Dion would all be telling the truth. That's three, not one.",
      cara: "If Cara broke it, Felix and Dion would both be telling the truth. That's two, not one.",
    },
    hint: "Try each child as the vase breaker. For each one, count how many of the four statements would be true. You need exactly ONE.",
    explain: "If Dion broke it, Hana is wrong, Felix is wrong, and Dion is fibbing. Only Cara is telling the truth when she says Felix is lying. Exactly one true statement!",
  },
  {
    id: "wetprints", n: 19, tier: "mastermind", title: "Wet Footprints",
    question: "Who left the wet footprints?", keyword: "wet footprints",
    note: "Only ONE of them is telling the truth. The picture helps too!",
    room: "hallway", scene: "The hallway on a rainy day. Water drips by the front door, and a trail of wet footprints crosses the clean floor.",
    props: [{ kind: "doorDrips", x: 580, y: 395 }, { kind: "wetPrints", x1: 120, x2: 560, y: 490 }],
    suspects: [
      { id: "pablo", name: "Pablo", x: 140, says: "Gemma did it.", stmt: { did: "gemma" }, look: { age: "kid", skin: S.tan, hair: "short", hairColor: H.black, top: "coat", topColor: "#1e88e5", bottom: "#263238", shoes: "#5d4037", marks: ["wetShoes"], face: "neutral" } },
      { id: "gemma", name: "Gemma", x: 265, says: "I didn't do it.", stmt: { not: "gemma" }, look: { age: "kid", skin: S.fair, hair: "ponytail", hairColor: H.red, top: "coat", topColor: "#fdd835", bottom: "#1565c0", shoes: "#c62828", marks: ["wetShoes"], pose: "behind", face: "smile" } },
      { id: "uma", name: "Uma", x: 390, says: "Pablo did it.", stmt: { did: "pablo" }, look: { age: "teen", skin: S.brown, hair: "bun", hairColor: H.black, top: "sweater", topColor: "#26a69a", bottom: "#455a64", shoes: "#fff", pose: "hold", hold: "book" } },
      { id: "hal", name: "Grandpa Hal", x: 505, says: "Uma is telling the truth.", stmt: { truthful: "uma" }, look: { age: "elder", skin: S.light, hair: "grey", hairColor: H.grey, top: "vest", topColor: "#8d6e63", bottom: "#5d4037", shoes: "#3e2723", glasses: true, pose: "hold", hold: "newspaper" } },
    ],
    rule: { all: ["wetShoes"], truths: 1 }, answer: "gemma",
    reveal: [{ at: "gemma.feet", label: "Wet shoes" }, { at: "prop.prints", label: "Wet prints" }],
    wrong: {
      pablo: "Pablo's shoes are wet, but if he did it, Gemma, Uma and Grandpa Hal would all be telling the truth. That's three, not one.",
      uma: "The logic almost works for Uma, but look at her shoes: they're dry. She didn't walk in from the rain.",
      hal: "Grandpa Hal's slippers are dry. He hasn't been outside.",
    },
    hint: "Two steps. First, the picture: whose shoes are wet? Then try each of them, and count the true statements. You need exactly ONE.",
    explain: "Only Pablo and Gemma have wet shoes. If Pablo did it, three statements would be true. If Gemma did it, only Pablo is telling the truth. That's exactly one, so it's Gemma!",
  },
  {
    id: "cup", n: 20, tier: "mastermind", title: "The School Cup",
    question: "Who took the School Cup?", keyword: "School Cup",
    note: "Exactly TWO of them are telling the truth.",
    room: "classroom", scene: "A classroom. High on the wall, the green shelf for the School Cup is empty. A sign says WET PAINT.",
    props: [{ kind: "trophyStand", x: 84, y: 150 }],
    suspects: [
      { id: "grant", name: "Mr. Grant", x: 250, says: "Ms. Ivy took it.", stmt: { did: "ivy" }, look: { age: "adult", skin: S.brown, hair: "short", hairColor: H.black, top: "jacket", topColor: "#5d4037", bottom: "#263238", shoes: "#212121", marks: ["paintGreen"], glasses: true, face: "neutral" } },
      { id: "ivy", name: "Ms. Ivy", x: 370, says: "Mr. Grant is lying.", stmt: { lying: "grant" }, look: { age: "adult", skin: S.fair, hair: "bun", hairColor: H.auburn, top: "sweater", topColor: "#7e57c2", bottom: "#37474f", shoes: "#4a148c", marks: ["paintGreen"], pose: "hips" } },
      { id: "teddy", name: "Teddy", x: 485, says: "I didn't take it.", stmt: { not: "teddy" }, look: { age: "kid", skin: S.tan, hair: "spiky", hairColor: H.black, top: "tee", topColor: "#ef5350", bottom: "#1565c0", shoes: "#fff", marks: ["paintGreen"], face: "worried" } },
      { id: "kim", name: "Coach Kim", x: 600, says: "Teddy took it.", stmt: { did: "teddy" }, look: { age: "adult", skin: S.light, hair: "ponytail", hairColor: H.black, top: "hoodie", topColor: "#1e88e5", bottom: "#263238", shoes: "#fff", hat: "cap", hatColor: "#e53935", pose: "hold", hold: "clipboard" } },
      { id: "rosie", name: "Rosie", x: 715, says: "Mr. Grant is telling the truth.", stmt: { truthful: "grant" }, look: { age: "kid", skin: S.deep, hair: "curly", hairColor: H.black, top: "dress", topColor: "#ffca28", bottom: "#ffca28", shoes: "#880e4f", face: "smile" } },
    ],
    rule: { all: ["paintGreen", "tall"], truths: 2 }, answer: "grant",
    reveal: [{ at: "prop.stand", label: "High shelf" }, { at: "prop.paint", label: "Wet green paint" }, { at: "grant.handR", label: "Green paint" }, { at: "grant.top", label: "Tall enough" }],
    wrong: {
      ivy: "Ms. Ivy is tall and has green paint, but if she took it, Mr. Grant, Teddy and Rosie would all be telling the truth. That's three, not two.",
      teddy: "Teddy touched the wet paint, but he's far too short to reach that high shelf.",
      kim: "Coach Kim can reach, but her hands are clean. Whoever took the cup touched the wet green paint.",
      rosie: "Rosie is too short to reach the shelf, and there's no paint on her.",
    },
    hint: "Picture first: the thief is tall AND touched the wet green paint. That leaves two grown-ups. Try each one and count the true statements. You need exactly TWO.",
    explain: "Only Mr. Grant and Ms. Ivy are tall with green paint. If Ms. Ivy took it, three statements are true. If Mr. Grant took it, only Ms. Ivy and Teddy are telling the truth: exactly two. Case closed!",
  },
];
/** What a suspect visibly shows, plus what their story claims. */
export function suspectFeatures(s: Suspect): string[] {
  const f = s.look ? features(s.look) : s.pet ? petFeatures(s.pet) : [];
  for (const c of s.claims ?? []) f.push(`says:${c}`);
  return f;
}

/** What a story needs to be true: every group must have at least one of its features. */
export const CLAIM_NEEDS: Record<string, string[][]> = {
  swimming: [["wetHair"]],
  sandpit: [["sandFeet"]],
  soccer: [["shinGuards"]],
  painting: [["paintGreen", "paintBlue", "paintRed"]],
};

/** Whether a suspect's story fits what they look like (for "who is telling the truth?" levels). */
export function storyFits(s: Suspect): boolean {
  const f = suspectFeatures(s);
  return (s.claims ?? []).every((c) => (CLAIM_NEEDS[c] ?? [["never"]]).every((any) => any.some((k) => f.includes(k))));
}

/**
 * Which statements are true if `culprit` did it. Statements about other speakers ("X is lying") are solved by
 * trying every true/false pattern and keeping the ones that agree with themselves. Returns every consistent pattern.
 */
export function truthPatterns(level: Level, culprit: string): boolean[][] {
  const sp = level.suspects;
  const idx = (id: string) => sp.findIndex((s) => s.id === id);
  const out: boolean[][] = [];
  for (let m = 0; m < 1 << sp.length; m++) {
    const t = sp.map((_, i) => ((m >> i) & 1) === 1);
    const ok = sp.every((s, i) => {
      const st = s.stmt;
      if (!st) return !t[i];
      const v = "did" in st ? culprit === st.did : "not" in st ? culprit !== st.not : "lying" in st ? !t[idx(st.lying)] : t[idx(st.truthful)];
      return v === t[i];
    });
    if (ok) out.push(t);
  }
  return out;
}

/** Every suspect who fits the level's rule (exactly one in a fair riddle). */
export function solve(level: Level): string[] {
  const r = level.rule;
  return level.suspects
    .filter((s) => {
      const f = suspectFeatures(s);
      if (!r.all.every((k) => f.includes(k)) || (r.none ?? []).some((k) => f.includes(k))) return false;
      if (r.truthful && !storyFits(s)) return false;
      if (r.truths !== undefined && !truthPatterns(level, s.id).some((t) => t.filter(Boolean).length === r.truths)) return false;
      return true;
    })
    .map((s) => s.id);
}

/** Reads a Clue Club hash: the level number, or null for the level map. */
export function parseRoute(hash: string): number | null {
  const m = /^#clue-club\/level-(\d+)$/.exec(hash);
  if (!m) return null;
  const n = Number(m[1]);
  return n >= 1 && n <= LEVELS.length ? n : null;
}

export const levelById = (id: string) => LEVELS.find((l) => l.id === id);
export const isCorrect = (level: Level, id: string) => id === level.answer && solve(level).length === 1 && solve(level)[0] === id;

const MARK_WORDS: Record<string, string> = {
  crumbs: "crumbs on their clothes", chocolate: "a brown smudge by the mouth", milkMustache: "a milk moustache", wetHair: "dripping wet hair",
  puddle: "standing in a puddle", wetShoes: "wet, dripping shoes", mudShoes: "muddy shoes", paintBlue: "blue paint on one hand", paintRed: "red paint on one hand",
  paintGreen: "green paint on one hand", pollen: "yellow dust on the nose and hand", grassKnees: "grass stains on the knees", flourHands: "white flour on both hands",
  flourApron: "flour on the apron", glitterPink: "pink glitter on both hands", goldDust: "gold dust on both hands", mittenGreenLeft: "one green mitten and one bare hand",
  mittensGreen: "two green mittens", mittensBlue: "two blue mittens", scarfGreen: "a green scarf", scarfRed: "a red scarf", hamsterHood: "a little orange hamster peeking over one shoulder",
  cast: "a cast on one leg and crutches", ribbonShoe: "a bit of striped green ribbon stuck to one shoe", bowGreen: "a plain green hair bow", starTag: "a star keyring",
  shinGuards: "soccer shin guards", bandageKnee: "a plaster on the knee", greenInk: "green ink on the fingers", headphones: "headphones", glovesWhite: "white gloves",
  sunglasses: "sunglasses", leafHair: "a leaf in the hair", sandFeet: "sandy feet", flippers: "swimming flippers", sandals: "sandals",
  soilPaws: "soil on the paws", leafHead: "a leaf on the head", soilNose: "soil on the nose", bowRed: "a red bow", wet: "wet fur",
};
const ITEM_WORDS: Record<string, string> = {
  book: "a book", bookUpside: "a book, held upside down", mug: "a mug of tea", milkGlass: "a glass of milk", waterGlass: "a glass of water", soccerBall: "a soccer ball",
  basketball: "a basketball", racket: "a tennis racket", bat: "a baseball bat", lettuce: "a lettuce leaf", toyMouse: "a toy mouse on wheels", wateringCan: "a watering can",
  umbrellaDry: "a closed, dry umbrella", helmet: "a bike helmet", fork: "a clean fork", apple: "an apple", tablet: "a tablet", notebook: "a notebook", remote: "a remote",
  broom: "a broom", map: "a museum map", camera: "a camera", giftBag: "a gift bag", flashlight: "a torch", clipboard: "a clipboard", cane: "a walking cane", newspaper: "a newspaper",
};
const AGE_WORDS = { adult: "grown-up", teen: "teenager", kid: "child", elder: "grandparent" };

/** A plain description of what a suspect looks like, for screen readers. */
export function describe(s: Suspect): string {
  if (s.pet) {
    const m = (s.pet.marks ?? []).map((k) => MARK_WORDS[k]).filter(Boolean);
    return `a dog with a ${colourName(s.pet.collar)} collar${m.length ? `, with ${m.join(" and ")}` : ", clean all over"}`;
  }
  const l = s.look!;
  const bits = [`a ${l.age === "kid" ? "short " : "tall "}${AGE_WORDS[l.age]} in a ${colourName(l.topColor)} ${l.top === "pajamas" ? "pajama top" : l.top}`];
  if (l.hold) bits.push(`holding ${ITEM_WORDS[l.hold]}`);
  if (l.pose === "behind") bits.push("hands behind the back");
  if (l.pose === "crossed") bits.push("arms crossed");
  if (l.face === "gap") bits.push("smiling with a gap where a front tooth is missing");
  else if (l.face === "grin") bits.push("grinning with all front teeth");
  else if (l.face === "worried") bits.push("looking worried");
  if (l.hat === "party") bits.push("a party hat");
  if (l.glasses) bits.push("glasses");
  for (const m of l.marks ?? []) if (MARK_WORDS[m]) bits.push(MARK_WORDS[m]);
  return bits.join(", ");
}

function colourName(hex: string): string {
  const n = parseInt(hex.slice(1), 16), r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  if (max - min < 24) return max > 200 ? "white" : max > 120 ? "grey" : "dark grey";
  const h = max === r ? ((g - b) / (max - min) + 6) % 6 : max === g ? (b - r) / (max - min) + 2 : (r - g) / (max - min) + 4;
  const deg = h * 60;
  if (max < 110 && deg < 45) return "brown";
  if (deg < 15 || deg >= 340) return "red";
  if (deg < 40) return r > 200 && g > 140 ? "orange" : "brown";
  if (deg < 65) return "yellow";
  if (deg < 160) return "green";
  if (deg < 200) return "teal";
  if (deg < 250) return "blue";
  if (deg < 290) return "purple";
  return "pink";
}
