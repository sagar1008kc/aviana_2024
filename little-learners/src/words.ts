// Words with pictures, shared by Spell It and Memory Match.
// A picture is one of our own drawings when we have one, otherwise an emoji.

/** Our own drawings (texture keys from art.ts). */
export const ART_PICS: Record<string, string> = {
  cow: "cow", sun: "sun", goat: "goat", duck: "duck", frog: "frog", star: "star", moon: "moon", tree: "tree", sheep: "sheep",
  bunny: "bunny", apple: "apple", cloud: "cloud1", daisy: "daisy", chicken: "chicken", rainbow: "rainbow", basket: "basket",
  flower: "bloom_pink", butterfly: "bf_purple", mountain: "mountain", bubble: "bubble", sunflower: "sunflower",
};

export const EMOJI_PICS: Record<string, string> = {
  cat: "🐱", dog: "🐶", pig: "🐷", fox: "🦊", bee: "🐝", ant: "🐜", hen: "🐔", owl: "🦉", bat: "🦇", cup: "🥤", hat: "🎩", bus: "🚌",
  car: "🚗", bed: "🛏️", egg: "🥚", fish: "🐟", cake: "🎂", bird: "🐦", bear: "🐻", ball: "⚽", book: "📖", milk: "🥛", sock: "🧦",
  house: "🏠", train: "🚂", horse: "🐴", tiger: "🐯", pizza: "🍕", robot: "🤖", monkey: "🐵", rocket: "🚀", pencil: "✏️",
  guitar: "🎸", turtle: "🐢", castle: "🏰", dragon: "🐉", rabbit: "🐇", banana: "🍌", carrot: "🥕", elephant: "🐘", penguin: "🐧",
  dinosaur: "🦕", umbrella: "☂️", pumpkin: "🎃", octopus: "🐙", volcano: "🌋", kangaroo: "🦘", giraffe: "🦒", snowman: "⛄",
  telescope: "🔭", bicycle: "🚲", strawberry: "🍓", crocodile: "🐊", helicopter: "🚁", watermelon: "🍉", astronaut: "🧑‍🚀",
  pineapple: "🍍", caterpillar: "🐛", microscope: "🔬", airplane: "✈️", lion: "🦁", whale: "🐳", zebra: "🦓", key: "🔑",
  drum: "🥁", kite: "🪁", grapes: "🍇", tooth: "🦷", shoe: "👟", ship: "🚢", truck: "🚚", balloon: "🎈", gift: "🎁", crown: "👑",
  leaf: "🍃", snail: "🐌", spider: "🕷️", shark: "🦈", parrot: "🦜", dolphin: "🐬", hedgehog: "🦔", koala: "🐨", panda: "🐼",
  igloo: "🛖", lemon: "🍋", cherry: "🍒", corn: "🌽", bread: "🍞", cheese: "🧀", clock: "⏰", lamp: "💡", magnet: "🧲", globe: "🌍",
};

export const EMOJI_FONT = '"Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", "Segoe UI Symbol", sans-serif';

export function hasPicture(word: string) {
  return word in ART_PICS || word in EMOJI_PICS;
}

/** Spelling words, easiest first. Each band is used from a level onwards. */
export const SPELL_LITTLE: string[][] = [
  ["cat", "dog", "pig", "sun", "cow", "bee", "bus", "hat", "cup", "bed", "egg", "fox", "hen", "ant", "owl", "bat", "car", "key"],
  ["goat", "duck", "frog", "star", "moon", "tree", "fish", "cake", "bird", "bear", "ball", "book", "milk", "sock", "kite", "drum", "lion", "leaf"],
  ["apple", "sheep", "bunny", "house", "train", "horse", "tiger", "pizza", "robot", "whale", "zebra", "cloud", "shoe", "ship", "corn", "lamp"],
];

export const SPELL_BIG: string[][] = [
  ["frog", "fish", "cake", "book", "house", "apple", "sheep", "bunny", "cloud", "daisy", "train", "horse", "tiger", "pizza", "robot", "lemon", "truck", "bread"],
  ["chicken", "rainbow", "basket", "flower", "monkey", "rocket", "pencil", "guitar", "turtle", "castle", "dragon", "rabbit", "banana", "carrot", "parrot", "balloon", "cheese", "spider"],
  ["butterfly", "mountain", "elephant", "penguin", "dinosaur", "umbrella", "pumpkin", "octopus", "volcano", "kangaroo", "giraffe", "snowman", "telescope", "bicycle", "dolphin", "hedgehog", "magnet"],
  ["strawberry", "crocodile", "helicopter", "watermelon", "astronaut", "pineapple", "caterpillar", "microscope", "airplane", "sunflower"],
];

/** Riddles for older spellers: the picture stays hidden until they ask for a hint. */
export const CLUES: Record<string, string> = {
  butterfly: "An insect with big, colorful wings. It was once a caterpillar.",
  mountain: "A very high hill. Some have snow on top.",
  elephant: "The biggest land animal, with a long trunk.",
  penguin: "A black and white bird that swims but cannot fly.",
  dinosaur: "A giant reptile that lived millions of years ago.",
  umbrella: "You open it to keep dry in the rain.",
  pumpkin: "A big orange vegetable. Some people carve faces in it.",
  octopus: "A sea animal with eight arms.",
  volcano: "A mountain that can erupt with hot lava.",
  kangaroo: "An animal from Australia that hops and carries its baby in a pouch.",
  giraffe: "The tallest animal, with a very long neck.",
  snowman: "You build it in winter, with a carrot for a nose.",
  telescope: "You look through it to see stars and planets.",
  bicycle: "It has two wheels and pedals.",
  dolphin: "A clever sea animal that whistles and clicks.",
  hedgehog: "A small animal covered in spikes.",
  magnet: "It pulls things made of iron toward it.",
  strawberry: "A red fruit with tiny seeds on the outside.",
  crocodile: "A reptile with a long snout and lots of sharp teeth.",
  helicopter: "It flies with spinning blades on top.",
  watermelon: "A big green fruit that is red and juicy inside.",
  astronaut: "A person who travels into space.",
  pineapple: "A spiky tropical fruit with a leafy top.",
  caterpillar: "A wiggly baby butterfly that loves to eat leaves.",
  microscope: "It makes tiny things look big.",
  airplane: "It has wings and carries people across the sky.",
  sunflower: "A tall yellow flower that turns to face the sun.",
};

/** Opposite pairs for Memory Match. */
export const OPPOSITE_PAIRS: [string, string][] = [
  ["hot", "cold"], ["big", "small"], ["up", "down"], ["fast", "slow"], ["happy", "sad"], ["day", "night"], ["open", "closed"],
  ["wet", "dry"], ["loud", "quiet"], ["full", "empty"], ["hard", "soft"], ["tall", "short"], ["push", "pull"], ["in", "out"],
];
