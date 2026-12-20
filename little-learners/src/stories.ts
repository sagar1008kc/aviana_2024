// Brave Heart Theater: short animated stories for big explorers (6–10) about feelings and good choices.
// Pure data, no Phaser, so it can be checked by unit tests.
//
// In the text, {N} is the player's name and {he} {his} {him} {self} {He} {His} follow the explorer they chose.

export type Mood =
  | "happy" | "sad" | "angry" | "worried" | "calm" | "proud" | "surprised" | "frustrated"
  | "sorry" | "excited" | "scared" | "lonely" | "thinking" | "love";

export const MOOD_EMOJI: Record<Mood, string> = {
  happy: "😊", sad: "😢", angry: "😠", worried: "😟", calm: "😌", proud: "😄", surprised: "😮",
  frustrated: "😤", sorry: "😔", excited: "🤩", scared: "😨", lonely: "🥺", thinking: "🤔", love: "🥰",
};

/** A thing on the stage. x is a fraction of the stage width; y lifts it off the ground (fraction of stage height). */
export interface Prop {
  e: string; // an emoji, or "tower" for a stack of blocks
  x: number;
  y?: number;
  s?: number; // size, 1 = normal
  fall?: boolean; // knocked over by the "fall" action
}

export interface Option {
  t: string; // shown on the button
  good: boolean;
  why: string; // said after choosing it
}

export interface Choice {
  ask: string;
  options: Option[];
}

/**
 * One moment of a story. Moods, positions and props carry on to the next beats until they change.
 * act is a space-separated list of one-off animations: hop:hero, angry:pal, breathe:hero, talk:pal2, shake:hero,
 * nod:hero, cry:pal, fall, bump, race, rain, sun, hearts, sparkle, ring, kick.
 */
export interface Beat {
  say: string;
  hero?: Mood | null;
  pal?: Mood | null;
  pal2?: Mood | null;
  hx?: number;
  px?: number;
  p2x?: number;
  props?: Prop[];
  act?: string;
  choice?: Choice;
}

export interface PickQ {
  q: string;
  pic?: string;
  options: string[];
  ok: number;
  why: string;
}

export type Practice =
  | { kind: "breathe"; title: string }
  | { kind: "size"; title: string }
  | { kind: "wait"; title: string }
  | { kind: "pick"; title: string; qs: PickQ[] };

export interface Episode {
  id: string;
  title: string;
  skill: string; // short tag on the menu card
  icon: string;
  pal: string; // animal texture key
  palName: string;
  pal2?: string;
  pal2Name?: string;
  beats: Beat[];
  lesson: string; // the big idea, shown on the last card
  lessonSay: string;
  practice: Practice;
}

export const EPISODES: Episode[] = [
  {
    id: "tower", title: "The Tumbling Tower", skill: "Anger", icon: "🧱", pal: "goat", palName: "Gigi the Goat",
    lesson: "Stop · Breathe · Think · Talk",
    lessonSay: "When you feel angry, remember: Stop. Breathe. Think. Then talk with calm words.",
    beats: [
      { say: "{N} built the tallest block tower ever. Ten blocks high!", hero: "happy", px: 1.25, props: [{ e: "tower", x: 0.5, fall: true }], act: "hop:hero" },
      { say: "Along came Gigi the Goat, skipping and bouncing. Boing, boing!", px: 0.72, pal: "excited", act: "hop:pal" },
      { say: "Oops! Gigi bumped the table and... CRASH! The tower tumbled down.", pal: "surprised", act: "bump fall" },
      { say: "{N}'s face got hot. {His} hands made fists. {N} felt ANGRY! Grrr!", hero: "angry", act: "angry:hero" },
      { say: "Anger is a normal feeling. Everybody feels it sometimes. What we DO with it is what matters." },
      {
        say: "What should {N} do?",
        choice: {
          ask: "What should {N} do?",
          options: [
            { t: "Kick the blocks and yell at Gigi", good: false, why: "Kicking and yelling can hurt, and it won't fix the tower. Let's try a calmer way." },
            { t: "Stop, and take three slow dragon breaths", good: true, why: "Yes! Stopping and breathing helps the angry feeling shrink." },
            { t: "Push Gigi away", good: false, why: "Pushing hurts. Our hands are for helping, not hurting." },
          ],
        },
      },
      { say: "{N} stopped. Breathe in slowly... and blow out like a dragon. In... and out.", hero: "calm", act: "breathe:hero" },
      { say: "Then {N} used calm words. \"Gigi, I feel upset because my tower fell. Please be careful.\"", act: "talk:hero" },
      { say: "Gigi said, \"I'm sorry! It was an accident. Can I help you build it again?\"", pal: "sorry", act: "talk:pal" },
      { say: "Together they built an even taller tower. Working together felt great!", hero: "happy", pal: "happy", hx: 0.36, px: 0.66, props: [{ e: "tower", x: 0.51, s: 1.2 }], act: "hearts sparkle" },
    ],
    practice: { kind: "breathe", title: "Dragon breathing" },
  },
  {
    id: "picnic", title: "The Rainy Picnic", skill: "Staying flexible", icon: "🧺", pal: "bunny", palName: "Benny Bunny",
    lesson: "Little problem? Little reaction!",
    lessonSay: "Ask yourself: is this a big problem or a little problem? Little problems need little reactions, and a Plan B.",
    beats: [
      { say: "Today was picnic day! {N} and Benny Bunny packed sandwiches, strawberries and juice.", hero: "excited", pal: "happy", props: [{ e: "🧺", x: 0.5 }, { e: "🍓", x: 0.57, s: 0.6 }, { e: "☀️", x: 0.82, y: 0.6, s: 0.9 }] },
      { say: "They found the perfect sunny spot. Yum, yum!", act: "hop:pal" },
      { say: "But then... drip, drop... it started to RAIN!", hero: "surprised", pal: "surprised", props: [{ e: "🧺", x: 0.5 }, { e: "🍓", x: 0.57, s: 0.6 }, { e: "☁️", x: 0.5, y: 0.62, s: 1.3 }], act: "rain" },
      { say: "{N} stomped {his} feet. \"This is the WORST day ever! Everything is ruined!\"", hero: "frustrated", act: "shake:hero rain" },
      { say: "Was it really the worst day ever? Let's check the size of the problem.", act: "rain" },
      {
        say: "How should {N} handle the rain?",
        choice: {
          ask: "How should {N} handle the rain?",
          options: [
            { t: "Cry and stomp all afternoon", good: false, why: "Feeling sad is okay, but stomping all day won't stop the rain. Is this a big problem, or a little one?" },
            { t: "Say: \"It's a little problem. Let's make a Plan B!\"", good: true, why: "Great thinking! Rain is a little problem, and little problems need little reactions." },
          ],
        },
      },
      { say: "{N} took a breath and thought. \"What if we have our picnic under the big tree?\"", hero: "thinking", act: "talk:hero rain" },
      { say: "They had a cozy picnic under the leaves, listening to the pitter patter.", hero: "happy", pal: "happy", props: [{ e: "🌳", x: 0.5, y: -0.02, s: 2.2 }, { e: "🧺", x: 0.5 }], act: "hearts rain" },
      { say: "When the rain stopped, a rainbow came out! Plan B turned out to be awesome.", props: [{ e: "🌳", x: 0.5, y: -0.02, s: 2.2 }, { e: "🧺", x: 0.5 }, { e: "🌈", x: 0.5, y: 0.62, s: 1.6 }], act: "sun sparkle" },
    ],
    practice: { kind: "size", title: "Big problem or little problem?" },
  },
  {
    id: "cookies", title: "Wait for It!", skill: "Self-control", icon: "🍪", pal: "cow", palName: "Coco Cow",
    lesson: "First wait, then treat!",
    lessonSay: "Self-control means doing the right thing, even when nobody is watching. First we wait, then we get the treat.",
    beats: [
      { say: "Coco Cow baked warm chocolate chip cookies. Mmm, they smelled SO good!", pal: "happy", hero: "happy", props: [{ e: "🍪", x: 0.5 }, { e: "🍪", x: 0.55, s: 0.8 }, { e: "🍪", x: 0.46, s: 0.7 }] },
      { say: "{N} wanted one right NOW!", hero: "excited", act: "hop:hero" },
      { say: "Coco said, \"They're still too hot. First we eat lunch, then we can have cookies.\"", act: "talk:pal" },
      { say: "Waiting felt sooo hard. {N}'s tummy rumbled. The cookies were right there...", hero: "frustrated", act: "shake:hero" },
      { say: "Coco went to wash the dishes. Nobody was watching.", px: 1.3, pal: null },
      {
        say: "What should {N} do?",
        choice: {
          ask: "What should {N} do?",
          options: [
            { t: "Sneak a cookie while nobody is looking", good: false, why: "Sneaking breaks trust, and hot cookies can burn. Self-control means doing the right thing even when nobody is watching." },
            { t: "Wait, and find something fun to do until lunch", good: true, why: "Yes! Keeping busy makes waiting easier. That's self-control!" },
          ],
        },
      },
      { say: "{N} said, \"First lunch, then cookies.\" {He} drew a picture to help the time go by.", hero: "calm", props: [{ e: "🍪", x: 0.5 }, { e: "🍪", x: 0.55, s: 0.8 }, { e: "🍪", x: 0.46, s: 0.7 }, { e: "🖍️", x: 0.2, s: 0.7 }, { e: "🎨", x: 0.12, s: 0.8 }], act: "talk:hero" },
      { say: "Coco came back and smiled. \"You waited so patiently. I'm proud of you!\"", px: 0.72, pal: "proud", act: "talk:pal" },
      { say: "After lunch, the cookies tasted even sweeter. Waiting was worth it!", hero: "happy", act: "hearts hop:hero" },
    ],
    practice: { kind: "wait", title: "Red light, green light" },
  },
  {
    id: "listen", title: "Whole Body Listening", skill: "Respect", icon: "👂", pal: "sheep", palName: "Shelly Sheep",
    lesson: "Eyes look · Ears listen · Mouth quiet",
    lessonSay: "Show respect with whole body listening: eyes looking, ears listening, mouth quiet, hands still. Then wait for your turn to talk.",
    beats: [
      { say: "Shelly Sheep had big news. \"Guess what? Last night I saw a real shooting star!\"", pal: "excited", hero: "happy", props: [{ e: "⭐", x: 0.72, y: 0.62, s: 0.8 }], act: "talk:pal" },
      { say: "But {N} jumped right in. \"I saw a star too! And the moon! And a rocket! And...\"", hero: "excited", act: "talk:hero" },
      { say: "Shelly stopped talking. Her ears drooped. Nobody was listening to her story.", pal: "sad", props: [], act: "cry:pal" },
      { say: "When we interrupt, our friends can feel like their words don't matter." },
      {
        say: "What would show respect to Shelly?",
        choice: {
          ask: "What would show respect to Shelly?",
          options: [
            { t: "Talk louder than Shelly", good: false, why: "Talking over someone isn't respectful. Everyone deserves a turn." },
            { t: "Say sorry, and listen until Shelly is finished", good: true, why: "Yes! Listening with your whole body shows respect." },
            { t: "Walk away to play", good: false, why: "Walking away while a friend is talking can hurt their feelings." },
          ],
        },
      },
      { say: "{N} said, \"Sorry, Shelly. I interrupted you. Please tell your story.\"", hero: "sorry", act: "talk:hero" },
      { say: "{N} used whole body listening: eyes looking, ears listening, mouth quiet, hands still.", hero: "calm", act: "nod:hero" },
      { say: "Shelly told the whole story about the shooting star. Whoosh! It was amazing!", pal: "happy", props: [{ e: "🌠", x: 0.5, y: 0.62 }], act: "talk:pal sparkle" },
      { say: "Then it was {N}'s turn, and Shelly listened too. Taking turns felt great!", hero: "happy", act: "hearts" },
    ],
    practice: {
      kind: "pick", title: "Respect detective",
      qs: [
        { q: "You want a turn on the swing. What do you say?", pic: "🛝", options: ["Get off! My turn!", "Can I have a turn when you're done, please?", "Push them off"], ok: 1, why: "Asking politely and waiting shows respect." },
        { q: "A grown-up is on the phone and you need help.", pic: "📞", options: ["Yell: Mom! Mom! Mom!", "Pull the phone away", "Wait, or gently say: Excuse me"], ok: 2, why: "Excuse me is a respectful way to get attention." },
        { q: "A friend gives you a present you don't love.", pic: "🎁", options: ["Thank you for thinking of me!", "Yuck, I don't like it.", "Throw it away"], ok: 0, why: "Saying thank you is kind, even if it's not your favourite." },
        { q: "Someone is talking to you.", pic: "🗣️", options: ["Hum loudly", "Look at them and listen", "Look at a screen"], ok: 1, why: "Looking and listening shows you care about what they say." },
      ],
    },
  },
  {
    id: "race", title: "The Big Race", skill: "Being a good sport", icon: "🏁", pal: "bunny", palName: "Benny Bunny",
    lesson: "Win or lose, be a good sport!",
    lessonSay: "Being a good sport means trying your best, saying good game, and having fun, whether you win or lose.",
    beats: [
      { say: "{N} and Benny Bunny had a race to the big flag. Ready, set... GO!", hero: "excited", pal: "excited", hx: 0.12, px: 0.24, props: [{ e: "🏁", x: 0.92, s: 1.2 }] },
      { say: "{N} ran fast. But Benny hopped even faster! Zoom!", act: "race" },
      { say: "Benny got there first. \"I won! I won!\"", pal: "proud", hx: 0.72, px: 0.86, act: "hop:pal" },
      { say: "{N} felt hot and grumpy. Losing didn't feel good at all.", hero: "angry", act: "angry:hero" },
      {
        say: "What should {N} do?",
        choice: {
          ask: "What should {N} do?",
          options: [
            { t: "Shout: \"You cheated! I quit!\"", good: false, why: "Blaming and quitting makes games stop being fun for everyone." },
            { t: "Pout and never play again", good: false, why: "Everyone loses sometimes. If we stop playing, we miss all the fun." },
            { t: "Say: \"Good race, Benny! Can we race again?\"", good: true, why: "That's being a good sport! Friends love playing with a good sport." },
          ],
        },
      },
      { say: "{N} took a deep breath. Losing is okay. It just means more practice.", hero: "calm", act: "breathe:hero" },
      { say: "\"Good race, Benny! You're super fast. Can we go again?\"", hero: "happy", act: "talk:hero" },
      { say: "Benny grinned. \"Thanks! You were fast too. Let's race again!\"", pal: "happy", act: "talk:pal" },
      { say: "They raced again and again, laughing every time. Who won? It didn't matter. They had fun!", hx: 0.4, px: 0.6, act: "hearts hop:hero hop:pal" },
    ],
    practice: {
      kind: "pick", title: "Good sport or not?",
      qs: [
        { q: "You lost a board game. What do you say?", pic: "🎲", options: ["This game is dumb!", "Good game! Let's play again.", "Throw the pieces"], ok: 1, why: "Good game! is what a good sport says." },
        { q: "Your friend wins a prize.", pic: "🏆", options: ["Congratulations! Well done!", "That's not fair!", "Frown and say nothing"], ok: 0, why: "Being happy for friends is kind." },
        { q: "You won the race!", pic: "🥇", options: ["Ha ha, you're so slow!", "Brag all day long", "Good race! You did great too."], ok: 2, why: "Good winners are kind winners." },
      ],
    },
  },
  {
    id: "sorry", title: "Oops, I'm Sorry", skill: "Honesty", icon: "🪴", pal: "duck", palName: "Dot the Duck",
    lesson: "Say what you did · Say sorry · Help fix it",
    lessonSay: "A real sorry has three steps: say what you did, say sorry, and help make it better. Telling the truth is brave.",
    beats: [
      { say: "{N} was kicking a ball near Dot the Duck's garden. Kick, kick, kick!", hero: "happy", px: 1.3, props: [{ e: "⚽", x: 0.42, s: 0.7 }, { e: "🪴", x: 0.78, fall: true }], act: "hop:hero" },
      { say: "Oh no! The ball flew and knocked over Dot's flower pot. CRACK!", hero: "surprised", act: "kick fall" },
      { say: "Nobody saw. {N}'s tummy felt funny and fluttery.", hero: "worried" },
      { say: "Dot waddled over. \"My flowers! Who did this?\"", px: 0.66, pal: "sad", act: "cry:pal" },
      {
        say: "What should {N} do?",
        choice: {
          ask: "What should {N} do?",
          options: [
            { t: "Say: \"It wasn't me!\"", good: false, why: "A fib might seem easier, but it breaks trust. The truth is braver." },
            { t: "Tell the truth and say sorry", good: true, why: "That's brave and honest! Telling the truth builds trust." },
            { t: "Say: \"The wind did it!\"", good: false, why: "Blaming something else isn't honest. We can own our mistakes." },
          ],
        },
      },
      { say: "\"Dot, I kicked my ball and broke your pot. I'm really sorry.\"", hero: "sorry", act: "talk:hero" },
      { say: "\"Can I help you plant your flowers again?\"", hero: "calm", act: "talk:hero" },
      { say: "Together they planted the flowers in a brand new pot.", pal: "happy", hero: "happy", props: [{ e: "🌷", x: 0.44, s: 0.7 }, { e: "🪴", x: 0.52 }, { e: "🌼", x: 0.6, s: 0.7 }], act: "sparkle" },
      { say: "Dot said, \"Thank you for telling the truth. You're a good friend!\"", pal: "love", act: "hearts talk:pal" },
    ],
    practice: {
      kind: "pick", title: "Honest choices",
      qs: [
        { q: "You spilled juice on the floor.", pic: "🧃", options: ["Hide it under a towel", "Tell a grown-up and help clean it up", "Blame the cat"], ok: 1, why: "Telling the truth and helping fix it is the honest choice." },
        { q: "Which one is a real sorry?", pic: "💬", options: ["Sorry... (rolls eyes)", "Sorry, but it was your fault.", "I'm sorry I took your crayon. Here it is."], ok: 2, why: "A real sorry says what you did and makes it better." },
        { q: "You find a toy that isn't yours.", pic: "🧸", options: ["Give it back to its owner or a grown-up", "Keep it secretly", "Hide it in your bag"], ok: 0, why: "Giving it back is honest." },
      ],
    },
  },
  {
    id: "laces", title: "Tricky Shoelaces", skill: "Never give up", icon: "👟", pal: "frog", palName: "Finn the Frog",
    lesson: "I can't do it... YET!",
    lessonSay: "When something is hard, say: I can't do it yet! Mistakes help your brain grow. Keep practising.",
    beats: [
      { say: "{N} wanted to tie {his} shoelaces all by {self}.", hero: "thinking", px: 1.3, props: [{ e: "👟", x: 0.47, s: 0.8 }] },
      { say: "Loop, swoop, pull... the laces flopped. Again! Flop! Again! Flop!", hero: "frustrated", act: "shake:hero" },
      { say: "\"I can't do it! I'm never going to learn!\" {N} wanted to throw the shoe.", hero: "angry", act: "angry:hero" },
      { say: "Finn the Frog hopped over. \"Ribbit! Tying is tricky. It took me lots of tries too.\"", px: 0.7, pal: "happy", act: "hop:pal" },
      {
        say: "What should {N} do?",
        choice: {
          ask: "What should {N} do?",
          options: [
            { t: "Throw the shoe and give up", good: false, why: "If we give up, we never get to learn. Let's try a growth mindset." },
            { t: "Say: \"I'm just bad at this.\"", good: false, why: "Nobody is bad at things forever. We are still learning!" },
            { t: "Say: \"I can't do it YET\" and try again slowly", good: true, why: "Yes! The word YET is magic. Practice helps your brain grow." },
          ],
        },
      },
      { say: "{N} took a breath. \"I can't do it... yet!\"", hero: "calm", act: "breathe:hero" },
      { say: "Finn showed a trick. \"Make bunny ears, cross them, and tuck one under.\"", act: "talk:pal" },
      { say: "{N} tried once. Flop. Twice. Wobble. Three times...", hero: "thinking", act: "nod:hero" },
      { say: "TA-DA! A perfect bow! {N} did it!", hero: "proud", act: "hop:hero sparkle" },
      { say: "\"You never gave up!\" said Finn. {N} felt proud and strong.", pal: "love", act: "hearts" },
    ],
    practice: {
      kind: "pick", title: "Growth thoughts",
      qs: [
        { q: "Change the thought: \"I can't do it.\"", pic: "💭", options: ["I can't do it YET.", "I give up.", "It's too hard forever."], ok: 0, why: "Adding YET means you're still learning." },
        { q: "Change the thought: \"I made a mistake.\"", pic: "✏️", options: ["I'm terrible.", "Mistakes help me learn!", "I'll never try again."], ok: 1, why: "Every mistake teaches your brain something." },
        { q: "Change the thought: \"This is too hard.\"", pic: "🧩", options: ["I'll quit.", "Someone else should do it.", "I'll try another way, or ask for help."], ok: 2, why: "Trying another way or asking for help is smart." },
      ],
    },
  },
  {
    id: "friend", title: "The New Friend", skill: "Kindness", icon: "🤝", pal: "duck", palName: "Dot the Duck", pal2: "chicken", pal2Name: "Chip the Chicken",
    lesson: "Notice feelings · Invite others in",
    lessonSay: "Kind friends notice how others feel and invite them in. Kindness makes everyone feel braver.",
    beats: [
      { say: "{N} and Dot the Duck were playing ball in the meadow.", hero: "happy", pal: "happy", hx: 0.22, px: 0.46, p2x: 0.86, props: [{ e: "⚽", x: 0.34, s: 0.7 }], act: "hop:pal" },
      { say: "Over by the fence sat Chip the Chicken, who had just moved to the meadow.", pal2: "lonely" },
      { say: "Chip was all alone, with no one to play with. How do you think Chip felt?", act: "cry:pal2" },
      { say: "Dot whispered, \"Let's not ask Chip. We don't even know him.\"", pal: "thinking", act: "talk:pal" },
      {
        say: "What should {N} do?",
        choice: {
          ask: "What should {N} do?",
          options: [
            { t: "Keep playing and ignore Chip", good: false, why: "Being left out feels lonely. We can notice when someone is alone." },
            { t: "Walk over and ask: \"Want to play with us?\"", good: true, why: "So kind! Inviting someone in can make their whole day." },
            { t: "Laugh at Chip", good: false, why: "Laughing at someone hurts. Kind words help." },
          ],
        },
      },
      { say: "{N} walked over. \"Hi Chip! I'm {N}. Do you want to play ball with us?\"", hx: 0.68, act: "talk:hero" },
      { say: "Chip's eyes lit up. \"Yes, please!\"", pal2: "excited", act: "hop:pal2" },
      { say: "Dot said, \"Sorry, Chip. I should have asked you too.\"", pal: "sorry", px: 0.42, act: "talk:pal" },
      { say: "Now there were three friends playing. The more, the merrier!", hero: "happy", pal: "happy", pal2: "happy", hx: 0.56, act: "hearts hop:pal2" },
    ],
    practice: {
      kind: "pick", title: "Feelings detective",
      qs: [
        { q: "Max's ice cream fell on the ground. How does Max feel?", pic: "🍦", options: ["Happy", "Sad", "Sleepy"], ok: 1, why: "Max feels sad. A kind friend might share or give a hug." },
        { q: "Sara just got a new puppy! How does Sara feel?", pic: "🐶", options: ["Excited", "Angry", "Bored"], ok: 0, why: "Sara is excited! We can be happy with her." },
        { q: "Someone took Leo's toy without asking. How does Leo feel?", pic: "🚗", options: ["Proud", "Silly", "Frustrated"], ok: 2, why: "Leo feels frustrated. Asking first is respectful." },
        { q: "Mia is starting at a new school. How might Mia feel?", pic: "🏫", options: ["Nervous", "Grumpy", "Sleepy"], ok: 0, why: "New things can feel scary. A friendly hello helps." },
      ],
    },
  },
  {
    id: "screen", title: "Screen Time Stop", skill: "Self-discipline", icon: "📱", pal: "cow", palName: "Coco Cow",
    lesson: "Be the boss of your brain!",
    lessonSay: "Be the boss of your brain. When the timer rings, take a breath, stop, and choose something new.",
    beats: [
      { say: "{N} was playing a fun game on the tablet. Beep, boop, level up!", hero: "excited", props: [{ e: "📱", x: 0.42, y: 0.18, s: 0.7 }] },
      { say: "Brrring! The timer rang. Screen time was over.", pal: "calm", props: [{ e: "📱", x: 0.42, y: 0.18, s: 0.7 }, { e: "⏰", x: 0.55, y: 0.35, s: 0.8 }], act: "ring" },
      { say: "Coco Cow said, \"Time's up! Let's turn it off and play outside.\"", act: "talk:pal" },
      { say: "\"Nooo! Just five more minutes! Pleeease!\" {N} didn't want to stop.", hero: "frustrated", act: "shake:hero" },
      {
        say: "What should {N} do?",
        choice: {
          ask: "What should {N} do?",
          options: [
            { t: "Whine, beg, and hide the tablet", good: false, why: "Hiding and begging makes it harder for grown-ups to trust us. You can be the boss of your brain!" },
            { t: "Take a breath, turn it off, and say \"Okay\"", good: true, why: "Wow, that's real self-discipline! Stopping when it's hard is a superpower." },
          ],
        },
      },
      { say: "{N} took a big breath and pressed the off button. Click.", hero: "calm", props: [], act: "breathe:hero" },
      { say: "\"What should I do now?\" A kite! A ball! So many choices!", hero: "thinking", props: [{ e: "🪁", x: 0.56, y: 0.45 }, { e: "⚽", x: 0.18, s: 0.7 }] },
      { say: "{N} flew the kite high in the sky. Coco cheered, \"You stopped so well. I'm proud of you!\"", hero: "happy", pal: "proud", props: [{ e: "🪁", x: 0.4, y: 0.75 }, { e: "⚽", x: 0.18, s: 0.7 }], act: "hop:hero" },
      { say: "Screens are fun. But so is the big world outside!", act: "hearts sparkle" },
    ],
    practice: {
      kind: "pick", title: "Boss of my brain",
      qs: [
        { q: "The timer rings during your game. You...", pic: "⏰", options: ["Say okay, and stop", "Scream and cry", "Pretend you didn't hear"], ok: 0, why: "Stopping when the timer rings is self-discipline." },
        { q: "You really want your friend's snack.", pic: "🍎", options: ["Grab it", "Ask nicely, and be okay with no", "Cry until they give it"], ok: 1, why: "Asking, and accepting the answer, is self-control." },
        { q: "It's bedtime, but you're not tired.", pic: "🛏️", options: ["Run around the house", "Yell: No!", "Get in bed and read a quiet book"], ok: 2, why: "Quiet time helps your body get ready for sleep." },
      ],
    },
  },
  {
    id: "swim", title: "Brave First Swim", skill: "Worry & courage", icon: "🏊", pal: "duck", palName: "Dot the Duck",
    lesson: "Breathe · Say \"I can try!\" · One small step",
    lessonSay: "When you feel worried, breathe slowly, say I can try, and take one small step. Brave means trying, even when you feel scared.",
    beats: [
      { say: "Today was {N}'s first swimming lesson at the pond. {His} tummy felt full of butterflies.", hero: "worried", px: 1.3, props: [{ e: "🌊", x: 0.74, s: 1.6 }, { e: "🦋", x: 0.3, y: 0.55, s: 0.6 }] },
      { say: "\"What if I sink? What if the water's too cold?\" Worry thoughts went round and round.", hero: "scared", act: "shake:hero" },
      { say: "Dot the Duck paddled over. \"Feeling worried is normal when something is new.\"", px: 0.72, pal: "calm", act: "talk:pal" },
      {
        say: "What could help {N}?",
        choice: {
          ask: "What could help {N}?",
          options: [
            { t: "Run home and never try", good: false, why: "Running away keeps the worry big. Small brave steps make it smaller." },
            { t: "Breathe slowly and take one small step", good: true, why: "Yes! One small step at a time is how bravery grows." },
          ],
        },
      },
      { say: "{N} took slow breaths. In through the nose... out through the mouth.", hero: "calm", act: "breathe:hero" },
      { say: "{N} said, \"I can try!\" and dipped one toe in. Cold... but okay!", hx: 0.5, act: "talk:hero" },
      { say: "Then a foot. Then {his} legs. Soon {N} was splashing and kicking!", hero: "proud", hx: 0.6, act: "hop:hero sparkle" },
      { say: "\"You were so brave!\" quacked Dot. Brave doesn't mean not scared. It means trying anyway!", pal: "love", act: "hearts" },
    ],
    practice: { kind: "breathe", title: "Calm balloon breathing" },
  },
];

/** "Big problem or little problem?" cards. */
export const SIZE_ITEMS: { t: string; pic: string; big: boolean }[] = [
  { t: "You spilled your juice", pic: "🧃", big: false },
  { t: "You lost a game", pic: "🎲", big: false },
  { t: "Your crayon broke", pic: "🖍️", big: false },
  { t: "It rained on picnic day", pic: "🌧️", big: false },
  { t: "You got the wrong colour cup", pic: "🥤", big: false },
  { t: "Your shoelace came undone", pic: "👟", big: false },
  { t: "Your tower fell down", pic: "🧱", big: false },
  { t: "A friend fell and is badly hurt", pic: "🤕", big: true },
  { t: "You smell smoke in the house", pic: "🔥", big: true },
  { t: "You can't find your grown-up in a store", pic: "🏬", big: true },
];

/** Magic Meadow helping quests for big explorers: an animal shows a feeling, and you choose how to help. */
export interface FeelQuest {
  animal: string;
  mood: Mood;
  feeling: string;
  why: string;
  options: Option[];
  thanks: string;
}

export const FEEL_QUESTS: FeelQuest[] = [
  {
    animal: "goat", mood: "sad", feeling: "sad", why: "lost its favourite ball",
    options: [
      { t: "Laugh at the goat", good: false, why: "Laughing when someone is sad can hurt their feelings." },
      { t: "Ask: \"Are you okay? Can I help you look?\"", good: true, why: "Checking on a sad friend is so kind." },
      { t: "Walk away", good: false, why: "When a friend is sad, we can check on them." },
    ],
    thanks: "Thank you for helping me! I feel much better now.",
  },
  {
    animal: "cow", mood: "worried", feeling: "worried", why: "is worried about the thunder",
    options: [
      { t: "Say: \"Let's take slow breaths together.\"", good: true, why: "Slow breaths together help worries shrink." },
      { t: "Shout: \"Boo!\"", good: false, why: "Scaring a worried friend makes it worse." },
      { t: "Say: \"Don't be a baby.\"", good: false, why: "Everyone feels worried sometimes. Kind words help more." },
    ],
    thanks: "Thanks for staying with me. I feel calmer now.",
  },
  {
    animal: "chicken", mood: "frustrated", feeling: "frustrated", why: "can't reach the seeds",
    options: [
      { t: "Say: \"You're too slow!\"", good: false, why: "Teasing makes frustration bigger." },
      { t: "Eat the seeds yourself", good: false, why: "That isn't fair. We can help instead." },
      { t: "Say: \"Keep trying! Do you want some help?\"", good: true, why: "Cheering a friend on and offering help is kind." },
    ],
    thanks: "We did it together! Thank you, friend.",
  },
  {
    animal: "sheep", mood: "lonely", feeling: "lonely", why: "has nobody to play with",
    options: [
      { t: "Ask: \"Do you want to play with me?\"", good: true, why: "Inviting someone in can make their whole day!" },
      { t: "Pretend you didn't see", good: false, why: "Being left out feels lonely. We can notice and include others." },
      { t: "Say: \"Go away.\"", good: false, why: "Unkind words hurt. Let's include our friend." },
    ],
    thanks: "Yay! I love playing with you!",
  },
  {
    animal: "duck", mood: "angry", feeling: "angry", why: "got splashed by a big wave",
    options: [
      { t: "Say: \"Splash back even harder!\"", good: false, why: "Getting even makes everyone more upset." },
      { t: "Say: \"Let's stop, breathe, then talk about it.\"", good: true, why: "Stop, breathe, think, talk. That's how we calm angry feelings." },
      { t: "Laugh and splash too", good: false, why: "Laughing at an angry friend can make it worse." },
    ],
    thanks: "Phew. I'm not angry any more. Thanks for helping me calm down.",
  },
  {
    animal: "bunny", mood: "scared", feeling: "scared", why: "is scared to try the big hop",
    options: [
      { t: "Say: \"You'll never do it.\"", good: false, why: "Unkind words make fears bigger." },
      { t: "Say: \"You can do it! Let's try one small hop together.\"", good: true, why: "Encouraging a friend helps them feel brave." },
      { t: "Push the bunny", good: false, why: "Pushing isn't safe. Kind words help more." },
    ],
    thanks: "I did it! Thanks for believing in me!",
  },
  {
    animal: "frog", mood: "sad", feeling: "embarrassed", why: "slipped off a lily pad and someone laughed",
    options: [
      { t: "Laugh too", good: false, why: "Laughing at someone's mistake hurts their feelings." },
      { t: "Say: \"Everyone slips sometimes. Are you okay?\"", good: true, why: "Kind words help when someone feels embarrassed." },
      { t: "Tell everyone what happened", good: false, why: "Spreading it around makes a friend feel worse." },
    ],
    thanks: "Thanks. That made me feel so much better!",
  },
];

/** Fill in the player's name and pronouns. */
export function fill(text: string, name: string, kind: "boy" | "girl" = "boy") {
  const g = kind === "girl";
  const n = name || "Explorer";
  const map: Record<string, string> = {
    N: n, he: g ? "she" : "he", He: g ? "She" : "He", his: g ? "her" : "his", His: g ? "Her" : "His", him: g ? "her" : "him", self: g ? "herself" : "himself",
  };
  return text.replace(/\{(N|he|He|his|His|him|self)\}/g, (_, k: string) => map[k]);
}
