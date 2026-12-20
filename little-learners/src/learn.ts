// What children learn in the meadow: names, sounds, colors, letters, counting and simple sums.
// Quests are short spoken missions. They get a little harder as the child completes more.

import type { ColorName, Learnable } from "./config";
import { FEEL_QUESTS, MOOD_EMOJI, type FeelQuest } from "./stories";

const cap = (s: string) => s[0].toUpperCase() + s.slice(1);

export const ANIMALS: Record<string, Learnable> = {
  goat: {
    kind: "animal", name: "Goat", colors: ["white"], sound: "Maa maa",
    lines: ["Goat! The goat says maa, maa.", "G is for goat. G, g, goat!", "Goats love to climb on rocks and hills."],
  },
  chicken: {
    kind: "animal", name: "Chicken", colors: ["white"], sound: "Cluck cluck",
    lines: ["Chicken! The chicken says cluck, cluck.", "C is for chicken. C, c, chicken!", "Chickens lay eggs in a cozy nest."],
  },
  cow: {
    kind: "animal", name: "Cow", colors: ["white"], sound: "Moo",
    lines: ["Cow! The cow says moooo.", "C is for cow. C, c, cow!", "Cows give us milk to drink."],
  },
  sheep: {
    kind: "animal", name: "Sheep", colors: ["white"], sound: "Baa baa",
    lines: ["Sheep! The sheep says baa, baa.", "S is for sheep. S, s, sheep!", "Sheep have soft, fluffy wool to keep warm."],
  },
  duck: {
    kind: "animal", name: "Duck", colors: ["yellow"], sound: "Quack quack",
    lines: ["Duck! The duck says quack, quack.", "D is for duck. D, d, duck!", "Ducks can swim, walk and fly!"],
  },
  bunny: {
    kind: "animal", name: "Bunny", colors: ["brown"],
    lines: ["Bunny! Bunnies go hop, hop, hop.", "B is for bunny. B, b, bunny!", "Bunnies have long ears to hear very well."],
  },
  frog: {
    kind: "animal", name: "Frog", colors: ["green"], sound: "Ribbit",
    lines: ["Frog! The frog says ribbit, ribbit.", "F is for frog. F, f, frog!", "Frogs start life as tiny tadpoles in the water."],
  },
};

export function flowerInfo(color: ColorName): Learnable {
  return {
    kind: "flower", name: `${cap(color)} flower`, colors: [color],
    lines: [`A ${color} flower!`, `This flower is ${color}.`, `Flowers need sun and rain to grow.`],
  };
}

export function butterflyInfo(color: ColorName): Learnable {
  return {
    kind: "butterfly", name: "Butterfly", colors: [color],
    lines: [`A ${color} butterfly!`, "Butterflies drink sweet nectar from flowers.", "A butterfly was once a little caterpillar!"],
  };
}

export const THINGS: Record<string, Learnable> = {
  tree: { kind: "tree", name: "Tree", colors: ["green"], lines: ["Tree! Trees give us shade and fresh air.", "Birds build their nests in trees.", "Trees grow from tiny seeds."] },
  pine: { kind: "tree", name: "Pine tree", colors: ["green"], lines: ["Pine tree! Pine trees stay green all year."] },
  island: { kind: "island", name: "Floating island", colors: ["green", "brown"], lines: ["A magic floating island! Can you jump up there?", "Jump from island to island to find stars!"] },
  mountain: { kind: "land", name: "Mountain", colors: ["white"], lines: ["Mountain! Look, there is snow on top.", "It is very cold high up on a mountain."] },
  rainbow: { kind: "sky", name: "Rainbow", colors: ["red", "orange", "yellow", "green", "blue", "purple"], lines: ["Rainbow! Red, orange, yellow, green, blue and purple.", "Rainbows come when the sun shines through rain."] },
  sun: { kind: "sky", name: "Sun", colors: ["yellow"], lines: ["The sun! It gives us light and keeps us warm.", "Never look straight at the real sun. It is too bright!"] },
  moon: { kind: "sky", name: "Moon", colors: ["white", "yellow"], lines: ["The moon! It shines at night.", "Good night, moon!"] },
  cloud: { kind: "sky", name: "Cloud", colors: ["white"], lines: ["Cloud! Clouds are made of tiny drops of water.", "When clouds get heavy, it rains!"] },
  pond: { kind: "water", name: "Pond", colors: ["blue"], lines: ["Pond! Ducks and frogs live here.", "Splash! Water is blue in the pond."] },
  roseBush: { kind: "bush", name: "Roses", colors: ["red", "pink"], lines: ["Roses! Red and pink roses smell sweet.", "Careful, roses have thorns!"] },
  roseBushPeach: { kind: "bush", name: "Roses", colors: ["orange"], lines: ["Orange roses! So pretty.", "Roses grow on a bush."] },
  tulipBush: { kind: "bush", name: "Tulips", colors: ["yellow", "orange"], lines: ["Tulips! Yellow and orange tulips.", "Tulips are shaped like little cups."] },
  pinkBush: { kind: "bush", name: "Flower bush", colors: ["pink", "green"], lines: ["A bush with little pink flowers!", "Bees love to visit flowers."] },
  sunflower: { kind: "flower", name: "Sunflower", colors: ["yellow"], lines: ["Sunflower! Sunflowers turn to face the sun.", "Sunflowers can grow taller than a grown-up!"] },
  daisy: { kind: "flower", name: "Daisy", colors: ["white"], lines: ["Daisy! A white daisy with a yellow middle."] },
  hibiscus: { kind: "flower", name: "Hibiscus", colors: ["pink", "white"], lines: ["Hibiscus! A big pink and white flower."] },
  hero: { kind: "hero", name: "You!", colors: [], lines: ["That's you! Use the arrows to walk, and the up button to jump.", "Hi friend! Let's explore the meadow!"] },
};

export const NUM = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];

// ---------------- Quests ----------------

/** feel, calm and kind are helping quests for big explorers: notice a feeling and help. */
export type QuestKind = "sound" | "color" | "letter" | "stars" | "plant" | "jump" | "math" | "night" | "rain" | "feel" | "calm" | "kind";

export interface Quest {
  kind: QuestKind;
  text: string; // short words shown on screen
  speech: string; // what the voice says
  need: number;
  got: number;
  done: boolean;
  target?: string;
  letter?: string;
  color?: ColorName;
  math?: { a: number; b: number; op: "+" | "-" | "×"; answer: number; options: number[] };
  /** Big explorers: a riddle instead of "who says moo?", and letters at the end of a name. */
  riddle?: string;
  ends?: boolean;
  feel?: FeelQuest;
  seen: Set<unknown>;
}

const SOUND_ANIMALS = ["goat", "chicken", "cow", "sheep", "duck", "frog"];
const LETTER_ANIMALS = ["goat", "chicken", "sheep", "duck", "bunny", "frog", "cow"];
const RIDDLES: Record<string, string> = {
  goat: "I have a beard and little horns, and I love to climb rocks. Who am I?",
  chicken: "I lay eggs and scratch the ground for seeds. Who am I?",
  cow: "I have patches, I chew grass all day, and farmers get milk from me. Who am I?",
  sheep: "My woolly coat is used to make warm jumpers. Who am I?",
  duck: "I have webbed feet and a flat beak, and I paddle on ponds. Who am I?",
  bunny: "I have long ears, a fluffy tail, and I love to nibble carrots. Who am I?",
  frog: "I start life as a tadpole, and now I jump and catch flies. Who am I?",
};
const QUEST_COLORS: ColorName[] = ["red", "yellow", "blue", "pink", "purple", "orange", "white", "green"];

const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];
const shuffle = <T,>(a: T[]) => {
  const b = a.slice();
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [b[i], b[j]] = [b[j], b[i]];
  }
  return b;
};

export interface QuestWorld {
  isNight(): boolean;
}

export class QuestManager {
  quest: Quest | null = null;
  private bag: QuestKind[] = [];
  private last: QuestKind | null = null;
  private lastFriend = "";
  constructor(private completed: number, private world: QuestWorld, private big = false) {}

  /** 0–3 for little explorers; big explorers (6–10) start at 2 and go up to 4. */
  get level() {
    const base = Math.floor(this.completed / 4);
    return this.big ? Math.min(4, 2 + base) : Math.min(3, base);
  }

  next(): Quest {
    if (this.bag.length === 0) {
      const first: QuestKind[] = this.completed === 0 ? [this.big ? "feel" : "sound"] : [];
      // Big explorers get riddles, harder maths and helping quests: notice how a friend feels, and help.
      const kinds: QuestKind[] = this.big
        ? ["sound", "letter", "math", "math", "stars", "jump", "color", "night", "rain", "sound", "math", "feel", "feel", "feel", "calm", "calm", "kind"]
        : ["sound", "color", "letter", "stars", "plant", "math", "jump", "color", "night", "rain", "math", "sound"];
      this.bag = [...first, ...shuffle<QuestKind>(kinds)];
    }
    let kind = this.bag.shift()!;
    if (kind === this.last && this.bag.length) {
      this.bag.push(kind);
      kind = this.bag.shift()!;
    }
    this.last = kind;
    this.quest = this.make(kind);
    return this.quest;
  }

  private make(kind: QuestKind): Quest {
    const q: Quest = { kind, text: "", speech: "", need: 1, got: 0, done: false, seen: new Set() };
    switch (kind) {
      case "sound": {
        if (this.big) {
          const k = pick(Object.keys(RIDDLES).filter((x) => x !== this.lastFriend));
          this.lastFriend = k;
          q.target = k;
          q.riddle = RIDDLES[k];
          q.text = `🧩 ${q.riddle}`;
          q.speech = `Riddle time! ${q.riddle} Find me and tap me!`;
          break;
        }
        const k = pick(SOUND_ANIMALS);
        const a = ANIMALS[k];
        q.target = k;
        q.text = `Who says "${a.sound}"?`;
        q.speech = `Who says ${a.sound}? Find the animal and tap it!`;
        break;
      }
      case "letter": {
        const k = pick(LETTER_ANIMALS);
        if (this.big) {
          const name = ANIMALS[k].name;
          q.letter = name[name.length - 1].toUpperCase();
          q.ends = true;
          q.text = `Find an animal whose name ends with ${q.letter}`;
          q.speech = `Tricky one! Find an animal whose name ends with the letter ${q.letter}. Spell the names in your head!`;
          break;
        }
        q.letter = ANIMALS[k].name[0];
        q.text = `Find an animal that starts with ${q.letter}`;
        q.speech = `Can you find an animal whose name starts with the letter ${q.letter}?`;
        break;
      }
      case "color": {
        q.color = pick(QUEST_COLORS);
        q.need = Math.min(6, 2 + this.level);
        q.text = `Tap ${q.need} ${q.color} things`;
        q.speech = `Let's count colors! Tap ${NUM[q.need]} ${q.color} things.`;
        break;
      }
      case "stars": {
        q.need = Math.min(6, 2 + this.level);
        q.text = `Collect ${q.need} stars`;
        q.speech = `Can you collect ${NUM[q.need]} stars? Jump up to the floating islands!`;
        break;
      }
      case "plant": {
        q.need = 3;
        q.text = "Tap the grass to plant 3 flowers";
        q.speech = "Let's make a garden! Tap the green grass to plant three flowers.";
        break;
      }
      case "jump": {
        q.text = "Jump onto a floating island";
        q.speech = this.big
          ? "Brave challenge! Feeling a little nervous is okay. Say: I can do hard things! Then jump onto a floating island."
          : "Can you jump onto a floating island? Walk close, then press the jump button!";
        break;
      }
      case "feel": {
        const f = pick(FEEL_QUESTS.filter((x) => x.animal !== this.lastFriend));
        this.lastFriend = f.animal;
        q.feel = f;
        q.target = f.animal;
        q.text = `${MOOD_EMOJI[f.mood]} Help the ${f.feeling} ${f.animal}`;
        q.speech = `Oh no! The ${f.animal} ${f.why}, and feels ${f.feeling}. Find the ${f.animal}, tap it, and choose a kind way to help.`;
        break;
      }
      case "calm": {
        const a = pick(["goat", "duck", "cow", "chicken"].filter((x) => x !== this.lastFriend));
        this.lastFriend = a;
        q.target = a;
        q.text = `${MOOD_EMOJI.angry} Calm the grumpy ${a}`;
        q.speech = `Uh oh, the ${a} is really grumpy and angry! Find the ${a} and tap it. Then teach it dragon breathing, to help it calm down.`;
        break;
      }
      case "kind": {
        const a = pick(["sheep", "bunny", "cow", "goat"].filter((x) => x !== this.lastFriend));
        this.lastFriend = a;
        q.target = a;
        q.need = 3;
        q.text = `🌸 Plant 3 flowers for the ${a}`;
        q.speech = `The ${a} is having a hard day. Kindness helps! Tap the green grass to plant three flowers for the ${a}.`;
        break;
      }
      case "night": {
        const night = this.world.isNight();
        q.target = night ? "day" : "night";
        q.text = night ? "Wake up the sun!" : "Make it night time";
        q.speech = night ? "Time to wake up! Tap the sun button to make it day." : "Can you make it night? Tap the moon button!";
        if (this.big)
          q.speech = night
            ? "The Earth keeps spinning, and our side is turning back towards the sun. Tap the sun button to make it day."
            : "The Earth spins around once every day. When our side turns away from the sun, it gets dark. Tap the moon button to make it night.";
        break;
      }
      case "rain": {
        q.text = "Make it rain for the flowers";
        q.speech = this.big
          ? "The sun warms the water in ponds, and it rises up to make clouds. When the clouds get heavy, it rains! Tap the rain cloud button."
          : "The flowers are thirsty! Tap the rain cloud button to make it rain.";
        break;
      }
      case "math": {
        if (this.big) {
          q.math = this.bigMath();
          const m = q.math;
          q.text = `${m.a} ${m.op === "-" ? "−" : m.op} ${m.b} = ?`;
          q.speech =
            m.op === "×"
              ? `Apple math! There are ${m.a} baskets with ${m.b} apples in each. How many apples altogether? What is ${m.a} times ${m.b}?`
              : m.op === "-"
                ? `Apple math! The tree had ${m.a} apples and ${m.b} fell down. How many are left?`
                : `Apple math! What is ${m.a} plus ${m.b}?`;
          break;
        }
        const max = this.level < 1 ? 5 : this.level < 4 ? 10 : 20;
        const sub = this.level >= 2 && Math.random() < 0.5;
        let a = 1 + Math.floor(Math.random() * (max - 1));
        let b = 1 + Math.floor(Math.random() * (max - a));
        if (sub && a < b) [a, b] = [b, a];
        const answer = sub ? a - b : a + b;
        const opts = new Set<number>([answer]);
        while (opts.size < 3) {
          const o = answer + (Math.random() < 0.5 ? -1 : 1) * (1 + Math.floor(Math.random() * 2));
          if (o >= 0 && o <= max + 2) opts.add(o);
        }
        q.math = { a, b, op: sub ? "-" : "+", answer, options: shuffle([...opts]) };
        q.text = `${a} ${sub ? "−" : "+"} ${b} = ?`;
        q.speech = sub
          ? `Apple math! You have ${NUM[a] ?? a} apples and eat ${NUM[b] ?? b}. How many are left?`
          : `Apple math! What is ${NUM[a] ?? a} plus ${NUM[b] ?? b}? Count the apples!`;
        break;
      }
    }
    return q;
  }

  /** Big explorers: + and − to 20, then to 100, and times tables, getting harder with each quest level. */
  private bigMath(): NonNullable<Quest["math"]> {
    const r = (a: number, b: number) => a + Math.floor(Math.random() * (b - a + 1));
    const op = pick<"+" | "-" | "×">(this.level >= 3 ? ["+", "-", "×", "×"] : ["+", "-", "×"]);
    let a: number, b: number, answer: number;
    if (op === "×") {
      b = pick(this.level >= 4 ? [3, 4, 6, 7, 8, 9] : [2, 5, 10, 3]);
      a = r(2, this.level >= 4 ? 10 : 6);
      answer = a * b;
    } else {
      const max = this.level >= 3 ? 100 : 20;
      a = r(Math.floor(max / 4), max - 2);
      b = r(2, op === "+" ? max - a : a - 1);
      answer = op === "+" ? a + b : a - b;
    }
    const opts = new Set<number>([answer]);
    const spread = answer >= 20 ? [1, 2, 10] : [1, 2, 3];
    while (opts.size < 3) {
      const o = answer + (Math.random() < 0.5 ? -1 : 1) * pick(spread);
      if (o >= 0) opts.add(o);
    }
    return { a, b, op, answer, options: shuffle([...opts]) };
  }

  private progress(): string {
    const q = this.quest!;
    q.got++;
    if (q.got >= q.need) {
      q.done = true;
      this.completed++;
      return "";
    }
    return `${cap(NUM[q.got] ?? String(q.got))}!`;
  }

  /** The animal a helping quest is about, and the feeling to show over it (null when there isn't one). */
  mood(): { animal: string; emoji: string } | null {
    const q = this.quest;
    if (!q || !q.target || !["feel", "calm", "kind"].includes(q.kind)) return null;
    if (q.done) return { animal: q.target, emoji: MOOD_EMOJI.happy };
    const m = q.kind === "feel" ? q.feel!.mood : q.kind === "calm" ? "angry" : "sad";
    return { animal: q.target, emoji: MOOD_EMOJI[m] };
  }

  /** True when tapping this should open the helping card (it's the friend who needs help). */
  helpTarget(info: Learnable) {
    const q = this.quest;
    return !!q && !q.done && (q.kind === "feel" || q.kind === "calm") && info.kind === "animal" && info.name === ANIMALS[q.target!]?.name;
  }

  /** The friend was helped. Returns what they say. */
  onHelped(): string {
    const q = this.quest;
    if (!q || q.done) return "";
    this.progress();
    return q.kind === "feel"
      ? q.feel!.thanks
      : `Ahh. The ${q.target} feels calm now. When we feel angry, slow dragon breaths help our body calm down.`;
  }

  /** A thing was tapped. Returns words to say if the quest cares about this tap, otherwise null. */
  onLearn(info: Learnable, obj: unknown): string | null {
    const q = this.quest;
    if (!q || q.done) return null;
    if ((q.kind === "feel" || q.kind === "calm") && info.kind === "animal") {
      const feeling = q.kind === "feel" ? q.feel!.feeling : "grumpy";
      return `That's the ${info.name.toLowerCase()}. Can you find the ${q.target} who feels ${feeling}?`;
    }
    if (q.kind === "sound" && q.riddle && info.kind === "animal") {
      if (info.name === ANIMALS[q.target!].name) {
        this.progress();
        return `Yes! You solved the riddle. It's the ${info.name.toLowerCase()}!`;
      }
      return `That's the ${info.name.toLowerCase()}. Think again: ${q.riddle}`;
    }
    if (q.kind === "sound" && info.kind === "animal") {
      const target = ANIMALS[q.target!];
      if (info.name === target.name) {
        this.progress();
        return `Yes! The ${info.name.toLowerCase()} says ${info.sound}!`;
      }
      return `That's the ${info.name.toLowerCase()}.${info.sound ? ` It says ${info.sound}.` : ""} Who says ${target.sound}?`;
    }
    if (q.kind === "letter" && q.ends && info.kind === "animal") {
      const last = info.name[info.name.length - 1].toUpperCase();
      if (last === q.letter) {
        this.progress();
        return `Yes! ${info.name.split("").join(", ")}. ${info.name} ends with ${q.letter}!`;
      }
      return `${info.name} ends with ${last}. Find one that ends with ${q.letter}!`;
    }
    if (q.kind === "letter" && info.kind === "animal") {
      if (info.name[0] === q.letter) {
        this.progress();
        return `Yes! ${q.letter} is for ${info.name.toLowerCase()}!`;
      }
      return `${info.name} starts with ${info.name[0]}. Find ${q.letter}!`;
    }
    if (q.kind === "color" && info.kind !== "hero") {
      if (info.colors.includes(q.color!)) {
        if (q.seen.has(obj)) return `You counted that one already. Find another ${q.color} thing!`;
        q.seen.add(obj);
        const say = this.progress();
        return q.done ? `${cap(NUM[q.need])} ${q.color} things! Great counting!` : `${say} ${cap(info.name)} is ${q.color}.`;
      }
      const c = info.colors[0];
      return c ? `That one is ${c}. Look for ${q.color}!` : null;
    }
    return null;
  }

  onEvent(kind: "star" | "plant" | "jump" | "night" | "day" | "rain"): string | null {
    const q = this.quest;
    if (!q || q.done) return null;
    if (q.kind === "stars" && kind === "star") {
      const say = this.progress();
      return q.done ? `${cap(NUM[q.need])} stars! You did it!` : say;
    }
    if (q.kind === "kind" && kind === "plant") {
      const say = this.progress();
      return q.done ? `Three flowers! Look, the ${q.target} is smiling. Kindness makes everyone feel good.` : say;
    }
    if (q.kind === "plant" && kind === "plant") {
      const say = this.progress();
      return q.done ? "Three flowers! What a beautiful garden!" : say;
    }
    if (q.kind === "jump" && kind === "jump") {
      this.progress();
      return "You are on a floating island! Great jumping!";
    }
    if (q.kind === "night" && (kind === "night" || kind === "day") && kind === q.target) {
      this.progress();
      return kind === "night" ? "Good night! At night we see the moon and stars." : "Good morning! The sun is up!";
    }
    if (q.kind === "rain" && kind === "rain") {
      this.progress();
      return "Pitter patter! Rain helps the flowers grow.";
    }
    return null;
  }

  onAnswer(n: number): { ok: boolean; say: string } {
    const q = this.quest;
    if (!q?.math || q.done) return { ok: false, say: "" };
    const m = q.math;
    if (n === m.answer) {
      this.progress();
      const opWord = m.op === "+" ? "plus" : m.op === "×" ? "times" : "take away";
      return { ok: true, say: `Yes! ${NUM[m.a] ?? m.a} ${opWord} ${NUM[m.b] ?? m.b} is ${NUM[m.answer] ?? m.answer}!` };
    }
    if (m.op === "×") return { ok: false, say: `Almost! Count up in ${m.b}s, ${m.a} times.` };
    return { ok: false, say: m.a + m.b > 12 ? "Almost! Work out the ones, then the tens, and try again." : "Almost! Let's count the apples together and try again." };
  }
}
