/**
 * Avianaa life-skill cartoons: the scripts.
 *
 * Each cartoon is a list of beats. A beat sets the scene (background, camera, where the
 * characters stand, what they are doing, props, a step card, effects) and then plays its
 * lines one after another. Anything a beat leaves out carries over from the beat before.
 *
 * Characters (all made up): Sagana (she/her), Sam (he/him), Quizzy the robot, Mom, Dad, Grandpa,
 * Auntie, Ms. Rivera the teacher, a store helper, a grown-up at the park, and kids Leo, Maya and Max.
 * One video for each Superpower Academy power; the id is the power id.
 * Positions: the stage is 1280 x 720; x is where a character stands, feet on the floor.
 */

export const VOICES = {
  narrator: { voice: "af_heart", speed: 0.92 },
  sagana: { voice: "af_bella", speed: 0.98, pitch: 1.1 },
  sam: { voice: "am_puck", speed: 1.0, pitch: 1.14 },
  quizzy: { voice: "bm_fable", speed: 0.98 },
  mom: { voice: "af_kore", speed: 0.95 },
  dad: { voice: "am_michael", speed: 0.95 },
  grandpa: { voice: "bm_george", speed: 0.9 },
  teacher: { voice: "bf_emma", speed: 0.95 },
  auntie: { voice: "af_sarah", speed: 0.98 },
  helper: { voice: "am_eric", speed: 0.95 },
  stranger: { voice: "am_adam", speed: 0.98 },
  leo: { voice: "am_echo", speed: 1.0, pitch: 1.12 },
  maya: { voice: "af_sky", speed: 1.0, pitch: 1.1 },
  max: { voice: "am_liam", speed: 1.0, pitch: 1.12 },
};

import { POWERS_A } from "./powers-a.mjs";
import { POWERS_B } from "./powers-b.mjs";

const LIFE = [
  {
    id: "clean-hands",
    title: "Clean Hands, Happy Hands",
    beats: [
      { bg: "park", cam: [1.05, 640, 380], cast: { sam: { x: 470, face: 1, mood: "happy", pose: "dig", muddy: true }, sagana: { x: 900, face: -1, mood: "happy" } }, props: { sandbox: { x: 470 }, snack: { x: 900 } },
        lines: [{ who: "narrator", text: "Sam has been digging in the garden all morning." }, { who: "sam", text: "Look, Sagana! I found a wiggly worm! Now let's eat our snack!", pose: "handsUp" }] },
      { cast: { sam: { x: 760, pose: "show" }, sagana: { x: 960, pose: "stop", mood: "surprised" } }, cam: [1.35, 860, 360],
        lines: [{ who: "sagana", text: "Wait, Sam! Your hands are covered in mud!" }] },
      { cast: { quizzy: { x: 1120, mood: "happy", pose: "wave" } }, fx: { kind: "germs", on: "sam" }, cam: [1.2, 900, 370],
        lines: [{ who: "quizzy", text: "And tiny germs you can't even see! Germs can make you sick if they get into your mouth." }, { who: "sam", text: "Eww! Get them off!", mood: "surprised" }] },
      { bg: "bathroom", cam: [1.1, 680, 380], props: { sandbox: false, snack: false, sink: { x: 860, water: true } }, fx: null,
        cast: { sam: { x: 735, face: 1, pose: "reach", mood: "happy", muddy: true }, sagana: { x: 430, face: 1, pose: "stand" }, quizzy: { x: 1080, face: -1, pose: "point" } },
        card: "Step 1: Wet your hands",
        lines: [{ who: "quizzy", text: "Let's wash them the champion way. Step one: wet your hands with clean water." }] },
      { card: "Step 2: Add soap", props: { sink: { x: 860, water: false, soap: true } }, cast: { sam: { pose: "reach" } },
        lines: [{ who: "quizzy", text: "Step two: add soap." }, { who: "sam", text: "One squirt is enough!", pose: "handsUp" }] },
      { poster: true, card: "Step 3: Scrub for 20 seconds", cam: [1.45, 760, 380], cast: { sam: { pose: "scrub", mood: "happy" } }, fx: { kind: "bubbles", on: "sam" },
        lines: [{ who: "quizzy", text: "Step three: scrub for twenty seconds. Palms, backs, between your fingers, thumbs and nails!" }, { who: "sagana", text: "Sing Happy Birthday two times. That's about twenty seconds!" }], hold: 2.5 },
      { card: "Step 4: Rinse", props: { sink: { x: 860, water: true, soap: false } }, cast: { sam: { pose: "reach" } }, fx: null, cam: [1.2, 720, 380],
        lines: [{ who: "quizzy", text: "Step four: rinse all the bubbles away." }] },
      { card: "Step 5: Dry with a clean towel", props: { sink: { x: 860, water: false } }, cast: { sam: { pose: "dry", muddy: false } },
        lines: [{ who: "quizzy", text: "Step five: dry your hands with a clean towel." }] },
      { card: null, cast: { sam: { pose: "handsUp", mood: "happy", muddy: false } }, fx: { kind: "sparkles", on: "sam" }, cam: [1.1, 680, 380],
        lines: [{ who: "sam", text: "Squeaky clean! Bye-bye, germs!" }] },
      { card: "Wash before eating, after the toilet and after playing outside", fx: null, cast: { sagana: { pose: "point" } },
        lines: [{ who: "narrator", text: "Wash your hands before you eat, after you use the toilet, and after you play outside." }] },
      { bg: "park", card: null, props: { sink: false, snack: { x: 700 } }, cam: [1.1, 680, 380],
        cast: { sam: { x: 560, face: 1, pose: "eat", mood: "happy" }, sagana: { x: 830, face: -1, pose: "eat", mood: "happy" }, quizzy: { x: 1060, face: -1, pose: "cheer" } }, fx: { kind: "hearts", on: "quizzy" },
        lines: [{ who: "quizzy", text: "Clean hands, happy hands!" }], hold: 1.2 },
    ],
  },
  {
    id: "stop-look-listen",
    title: "Stop, Look, Listen",
    beats: [
      { bg: "street", cam: [1.05, 560, 380], cast: { mom: { from: -160, x: 180, face: 1, pose: "walk", mood: "happy", hand: "sagana" }, sagana: { from: 10, x: 350, face: 1, pose: "walk", mood: "happy" } },
        lines: [{ who: "narrator", text: "Sagana and her mom are walking to the park." }] },
      { cast: { mom: { x: 300, hand: null }, sagana: { x: 500, pose: "point", mood: "excited" } },
        lines: [{ who: "sagana", text: "The park is right across the road! Can I run?" }] },
      { cam: [1.3, 460, 370], cast: { mom: { pose: "talk", mood: "calm" }, sagana: { pose: "stand", mood: "happy", face: -1 } }, card: "Cross at a safe place",
        lines: [{ who: "mom", text: "Never run into the road. Let's cross the safe way. First, we find a safe place to cross, like this crossing." }] },
      { card: "1. Stop at the edge", cast: { sagana: { x: 560, pose: "stop", face: 1 }, mom: { x: 370 } }, cam: [1.3, 500, 370],
        lines: [{ who: "mom", text: "Stop at the edge of the sidewalk." }, { who: "sagana", text: "Stopping!" }] },
      { card: "2. Look both ways", props: { car: { at: 2.6, dur: 4.2, color: "#E2459A" } }, cast: { sagana: { pose: "lookLeft" } }, cam: [1.1, 640, 380],
        lines: [{ who: "mom", text: "Now look both ways. Left, right, and check again." }, { who: "sagana", text: "A car is coming!", pose: "point", mood: "surprised" }] },
      { props: { car: false }, cast: { sagana: { pose: "stand", mood: "happy" }, mom: { pose: "thumbs" } },
        lines: [{ who: "mom", text: "Good spotting! We wait until it goes by." }] },
      { card: "3. Listen", cast: { sagana: { pose: "listen", mood: "calm" }, mom: { pose: "stand" } }, cam: [1.35, 560, 360],
        lines: [{ who: "mom", text: "Listen too. Sometimes you can hear a car before you can see it." }], hold: 1.2 },
      { cast: { sagana: { pose: "lookRight", mood: "happy" } },
        lines: [{ who: "sagana", text: "No cars, and no car sounds. It's clear!" }] },
      { poster: true, card: "4. Walk straight across. Keep looking.", cam: [1.0, 640, 380], cast: { mom: { x: 830, pose: "walk", hand: "sagana" }, sagana: { x: 1000, pose: "walk" } },
        lines: [{ who: "mom", text: "Now hold my hand, and walk straight across. Keep looking and listening as you go." }] },
      { card: null, cast: { mom: { x: 930, pose: "stand", hand: null }, sagana: { x: 1100, face: -1, pose: "cheer", mood: "happy" }, quizzy: { x: 1300, face: -1, pose: "wave", mood: "happy" } }, cam: [1.1, 1000, 380],
        lines: [{ who: "quizzy", text: "Stop, look, listen, and always cross with a grown-up. Great job, Sagana!" }], hold: 1 },
    ],
  },
  {
    id: "saving-superstar",
    title: "Save, Spend, Share",
    beats: [
      { bg: "kitchen", cam: [1.1, 640, 380], props: { coins: { x: 600, n: 6 } }, cast: { sagana: { x: 470, face: 1, pose: "handsUp", mood: "excited" } },
        lines: [{ who: "narrator", text: "Sagana helped in the garden all week, and she earned six shiny coins." }, { who: "sagana", text: "Six coins! I'm going to spend them all on candy!" }] },
      { cast: { quizzy: { x: 1050, face: -1, pose: "wave", mood: "happy" }, sagana: { pose: "stand", mood: "happy" } }, props: { jars: { x: 790, save: 0, spend: 0, share: 0 } },
        lines: [{ who: "quizzy", text: "That's one choice! Or you could try the three jars: Save, Spend, and Share." }] },
      { cam: [1.4, 760, 360], fx: { kind: "think", on: "sagana", item: "kite" }, cast: { sagana: { pose: "think" }, quizzy: { pose: "point" } },
        lines: [{ who: "quizzy", text: "The Save jar is for something big you really want." }, { who: "sagana", text: "Like the rainbow kite at the toy shop!", mood: "excited" }] },
      { fx: null, cast: { sagana: { pose: "stand" } },
        lines: [{ who: "quizzy", text: "The Spend jar is for little treats now. And the Share jar is for helping others." }] },
      { cam: [1.3, 700, 370], cast: { sagana: { x: 620, pose: "drop" } }, props: { coins: { x: 600, n: 0 }, jars: { x: 790, save: 2, spend: 2, share: 2 } },
        lines: [{ who: "sagana", text: "Two coins to save. Two coins to spend. And two coins to share!" }] },
      { card: "Week 2 · Week 3 · Week 4", props: { jars: { x: 790, save: 8, spend: 2, share: 4 } }, cam: [1.1, 700, 380], cast: { sagana: { pose: "cheer", mood: "happy" } },
        lines: [{ who: "narrator", text: "Every week, Sagana adds more coins to her Save jar. It fills up, little by little." }], hold: 1 },
      { bg: "shop", card: null, props: { coins: false, jars: false, kite: { x: 860, state: "shop" } }, cast: { sagana: { x: 560, face: 1, pose: "show", mood: "excited" }, quizzy: { x: 300, face: 1, pose: "stand" } }, cam: [1.15, 640, 380],
        lines: [{ who: "sagana", text: "I saved enough! One rainbow kite, please!" }] },
      { poster: true, bg: "park", props: { kite: { x: 700, state: "fly" } }, cast: { sagana: { x: 600, face: 1, pose: "kite", mood: "happy" }, sam: { x: 900, face: -1, pose: "stand", mood: "surprised" }, quizzy: { x: 1110, face: -1, pose: "stand" } }, cam: [1.0, 640, 360],
        lines: [{ who: "sam", text: "Wow! You bought that kite all by yourself?" }, { who: "sagana", text: "I saved for it! And my Share jar helped buy food for the animal shelter." }] },
      { fx: { kind: "hearts", on: "quizzy" }, cast: { sam: { pose: "cheer", mood: "happy" }, quizzy: { pose: "cheer", mood: "happy" } },
        lines: [{ who: "quizzy", text: "Save a little, spend a little, share a little. That's money smart!" }], hold: 1.2 },
    ],
  },
  {
    id: "say-sorry",
    title: "How to Say Sorry",
    beats: [
      { bg: "playroom", cam: [1.15, 640, 390], props: { table: { x: 640, drawing: "rocket", cup: true } }, cast: { sam: { x: 470, face: 1, pose: "draw", mood: "happy" } },
        lines: [{ who: "narrator", text: "Sam spent the whole afternoon drawing a rocket." }, { who: "sam", text: "Done! It's my best drawing ever!", pose: "handsUp" }] },
      { cast: { sagana: { from: 1450, x: 960, face: -1, pose: "walk" } }, cam: [1.0, 640, 380],
        lines: [{ who: "narrator", text: "Then Sagana came running in." }] },
      { cast: { sagana: { x: 830, pose: "oops", mood: "surprised" }, sam: { pose: "stand", mood: "sad" } }, props: { table: { x: 640, drawing: "spilled", cup: false } }, cam: [1.35, 640, 380],
        lines: [{ who: "sam", text: "Hey! My drawing! It's all wet!" }] },
      { cast: { sagana: { pose: "crossed", mood: "grumpy" } },
        lines: [{ who: "sagana", text: "It wasn't my fault! The table was in the way!" }, { who: "narrator", text: "Hmm. Did that help Sam feel better?" }] },
      { cast: { quizzy: { x: 1090, face: -1, pose: "wave", mood: "calm" }, sagana: { pose: "stand", mood: "worried" } }, cam: [1.1, 760, 380],
        lines: [{ who: "quizzy", text: "Accidents happen to everyone. But a real sorry can fix a friendship. It has four steps." }] },
      { card: "1. Look at how your friend feels", cam: [1.3, 720, 370], cast: { sagana: { pose: "stand", mood: "worried" } },
        lines: [{ who: "quizzy", text: "One: stop, and look at how your friend feels." }, { who: "sagana", text: "Sam looks really sad." }] },
      { card: "2. Say what you did",
        lines: [{ who: "quizzy", text: "Two: say what you did." }, { who: "sagana", text: "I bumped the table, and juice spilled on your drawing.", pose: "talk" }] },
      { card: "3. Say sorry, and mean it",
        lines: [{ who: "quizzy", text: "Three: say sorry, and mean it." }, { who: "sagana", text: "I'm really sorry, Sam.", pose: "sorry" }] },
      { card: "4. Make it right",
        cast: { sam: { mood: "happy" } },
        lines: [{ who: "quizzy", text: "Four: make it right." }, { who: "sagana", text: "Can I help you draw a new one? I'll get fresh paper!", pose: "show", mood: "happy" }] },
      { poster: true, card: null, props: { table: { x: 640, drawing: "two", cup: false } }, cast: { sam: { pose: "draw", mood: "happy" }, sagana: { x: 800, face: -1, pose: "draw", mood: "happy" } }, fx: { kind: "hearts", on: "sam" }, cam: [1.15, 640, 390],
        lines: [{ who: "sam", text: "Okay! Let's draw two rockets this time!" }, { who: "narrator", text: "Look, say what you did, say sorry, and make it right." }], hold: 1 },
    ],
  },
  {
    id: "brush-champ",
    title: "Brush Like a Champ",
    beats: [
      { bg: "bedroom", night: true, cam: [1.1, 640, 380], cast: { sam: { x: 560, face: 1, pose: "yawn", mood: "sleepy", pajamas: true } },
        lines: [{ who: "narrator", text: "It's bedtime, and Sam is very, very sleepy." }, { who: "sam", text: "Can I skip brushing tonight? Just once?" }] },
      { props: { tooth: { x: 900, germs: true } }, cast: { quizzy: { x: 1120, face: -1, pose: "point", mood: "happy" } }, cam: [1.15, 800, 380],
        lines: [{ who: "quizzy", text: "Sugar bugs love a night off! Food left on your teeth turns into sticky plaque, and plaque can make holes called cavities." }, { who: "sam", text: "Holes in my teeth? No thank you!", mood: "surprised" }] },
      { bg: "bathroom", props: { tooth: false, sink: { x: 860, water: false } }, cast: { sam: { x: 735, face: 1, pose: "hold", mood: "happy", item: "brush" }, mom: { x: 430, face: 1, pose: "talk", mood: "happy" }, quizzy: { x: 1090, face: -1, pose: "stand" } },
        card: "1. A pea-sized blob of toothpaste", cam: [1.1, 680, 380],
        lines: [{ who: "mom", text: "Let's brush like a champ. A blob of toothpaste the size of a pea is all you need." }] },
      { poster: true, card: "2. Small circles on every tooth", cam: [1.45, 720, 330], cast: { sam: { pose: "brush" } }, fx: { kind: "foam", on: "sam" },
        lines: [{ who: "mom", text: "Brush in small circles on every tooth. The outsides, the insides, and the chewing tops." }] },
      { card: "Brush for 2 minutes", props: { timer: { x: 1020, secs: 120 } }, cam: [1.15, 760, 360],
        lines: [{ who: "quizzy", text: "Brush for two whole minutes. That's about as long as your favorite song!" }], hold: 2 },
      { card: "3. Brush your tongue, then spit", props: { timer: false }, fx: null, cast: { sam: { pose: "spit" } },
        lines: [{ who: "mom", text: "Brush your tongue gently too. Then spit out the foam." }] },
      { card: null, fx: { kind: "sparkles", on: "sam" }, cast: { sam: { pose: "grin", mood: "happy", item: null } }, cam: [1.4, 690, 330],
        lines: [{ who: "sam", text: "My teeth feel smooth and shiny!" }, { who: "narrator", text: "Brush every morning, and every night before bed." }] },
      { bg: "bedroom", night: true, props: { sink: false, bed: { x: 640, sam: true } }, fx: null, cast: { sam: { hide: true }, mom: { hide: true }, quizzy: { x: 960, face: -1, pose: "wave", mood: "happy" } }, cam: [1.3, 680, 470],
        lines: [{ who: "sam", text: "Goodnight, sugar bugs!" }, { who: "quizzy", text: "Goodnight, champ!" }], hold: 1.5 },
    ],
  },
];

// Played in this order on the site's Superpower Academy.
export const CARTOONS = [...LIFE, ...POWERS_A, ...POWERS_B];
