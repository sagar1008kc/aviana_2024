/**
 * Clue Club case files: what is said in each case, recorded offline with human-style voices (tools/clue).
 *
 * - `brief`: the case briefing, played as a short film over the picture. The camera moves to `cam` while each
 *   line plays: "room" (the whole picture), a suspect id, or "prop.<anchor>". Suspects speak their own lines.
 *   On statement levels a suspect's line is exactly their `says` text (a test checks this).
 * - `reply`: what the culprit (or the truth-teller) says once the detective gets it right.
 * - `proof`: the "Prove it!" question after a right answer: the clue that proves it, and two that don't.
 * Hints, wrong-guess reasons and the explanation are spoken from levels.ts, word for word.
 * Every name is made up.
 */

export type Cam = string;

export interface Line {
  /** "chief" (the Clue Club host) or a suspect id. */
  who: string;
  text: string;
  cam: Cam;
}

export interface CaseFile {
  brief: Line[];
  reply: { who: string; text: string };
  proof: { right: string; wrong: [string, string] };
}

/** The host's name, shown on captions. */
export const CHIEF = "Chief Hart";

/** Lines every case shares (spoken by the Chief). */
export const COMMON = {
  proofAsk: "Great accusation! Now prove it. Which clue proves it?",
  proofRight: "That's the proof. Case closed!",
  proofWrong: "Hmm, that clue doesn't prove it. Look at the picture again.",
  welcome: "Welcome to Clue Club, detective! Every picture hides a clue. Listen to the suspects, look closely, and catch the culprit.",
} as const;

export const CASES: Record<string, CaseFile> = {
  cookies: {
    brief: [
      { who: "chief", cam: "prop.jar", text: "Case number one. Someone has emptied the cookie jar, and there's a trail of crumbs across the kitchen floor!" },
      { who: "ava", cam: "ava", text: "I was just making a cup of tea." },
      { who: "leo", cam: "leo", text: "Don't look at me. I've been playing my game the whole time." },
      { who: "mia", cam: "mia", text: "I only had a glass of milk. I promise!" },
      { who: "sam", cam: "sam", text: "Cookies? What cookies?" },
      { who: "chief", cam: "room", text: "Hmm. Who ate the cookies? Look closely at the picture, then pick a suspect below." },
    ],
    reply: { who: "sam", text: "Okay, okay. I ate them. They were just so yummy! Sorry." },
    proof: { right: "Crumbs on Sam's sweater and chocolate on his face", wrong: ["Mia is holding a glass of milk", "Leo is wearing headphones"] },
  },
  rain: {
    brief: [
      { who: "chief", cam: "room", text: "Splish, splash! It's pouring outside, and someone has just come in from the rain." },
      { who: "omar", cam: "omar", text: "I've been home all day. My umbrella hasn't been out once." },
      { who: "lily", cam: "lily", text: "I love my yellow raincoat. But I haven't been outside today." },
      { who: "zoe", cam: "zoe", text: "Brr! Is it cold in here, or is it just me?" },
      { who: "grandpa", cam: "grandpa", text: "I've been reading my newspaper since breakfast." },
      { who: "chief", cam: "room", text: "Who just came in from the rain? Check everyone's hair, and the floor under their feet." },
    ],
    reply: { who: "zoe", text: "Yep, that was me. I ran home from the bus without my umbrella!" },
    proof: { right: "Zoe's dripping hair and the puddle at her feet", wrong: ["Lily's yellow raincoat", "Omar's umbrella"] },
  },
  handprint: {
    brief: [
      { who: "chief", cam: "prop.handprint", text: "Look at the art room wall! Someone left a big blue handprint on it." },
      { who: "noah", cam: "noah", text: "I've been painting a red fire truck!" },
      { who: "isla", cam: "isla", text: "I'm wearing blue today. But I didn't touch the wall!" },
      { who: "kai", cam: "kai", text: "Painting is my favorite thing. I've been very, very careful." },
      { who: "ms-rose", cam: "ms-rose", text: "I've been looking at pictures and writing on my clipboard." },
      { who: "chief", cam: "room", text: "Who left the blue handprint? Compare everyone's hands." },
    ],
    reply: { who: "kai", text: "Oops. I leaned on the wall to look at my painting. I'll help clean it up!" },
    proof: { right: "Kai's hand is covered in blue paint", wrong: ["Isla is wearing a blue sweater", "Noah has red paint on his hand"] },
  },
  puppies: {
    brief: [
      { who: "chief", cam: "prop.plant", text: "Uh oh! Someone knocked over the flower pot and dug up the plant. There's soil everywhere!" },
      { who: "chief", cam: "biscuit", text: "Four puppies were home alone. Biscuit says he was snoozing on the rug." },
      { who: "chief", cam: "snowy", text: "Snowy says she was chasing her tail." },
      { who: "chief", cam: "shadow", text: "Shadow was showing off his new red bow." },
      { who: "chief", cam: "goldie", text: "And Goldie was watching birds through the window." },
      { who: "chief", cam: "room", text: "Which puppy dug up the plant? Look at the paws, and the top of every head." },
    ],
    reply: { who: "chief", text: "Snowy gives a guilty little wag. Woof!" },
    proof: { right: "Soil on Snowy's paws and a leaf on her head", wrong: ["Biscuit is brown, like soil", "Shadow is wearing a red bow"] },
  },
  window: {
    brief: [
      { who: "chief", cam: "prop.window", text: "Crash! A ball just flew through the window of the house next to the park." },
      { who: "ben", cam: "ben", text: "I was shooting hoops with my basketball." },
      { who: "priya", cam: "priya", text: "I've been playing tennis all morning." },
      { who: "theo", cam: "theo", text: "Uh, I was just standing here." },
      { who: "ella", cam: "ella", text: "I'm practicing baseball. Want to see me swing?" },
      { who: "chief", cam: "prop.ball", text: "Look at the ball in the window. Who kicked the ball through the window?" },
    ],
    reply: { who: "theo", text: "It was me. I kicked it way too hard. I'll go and say sorry to the neighbors." },
    proof: { right: "It's a soccer ball, and only Theo wears soccer shin guards", wrong: ["Ella is holding a bat", "Ben is holding a basketball"] },
  },
  hamster: {
    brief: [
      { who: "chief", cam: "prop.cage", text: "Oh no! The class hamster, Nibbles, is missing, and the cage door is open." },
      { who: "ruby", cam: "ruby", text: "I brought my toy mouse to school. Squeak, squeak!" },
      { who: "jay", cam: "jay", text: "I brought lettuce for my snack. It's crunchy!" },
      { who: "finn", cam: "finn", text: "Nibbles? Haven't seen him. Nope. Not at all." },
      { who: "nia", cam: "nia", text: "I've been writing in my notebook all morning." },
      { who: "chief", cam: "room", text: "Who let the class hamster out? Nibbles is small and orange. Look very closely." },
    ],
    reply: { who: "finn", text: "Okay, he's in my hood. He looked lonely! I'll put him back right now." },
    proof: { right: "Nibbles is peeking out of Finn's hood", wrong: ["Jay is holding lettuce", "Ruby has a toy mouse"] },
  },
  cake: {
    brief: [
      { who: "chief", cam: "prop.cake", text: "It's party time at the bakery, but someone took a bite out of the birthday cake!" },
      { who: "chief", cam: "prop.bite", text: "Zoom in on that bite. Do you notice anything strange about it?" },
      { who: "max", cam: "max", text: "Ha ha! Wasn't me. Look at my big smile!" },
      { who: "luna", cam: "luna", text: "I'm just waiting for the party to start." },
      { who: "chef", cam: "chef", text: "I baked that cake all morning. I would never bite it!" },
      { who: "eli", cam: "eli", text: "I brought my own fork. It's still clean, see?" },
      { who: "chief", cam: "room", text: "Who took a bite of the birthday cake? Compare the bite with everyone's teeth." },
    ],
    reply: { who: "luna", text: "It was me. My wobbly tooth fell out yesterday, and the cake looked so good. Sorry!" },
    proof: { right: "The bite has a gap, and Luna is missing a front tooth", wrong: ["Eli is holding a fork", "Chef Ana's apron is floury"] },
  },
  sunflower: {
    brief: [
      { who: "chief", cam: "prop.stem", text: "The prize sunflower has been picked from the garden! Only the stem is left." },
      { who: "ivy", cam: "ivy", text: "Yellow is my favorite color. But I didn't pick it!" },
      { who: "arlo", cam: "arlo", text: "I've been watering the vegetables." },
      { who: "gran", cam: "gran", text: "I picked an apple from my tree, dear. Just an apple." },
      { who: "remi", cam: "remi", text: "Achoo! Sorry. Flowers always make me sneeze." },
      { who: "chief", cam: "room", text: "Who picked the prize sunflower? Remember, sunflowers are full of yellow pollen." },
    ],
    reply: { who: "remi", text: "I wanted to give it to my mom. I should have asked first. Sorry!" },
    proof: { right: "Yellow pollen on Remi's nose and hand", wrong: ["Ivy is wearing a yellow shirt", "Arlo is holding a watering can"] },
  },
  mitten: {
    brief: [
      { who: "chief", cam: "prop.mitten", text: "Brr! Someone dropped a green mitten in the snow." },
      { who: "olly", cam: "olly", text: "My mittens are green. I love them!" },
      { who: "maya", cam: "maya", text: "My scarf is green, and my mittens are blue." },
      { who: "hugo", cam: "hugo", text: "Is anyone else's hand super cold? Just wondering." },
      { who: "cleo", cam: "cleo", text: "I'm taking photos of the snowman." },
      { who: "chief", cam: "room", text: "Who lost the green mitten? Count the mittens on every hand." },
    ],
    reply: { who: "hugo", text: "That's mine! I took it off to build the snowman. Thank you, detective!" },
    proof: { right: "Hugo has one green mitten and one bare hand", wrong: ["Olly's mittens are green", "Maya's scarf is green"] },
  },
  truth: {
    brief: [
      { who: "chief", cam: "room", text: "Everyone at home was busy this afternoon. But one person is not telling the truth." },
      { who: "mum", cam: "mum", text: "I was baking cookies." },
      { who: "tom", cam: "tom", text: "I was reading my book the whole time." },
      { who: "aisha", cam: "aisha", text: "I was playing football in the garden." },
      { who: "pops", cam: "pops", text: "I was napping on the sofa." },
      { who: "chief", cam: "room", text: "Who is not telling the truth? Check each story against the picture." },
    ],
    reply: { who: "tom", text: "Okay. I was playing my game, not reading. I'm sorry I fibbed." },
    proof: { right: "Tom's book is upside down", wrong: ["Mum's apron is covered in flour", "Pops is wearing pajamas"] },
  },
  footprints: {
    brief: [
      { who: "chief", cam: "prop.prints", text: "A strange trail crosses the beach: one shoe print and two round holes, again and again." },
      { who: "jack", cam: "jack", text: "I'm going snorkeling! I've got my flippers on." },
      { who: "nana", cam: "nana", text: "I've been walking by the sea with my cane." },
      { who: "sol", cam: "sol", text: "I hurt my leg playing soccer. But I'm okay!" },
      { who: "kira", cam: "kira", text: "I'm just enjoying the sunshine." },
      { who: "chief", cam: "room", text: "Who left these footprints? Count what touches the sand at every step." },
    ],
    reply: { who: "sol", text: "Those are mine! I walked to the ice cream stand on my crutches." },
    proof: { right: "One shoe and two round holes: crutches, and Sol has a cast", wrong: ["Nana Rosa has a cane", "Jack is wearing flippers"] },
  },
  library: {
    brief: [
      { who: "chief", cam: "room", text: "It's pouring with rain outside the library. Everyone just arrived, but one of them is lying." },
      { who: "dev", cam: "dev", text: "I rode my bike here in the rain." },
      { who: "rosa", cam: "rosa", text: "I walked all the way here in the rain, with no umbrella!" },
      { who: "mr-lee", cam: "mr-lee", text: "My mum drove me right to the front door." },
      { who: "pia", cam: "pia", text: "I ran here from the bus stop." },
      { who: "chief", cam: "room", text: "Who is lying about the rain? Who should be wet, and who is dry?" },
    ],
    reply: { who: "rosa", text: "You got me. I was already here, reading. I just wanted a more exciting story!" },
    proof: { right: "Rosa says she walked in the rain, but she's completely dry", wrong: ["Mr. Lee is dry", "Dev is carrying a bike helmet"] },
  },
  cupcakes: {
    brief: [
      { who: "chief", cam: "prop.shelf", text: "Midnight in the kitchen. The cupcakes on the top shelf are gone!" },
      { who: "chief", cam: "prop.print", text: "And look: a floury handprint, way up high on the shelf." },
      { who: "rory", cam: "rory", text: "I helped make pancakes earlier! Yum!" },
      { who: "dad", cam: "dad", text: "Me? I was fast asleep. Totally asleep." },
      { who: "aunt", cam: "aunt", text: "I just came down for some warm milk." },
      { who: "bea", cam: "bea", text: "I heard a noise, so I brought my flashlight." },
      { who: "chief", cam: "room", text: "Who took the cupcakes from the top shelf? This time, two clues must match." },
    ],
    reply: { who: "dad", text: "Fine! I took them. I was hungry! I'll make everyone pancakes in the morning." },
    proof: { right: "Dad has flour on his hands and is tall enough to reach", wrong: ["Rory has flour on his hands", "Aunt Jo is holding a mug"] },
  },
  present: {
    brief: [
      { who: "chief", cam: "prop.present", text: "Someone opened a birthday present before the party! It left pink glitter and a striped green ribbon." },
      { who: "zara", cam: "zara", text: "I was making birthday cards with glitter!" },
      { who: "milo", cam: "milo", text: "Present? What present? I've been playing tag." },
      { who: "june", cam: "june", text: "I brought a gift bag. And look at my green bow!" },
      { who: "uncle", cam: "uncle", text: "I've been taking pictures of the balloons." },
      { who: "chief", cam: "room", text: "Who opened the present early? Find someone with both clues." },
    ],
    reply: { who: "milo", text: "I just wanted a tiny peek! I'm sorry. I'll help wrap it up again." },
    proof: { right: "Milo has pink glitter and striped ribbon on his shoe", wrong: ["Zara has pink glitter", "June has a green bow"] },
  },
  crown: {
    brief: [
      { who: "chief", cam: "prop.case", text: "Big case, detective! The golden crown has vanished from its tall glass case." },
      { who: "chief", cam: "prop.prints", text: "The thief left gold dust in the case, and wet footprints across the freshly mopped floor." },
      { who: "guard", cam: "guard", text: "I checked the empty case with my flashlight. That's how I got gold dust on my gloves." },
      { who: "lucy", cam: "lucy", text: "I touched the glass case and splashed through the wet floor. Sorry!" },
      { who: "fred", cam: "fred", text: "I've been looking at the museum map. I got a bit lost." },
      { who: "vera", cam: "vera", text: "What a terrible crime! I have no idea who did it." },
      { who: "kit", cam: "kit", text: "I'm taking photos for my school project." },
      { who: "chief", cam: "room", text: "Who took the golden crown? Three clues must all match." },
    ],
    reply: { who: "vera", text: "Oh, all right! I just wanted to try it on. I'll give it right back." },
    proof: { right: "Vera has gold dust, wet shoes, and is tall enough to reach", wrong: ["Lucy has gold dust and wet shoes", "Guard Bo has gold dust"] },
  },
  lastcookie: {
    brief: [
      { who: "chief", cam: "prop.jar", text: "Welcome to Mastermind, detective! The very last cookie is gone, and two children have crumbs on their clothes." },
      { who: "nova", cam: "nova", text: "Rex ate it." },
      { who: "rex", cam: "rex", text: "Nova is lying." },
      { who: "tia", cam: "tia", text: "Nova ate it." },
      { who: "gus", cam: "gus", text: "Rex is telling the truth." },
      { who: "chief", cam: "room", text: "Here's the twist: only one of them is telling the truth. Who ate the last cookie?" },
    ],
    reply: { who: "rex", text: "Okay, it was me. I tried to trick you, but you're too smart!" },
    proof: { right: "If Rex ate it, only Nova's statement is true", wrong: ["Nova and Rex both have crumbs", "Uncle Gus agrees with Rex"] },
  },
  stories: {
    brief: [
      { who: "chief", cam: "room", text: "Four friends spent the afternoon at the park. But three of them are fibbing about what they did." },
      { who: "wren", cam: "wren", text: "I was swimming at the pool." },
      { who: "otto", cam: "otto", text: "I was building castles in the sandpit." },
      { who: "lola", cam: "lola", text: "I was playing soccer." },
      { who: "ravi", cam: "ravi", text: "I was painting the fence." },
      { who: "chief", cam: "room", text: "Who is telling the truth? Check every story against the picture." },
    ],
    reply: { who: "ravi", text: "Thank you, detective! I told the truth, and you proved it." },
    proof: { right: "Ravi has green paint, and his story is about painting", wrong: ["Lola has paint on her hand", "Otto has grass on his knees"] },
  },
  vase: {
    brief: [
      { who: "chief", cam: "prop.vase", text: "Crash! The blue vase fell off the table. Four children were in the room." },
      { who: "hana", cam: "hana", text: "Felix broke it." },
      { who: "felix", cam: "felix", text: "Cara broke it." },
      { who: "cara", cam: "cara", text: "Felix is lying." },
      { who: "dion", cam: "dion", text: "I didn't break it." },
      { who: "chief", cam: "room", text: "Only one of them is telling the truth. Who broke the vase?" },
    ],
    reply: { who: "dion", text: "It was me. I bumped the table with my backpack. I'm really sorry." },
    proof: { right: "If Dion broke it, only Cara's statement is true", wrong: ["Dion has his hands behind his back", "Hana blames Felix"] },
  },
  wetprints: {
    brief: [
      { who: "chief", cam: "prop.prints", text: "Someone came in from the rain and left wet footprints all over the clean hallway." },
      { who: "pablo", cam: "pablo", text: "Gemma did it." },
      { who: "gemma", cam: "gemma", text: "I didn't do it." },
      { who: "uma", cam: "uma", text: "Pablo did it." },
      { who: "hal", cam: "hal", text: "Uma is telling the truth." },
      { who: "chief", cam: "room", text: "Only one of them is telling the truth, and the picture helps too. Who left the wet footprints?" },
    ],
    reply: { who: "gemma", text: "That was me. I forgot to wipe my feet. I'll get the mop!" },
    proof: { right: "Gemma has wet shoes, and if she did it, only one statement is true", wrong: ["Uma is holding a book", "Grandpa Hal agrees with Uma"] },
  },
  cup: {
    brief: [
      { who: "chief", cam: "prop.stand", text: "Final case, Mastermind! The School Cup is missing from its high shelf, and the shelf was painted green this morning." },
      { who: "grant", cam: "grant", text: "Ms. Ivy took it." },
      { who: "ivy", cam: "ivy", text: "Mr. Grant is lying." },
      { who: "teddy", cam: "teddy", text: "I didn't take it." },
      { who: "kim", cam: "kim", text: "Teddy took it." },
      { who: "rosie", cam: "rosie", text: "Mr. Grant is telling the truth." },
      { who: "chief", cam: "room", text: "This time, exactly two of them are telling the truth. Use the picture and the statements. Who took the School Cup?" },
    ],
    reply: { who: "grant", text: "Guilty! I wanted to polish it for prize day. I should have told everyone." },
    proof: { right: "Tall, green paint, and exactly two true statements: only Mr. Grant fits", wrong: ["Teddy has green paint", "Coach Kim is holding a clipboard"] },
  },
};

/** Recorded clip paths (under public/clue/), in the order the tools record them. */
export const clip = {
  brief: (level: string, i: number) => `${level}/brief-${i}.mp3`,
  reply: (level: string) => `${level}/reply.mp3`,
  hint: (level: string) => `${level}/hint.mp3`,
  explain: (level: string) => `${level}/explain.mp3`,
  wrong: (level: string, suspect: string) => `${level}/wrong-${suspect}.mp3`,
  common: (key: keyof typeof COMMON) => `common/${key}.mp3`,
};
