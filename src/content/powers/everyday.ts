import type { PowerData } from "./types";

/** Everyday powers: healthy habits, crossing the road and a real sorry. */
export const EVERYDAY_POWERS: PowerData[] = [
  {
    id: "clean-hands", realm: "health", title: "Clean Hands, Happy Hands", badge: "Germ Buster",
    bigQuestion: "How do I wash away germs I can't even see?", blurb: "Five steps and a 20-second scrub.", minutes: 4,
    learned: ["Germs are too tiny to see, so wash even when hands look clean.", "Wet, soap, scrub for 20 seconds, rinse, dry.", "Wash before eating, after the toilet and after playing outside."],
    check: [
      { prompt: "How long should you scrub your hands with soap?", options: [
        { text: "About 20 seconds", correct: true, feedback: "Yes! Singing Happy Birthday twice is a good timer." },
        { text: "2 seconds", correct: false, feedback: "That's too quick for soap to work. Scrub for about 20 seconds." },
        { text: "5 minutes", correct: false, feedback: "That's much longer than you need. About 20 seconds does the job." },
      ] },
      { prompt: "When should you wash your hands?", options: [
        { text: "Before eating and after the toilet", correct: true, feedback: "Right! And after playing outside, sneezing or touching animals too." },
        { text: "Only when they look dirty", correct: false, feedback: "Germs are too tiny to see, so hands can look clean and still have germs." },
        { text: "Once a week", correct: false, feedback: "Germs come back fast. Wash many times every day." },
      ] },
      { prompt: "Which parts of your hands should you scrub?", options: [
        { text: "Palms, backs, between fingers, thumbs and nails", correct: true, feedback: "Every part! Germs love to hide between fingers and under nails." },
        { text: "Just the palms", correct: false, feedback: "Germs hide on the backs, between fingers and under nails too." },
        { text: "Only your thumbs", correct: false, feedback: "Thumbs count, but so does every other part of your hands." },
      ] },
      { prompt: "Sam's hands are clean and wet. What's the last step?", options: [
        { text: "Dry them with a clean towel", correct: true, feedback: "Yes! Germs spread more easily on wet hands, so dry them well." },
        { text: "Wipe them on your shirt", correct: false, feedback: "Shirts can carry germs. A clean towel is best." },
      ] },
    ],
    iCan: ["I can wash my hands in 5 steps.", "I can scrub for 20 seconds.", "I know when to wash."],
    mission: { title: "Snack-time scrub", text: "Before your next snack, wash your hands and sing Happy Birthday twice while you scrub." },
    grownUps: { text: "Handwashing with soap is one of the best ways to stop the spread of colds and tummy bugs. Model it before meals, keep a step stool at the sink, and use a song as a 20-second timer. Plain soap works as well as antibacterial soap.", sources: ["CDC: Clean Hands — When and How to Wash Your Hands", "WHO: Hand hygiene guidance"] },
  },
  {
    id: "brush-champ", realm: "health", title: "Brush Like a Champ", badge: "Tooth Champ",
    bigQuestion: "Why do I have to brush every single night?", blurb: "Two minutes, twice a day, every tooth.", minutes: 4,
    learned: ["Brush every morning and every night before bed.", "A pea-sized blob of toothpaste, small circles on every tooth.", "Brush for 2 minutes, brush your tongue, then spit."],
    check: [
      { prompt: "How much toothpaste do you need?", options: [
        { text: "A blob the size of a pea", correct: true, feedback: "Yes! A pea-sized blob is plenty." },
        { text: "The whole brush", correct: false, feedback: "That's too much. A pea-sized blob is all you need." },
        { text: "None at all", correct: false, feedback: "Toothpaste helps make teeth strong, so use a pea-sized blob." },
      ] },
      { prompt: "How long should you brush?", options: [
        { text: "2 minutes", correct: true, feedback: "Right! Play a short song and brush until it ends." },
        { text: "10 seconds", correct: false, feedback: "That's too short to reach every tooth. Brush for 2 minutes." },
        { text: "1 hour", correct: false, feedback: "Way too long! 2 minutes is just right." },
      ] },
      { prompt: "When should you brush?", options: [
        { text: "Every morning and every night before bed", correct: true, feedback: "Yes! Twice a day keeps sticky plaque away." },
        { text: "Only on birthdays", correct: false, feedback: "Plaque builds up every day, so brush every day." },
        { text: "Only when teeth hurt", correct: false, feedback: "Brushing every day helps stop teeth from hurting in the first place." },
      ] },
      { prompt: "Sam is SO sleepy at bedtime. What should he do?", options: [
        { text: "Brush anyway. Sugar bugs love a night off!", correct: true, feedback: "Champ move! Night brushing matters most because plaque sits on teeth all night." },
        { text: "Skip it, just this once", correct: false, feedback: "It's tempting! But night brushing is the most important one." },
      ] },
    ],
    iCan: ["I can brush for 2 minutes.", "I can use a pea-sized blob.", "I brush morning and night."],
    mission: { title: "Two-minute song", text: "Tonight, play a song and brush until it ends. Ask a grown-up to check your back teeth." },
    grownUps: { text: "Children usually need help brushing until about age 7 or 8, when they can write their name neatly. Use a pea-sized amount of fluoride toothpaste from age 3, brush twice a day for two minutes, and finish with spitting, not rinsing, so the fluoride keeps working.", sources: ["American Dental Association: MouthHealthy for kids", "AAP: Fluoride toothpaste guidance"] },
  },
  {
    id: "stop-look-listen", realm: "safety", title: "Stop, Look, Listen", badge: "Road Ranger",
    bigQuestion: "How do I cross the road safely?", blurb: "Stop at the edge, look both ways, listen.", minutes: 4,
    learned: ["Cross at a safe place, with a grown-up, holding hands.", "Stop at the edge. Look both ways. Listen.", "Walk straight across. Never run."],
    check: [
      { prompt: "What should you do first at the edge of the road?", options: [
        { text: "Stop", correct: true, feedback: "Yes! Always stop at the edge before you do anything else." },
        { text: "Run fast", correct: false, feedback: "Running into the road is dangerous. Stop first." },
        { text: "Close your eyes", correct: false, feedback: "Your eyes are your best helpers! Stop, then look." },
      ] },
      { prompt: "Why do we listen as well as look?", options: [
        { text: "To hear cars we can't see yet", correct: true, feedback: "Right! Sometimes you can hear a car before you can see it." },
        { text: "To hear the birds", correct: false, feedback: "Birds are nice, but we listen for cars coming." },
        { text: "We don't need to", correct: false, feedback: "Listening helps you notice cars around a corner." },
      ] },
      { prompt: "Who should you cross the road with?", options: [
        { text: "A grown-up, holding hands", correct: true, feedback: "Yes! Children should always cross with a grown-up." },
        { text: "By yourself", correct: false, feedback: "Drivers can miss small people. Cross with a grown-up." },
        { text: "A friend your age", correct: false, feedback: "Friends are great, but a grown-up should cross with you." },
      ] },
      { prompt: "Your ball rolls into the road. What do you do?", options: [
        { text: "Stay on the path and ask a grown-up to get it", correct: true, feedback: "Smart and safe! A ball can be replaced. You can't." },
        { text: "Run out and grab it quickly", correct: false, feedback: "Never chase a ball into the road. Stop and get a grown-up." },
      ] },
    ],
    iCan: ["I can stop at the edge.", "I can look both ways and listen.", "I cross with a grown-up."],
    mission: { title: "Show the steps", text: "Next time you go out, show your grown-up how you stop, look both ways and listen before crossing." },
    grownUps: { text: "Children under about 10 can't yet judge the speed and distance of cars, and drivers often can't see them. Hold hands, cross at crossings, talk through what you see and hear, and practice on quiet streets.", sources: ["NHTSA: Pedestrian safety for kids", "Safe Kids Worldwide: Pedestrian safety"] },
  },
  {
    id: "say-sorry", realm: "friend", title: "How to Say Sorry", badge: "Sorry Superstar",
    bigQuestion: "How do I fix it when I hurt someone?", blurb: "The four steps of a real sorry.", minutes: 4,
    learned: ["Look at how your friend feels.", "Say what you did, and say sorry like you mean it.", "Make it right: help fix the problem."],
    check: [
      { prompt: "Sagana first said “It wasn't my fault!” Did that help?", options: [
        { text: "No, Sam still felt sad", correct: true, feedback: "Right. Blaming something else doesn't fix the hurt. Owning up does." },
        { text: "Yes, a lot", correct: false, feedback: "Sam still felt sad. Owning up is what starts to fix it." },
      ] },
      { prompt: "What is step two of a real sorry?", options: [
        { text: "Say what you did", correct: true, feedback: "Yes! Saying what you did shows you understand what happened." },
        { text: "Run away", correct: false, feedback: "Running away leaves the hurt behind. Stay and say what you did." },
        { text: "Say it really fast", correct: false, feedback: "A real sorry is slow and kind, not rushed." },
      ] },
      { prompt: "How did Sagana make it right?", options: [
        { text: "She offered to help draw a new one", correct: true, feedback: "Yes! Making it right means doing something to help fix the problem." },
        { text: "She hid the drawing", correct: false, feedback: "Hiding it doesn't help. Sagana helped make a new one." },
        { text: "She laughed", correct: false, feedback: "Laughing can hurt more. Sagana helped fix it." },
      ] },
      { prompt: "Which sorry sounds real?", options: [
        { text: "“I'm sorry I spilled juice on your drawing. Can I help?”", correct: true, feedback: "That's a real sorry: it says what happened and offers to help." },
        { text: "“Sorry. Whatever.”", correct: false, feedback: "That sounds like you don't mean it. Say what you did, kindly." },
      ] },
    ],
    iCan: ["I can say what I did.", "I can say sorry and mean it.", "I can help make it right."],
    mission: { title: "Sorry spotter", text: "Think of a time someone said sorry to you. Which of the four steps did they do? Tell a grown-up." },
    grownUps: { text: "Children as young as 4 feel better after a sincere apology, and kids who apologize repair friendships faster. Rather than forcing a quick \"say sorry,\" help your child notice the other person's feelings, name what happened and choose a way to make it right.", sources: ["Smith, Chen & Harris, 2010, British Journal of Developmental Psychology", "CASEL Framework"] },
  },
];
