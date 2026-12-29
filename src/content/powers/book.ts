import type { PowerData } from "./types";

/**
 * The twelve chapters of "Brave, Kind and Strong" (Dr. SK, Aviana Creation
 * Kids Series, 2026) as Superpower Academy powers, each taught by a short
 * cartoon video. Research notes follow each chapter's Grown-up Corner.
 */
export const BOOK_POWERS: PowerData[] = [
  {
    id: "feelings-detective", realm: "heart", chapter: 1, title: "Feelings Have Names", badge: "Feelings Detective",
    bigQuestion: "Why do I feel so many things at once?", blurb: "Find feelings in your body and give them names.", minutes: 8,
    learned: ["All feelings are okay. What we DO with them matters.", "Your body gives clues: a jumpy tummy, hot cheeks, a fast heart.", "Say it: “I feel ___ because ___.”"],
    check: [
      { prompt: "Sagana's tummy flutters before her show. What could she be feeling?", options: [
        { text: "Nervous — and maybe excited too", correct: true, feedback: "Yes! A fluttery tummy is a body clue for nervous or excited. You can feel two feelings at once." },
        { text: "Hungry for pancakes", correct: false, feedback: "Hungry is a body feeling. Before a show, flutters are usually nervous or excited." },
        { text: "Nothing — feelings don't show in your body", correct: false, feedback: "Feelings DO show up in your body: tummies, hands, cheeks and hearts give clues." },
      ] },
      { prompt: "Which is the best way to share a feeling?", options: [
        { text: "“I feel sad because my friend moved away.”", correct: true, feedback: "Perfect! “I feel ___ because ___” helps people understand you." },
        { text: "Slam the door so everyone knows", correct: false, feedback: "Big actions can hurt. Words help people know how to help you." },
        { text: "Keep it inside forever", correct: false, feedback: "Saying a feeling out loud actually helps your brain calm down." },
      ] },
      { prompt: "Is it okay to feel angry?", options: [
        { text: "Yes — all feelings are okay. Hitting is not.", correct: true, feedback: "Exactly. Every feeling is okay. What we DO with it is what matters." },
        { text: "No, good kids never feel angry", correct: false, feedback: "Everyone feels angry sometimes, even grown-ups. That's normal." },
      ] },
      { prompt: "Why does naming a feeling help?", options: [
        { text: "It helps your brain's alarm calm down", correct: true, feedback: "Right! Scientists found naming a feeling quiets the brain's alarm center." },
        { text: "It makes the feeling go away forever", correct: false, feedback: "Feelings come and go like weather. Naming them makes them smaller, not gone forever." },
        { text: "It doesn't help at all", correct: false, feedback: "It really does help — that's why detectives name what they find!" },
      ] },
    ],
    iCan: ["I can name 4 feelings.", "I can find a feeling in my body.", "I can say “I feel ___.”"],
    mission: { title: "Feelings at dinner", text: "Tonight, tell your family one feeling you had today and where you felt it in your body." },
    grownUps: { text: "Naming an emotion out loud is called “affect labeling.” Brain scans show it lowers activity in the amygdala, the brain's alarm center. Name your own feelings out loud, accept every feeling, and guide the behavior. This builds self-awareness, the first of the five CASEL skills.", sources: ["Lieberman et al., 2007, Psychological Science", "CASEL Framework"] },
  },
  {
    id: "calm-turtle", realm: "heart", chapter: 2, title: "Taming the Anger Volcano", badge: "Calm Turtle",
    bigQuestion: "Why do I get SO angry sometimes?", blurb: "Learn the Turtle and cool down before you act.", minutes: 7,
    learned: ["Anger is a normal feeling. Hitting, yelling and breaking things are not okay.", "Cool down first: the Turtle, slow breaths, or counting to 10.", "Then use calm words to fix the problem."],
    check: [
      { prompt: "Your little brother knocks down your tower. What's the FIRST Turtle step?", options: [
        { text: "Stop", correct: true, feedback: "Yes! Stop first, before your hands or words do something you'll be sorry for." },
        { text: "Yell as loud as you can", correct: false, feedback: "Yelling makes the volcano bigger. Stop first, then breathe." },
        { text: "Knock down his toys too", correct: false, feedback: "Getting even makes two problems. Stop, breathe, then fix it." },
      ] },
      { prompt: "What do you do inside your “shell”?", options: [
        { text: "Take 3 slow breaths", correct: true, feedback: "Right! Slow breaths help your body settle down." },
        { text: "Think of mean things to say", correct: false, feedback: "Your shell is for calming down — slow breaths work best." },
      ] },
      { prompt: "After you calm down, which words fix the problem?", options: [
        { text: "“I felt mad when my tower fell. Please ask first.”", correct: true, feedback: "Great calm words! You said your feeling and what you need." },
        { text: "“You ruin EVERYTHING!”", correct: false, feedback: "That blames and hurts. Try “I felt ___ when ___.”" },
        { text: "Say nothing and stay mad all day", correct: false, feedback: "Calm words help fix it so you can get back to having fun." },
      ] },
      { prompt: "When is the best time to practice the Turtle?", options: [
        { text: "When you're calm, so it's ready later", correct: true, feedback: "Yes! Practicing when calm makes it easy to use when you're mad." },
        { text: "Only in the middle of a big meltdown", correct: false, feedback: "It's hard to learn a new trick in a meltdown. Practice when calm first." },
      ] },
    ],
    iCan: ["I can do the Turtle.", "I can take 3 slow breaths.", "I can say “I feel mad when ___.”"],
    mission: { title: "Teach the Turtle", text: "Teach a grown-up the Turtle and do it together 3 times today while you're calm." },
    grownUps: { text: "The Turtle Technique comes from the Center on the Social and Emotional Foundations for Early Learning (CSEFEL, Vanderbilt University). Slow breathing helps the body settle. Teach the steps when your child is calm, not during a meltdown, and model it: “I feel frustrated, so I'm taking three breaths.”", sources: ["CSEFEL, Vanderbilt University — Tucker Turtle"] },
  },
  {
    id: "kind-words", realm: "friend", chapter: 3, title: "When I Don't Like It", badge: "Kind Words",
    bigQuestion: "What can I do when I don't like something, or someone?", blurb: "Say what you think — kindly.", minutes: 7,
    learned: ["It is okay not to like everything or everyone.", "Say it kindly: “No, thank you” or “I see it a different way.”", "Look for something you both like. You can be kind even when you're not best friends."],
    check: [
      { prompt: "Grandma made a food you don't like. What do you say?", options: [
        { text: "“No, thank you.”", correct: true, feedback: "Honest and kind. You could even try one tiny explorer bite!" },
        { text: "“Yuck! I hate this!”", correct: false, feedback: "That might hurt Grandma's feelings. “No, thank you” is honest AND kind." },
      ] },
      { prompt: "Do you have to like everyone?", options: [
        { text: "No — but we're always kind", correct: true, feedback: "Exactly! Liking is a feeling. Kindness is a choice." },
        { text: "Yes, or you're a bad person", correct: false, feedback: "Nobody likes everyone. You can still choose to be kind." },
      ] },
      { prompt: "A kid brags a lot. What could help?", options: [
        { text: "Look for something you both like", correct: true, feedback: "Yes! Sagana and Maya both loved drawing and made a comic together." },
        { text: "Tell everyone she's annoying", correct: false, feedback: "That would hurt her. Finding common ground works much better." },
        { text: "Brag even louder", correct: false, feedback: "Then you'd both be bragging! Try finding something you both enjoy." },
      ] },
      { prompt: "Your friend thinks dogs are better than cats. You don't. What do you say?", options: [
        { text: "“I see it a different way. I love cats!”", correct: true, feedback: "Great — you shared your idea without putting theirs down." },
        { text: "“That's a dumb idea.”", correct: false, feedback: "Ideas can be different without being dumb. Try “I see it differently.”" },
      ] },
    ],
    iCan: ["I can say “No, thank you.”", "I can disagree with kind words.", "I can find something we both like."],
    mission: { title: "Three things in common", text: "Find 3 things you and a friend or family member both like. Tell a grown-up what they are." },
    grownUps: { text: "Children don't have to like everyone, but they can learn to show dislike and envy respectfully. Teach the difference between a feeling (“I don't like this”) and a hurtful action. Model respectful disagreement at home, and help your child look for common ground — a key relationship skill in the CASEL framework.", sources: ["CASEL Framework"] },
  },
  {
    id: "kindness-hero", realm: "friend", chapter: 4, title: "In Someone Else's Shoes", badge: "Kindness Hero",
    bigQuestion: "How can I tell how someone else is feeling?", blurb: "Read feeling clues and do something kind.", minutes: 8,
    learned: ["Look for clues: faces, bodies and voices show feelings.", "Ask yourself: “How would I feel?”", "Do something kind: invite, ask, help or share."],
    check: [
      { prompt: "A kid is sitting alone with shoulders down. What might they feel?", options: [
        { text: "Lonely or sad", correct: true, feedback: "Good detective work! Body clues like drooping shoulders can mean sad or lonely." },
        { text: "Super excited", correct: false, feedback: "Excited kids usually bounce and smile. Down shoulders often mean sad." },
      ] },
      { prompt: "What's a kind thing to do for the new kid?", options: [
        { text: "Ask, “Want to sit with us?”", correct: true, feedback: "Yes! An invitation can turn a lonely day into a happy one." },
        { text: "Laugh at their lunch", correct: false, feedback: "That would hurt. Different foods are interesting — ask about them!" },
        { text: "Ignore them", correct: false, feedback: "Being new is hard. A small kind act helps a lot." },
      ] },
      { prompt: "What is empathy?", options: [
        { text: "Imagining how someone feels, then doing something kind", correct: true, feedback: "That's it! Feel it, then do it." },
        { text: "Always agreeing with everyone", correct: false, feedback: "Empathy is about understanding feelings, not agreeing with everything." },
      ] },
      { prompt: "Grandpa looks quiet and sad. What could you do?", options: [
        { text: "Ask “Are you okay?” and make him a picture", correct: true, feedback: "Just like Sam! Asking and doing something kind helps." },
        { text: "Turn up the TV", correct: false, feedback: "Noticing and asking shows you care. Try “Are you okay?”" },
      ] },
    ],
    iCan: ["I can read feeling clues.", "I can ask “Are you okay?”", "I can invite someone to play."],
    mission: { title: "Feelings charades", text: "Play Feelings Charades with your family: act out a feeling with only your face and body. Can they guess it?" },
    grownUps: { text: "Empathy grows with practice. While reading or watching shows, ask “How do you think she feels? How can you tell?” School programs that teach social and emotional skills improve kindness and behavior, and in one large review raised grades by 11 percentile points on average.", sources: ["Durlak et al., 2011, Child Development (213 programs)", "CASEL Framework"] },
  },
  {
    id: "friend-builder", realm: "friend", chapter: 5, title: "Making and Keeping Friends", badge: "Friend Builder",
    bigQuestion: "How do I make a friend? And what if we fight?", blurb: "Join a game and fix fights with “I feel” messages.", minutes: 8,
    learned: ["To join a game: watch, wait for a pause, then ask “Can I play?”", "Use an “I feel” message: I feel ___ when ___. I wish ___.", "Find a way that is fair for both: take turns, share or mix ideas."],
    check: [
      { prompt: "You want to join a game at recess. What's step one?", options: [
        { text: "Watch the game and wait for a pause", correct: true, feedback: "Yes! Watching helps you learn the game, then ask “Can I play?”" },
        { text: "Grab the ball and start playing", correct: false, feedback: "That can upset the players. Watch, wait, then ask." },
      ] },
      { prompt: "Which is an “I feel” message?", options: [
        { text: "“I feel sad when you yell. I wish we could talk calmly.”", correct: true, feedback: "Perfect: a feeling, a when, and a wish — no blaming." },
        { text: "“You're so mean!”", correct: false, feedback: "That's blaming. Try “I feel ___ when ___. I wish ___.”" },
      ] },
      { prompt: "You and a friend both want to pick the song. What's fair?", options: [
        { text: "Take turns or mix the songs", correct: true, feedback: "Fair for both! Maya and Sagana mixed theirs and it was the best dance." },
        { text: "Whoever yells loudest wins", correct: false, feedback: "Yelling isn't fair. Taking turns or mixing ideas is." },
      ] },
      { prompt: "A friend says “No, you can't play.” What could you do?", options: [
        { text: "Find another game or ask someone else", correct: true, feedback: "Good thinking. You can try again later or find a new friend." },
        { text: "Knock over their game", correct: false, feedback: "That makes things worse. Find another game and try again later." },
      ] },
    ],
    iCan: ["I can ask to join a game.", "I can use an “I feel” message.", "I can take turns."],
    mission: { title: "Role-play switch", text: "With a grown-up, pretend a friend took your crayon. Say your “I feel” message, then switch roles. How did it feel to hear one?" },
    grownUps: { text: "“I feel” messages describe a feeling and a wish without blaming, which makes it easier for the other child to listen. Practice simple problem-solving at home: say the problem, list ideas, pick one that is fair for everyone, and try it. These are relationship skills in the CASEL framework.", sources: ["CASEL Framework"] },
  },
  {
    id: "upstander", realm: "friend", chapter: 6, title: "Be an Upstander", badge: "Upstander",
    bigQuestion: "What should I do if someone is mean again and again?", blurb: "Stand up, be a friend, and tell a grown-up.", minutes: 8,
    learned: ["Bullying is being mean on purpose, again and again.", "Be an upstander: don't laugh or join in. Be a friend. Tell a grown-up.", "If it happens to you: stand tall, say “Stop!”, walk away and tell."],
    check: [
      { prompt: "What makes something bullying?", options: [
        { text: "Being mean on purpose, again and again", correct: true, feedback: "Right. One accident isn't bullying; mean-on-purpose again and again is." },
        { text: "Any time someone bumps into you", correct: false, feedback: "Accidents happen. Bullying is on purpose and keeps happening." },
      ] },
      { prompt: "Kids are laughing at a classmate. What does an upstander do?", options: [
        { text: "Doesn't laugh, and invites the classmate to play", correct: true, feedback: "That's being an upstander! Standing with someone really helps." },
        { text: "Laughs so they fit in", correct: false, feedback: "Laughing makes it worse for the kid being teased." },
      ] },
      { prompt: "Is telling a grown-up about bullying “tattling”?", options: [
        { text: "No — telling to get help is the right thing", correct: true, feedback: "Yes! Tattling is to get someone in trouble. Telling is to keep someone safe." },
        { text: "Yes, so keep it secret", correct: false, feedback: "Telling to get help is brave and right. Grown-ups can stop bullying." },
      ] },
      { prompt: "Someone is mean to YOU again. What can you do?", options: [
        { text: "Stand tall, say “Stop!”, walk away and tell", correct: true, feedback: "Strong body, strong voice, then tell a grown-up you trust." },
        { text: "Hit them back", correct: false, feedback: "Hitting can get you hurt or in trouble. Say “Stop!”, walk away and tell." },
      ] },
    ],
    iCan: ["I can say “Stop!” in a strong voice.", "I can be a friend to someone left out.", "I can tell a grown-up I trust."],
    mission: { title: "Strong body, strong voice", text: "Stand tall like a superhero and practice “Stop! I don't like that!” Then name 3 grown-ups at school you could tell." },
    grownUps: { text: "StopBullying.gov (U.S. Department of Health and Human Services) explains that bystanders can help by questioning the behavior, standing together, walking with the targeted child and checking in privately. Children who are bullied feel less anxious and sad when peers support them. Take every report seriously and work with the school.", sources: ["StopBullying.gov — Bystanders to Bullying"] },
  },
  {
    id: "body-boss", realm: "safety", chapter: 7, withGrownUp: true, title: "My Body Belongs to Me", badge: "Body Boss",
    bigQuestion: "Is it okay to say no to a hug?", blurb: "You choose how to say hello. Know the safety rules.", minutes: 8,
    learned: ["You choose how to say hello: a hug, a high-five or a wave.", "Private parts are private. They are the parts your swimsuit covers.", "Surprises are okay. Secrets about touching are never okay. Say NO, get away, and tell."],
    check: [
      { prompt: "A relative asks for a hug, but you don't feel like one. What can you do?", options: [
        { text: "Offer a high-five or a wave instead", correct: true, feedback: "Yes! You choose how to say hello. A high-five is still friendly." },
        { text: "You always have to hug", correct: false, feedback: "Your body belongs to you. You can choose a high-five or a wave." },
      ] },
      { prompt: "Which is a surprise (okay to keep for a little while)?", options: [
        { text: "A present for Grandpa's birthday", correct: true, feedback: "Right — it ends with fun, and you tell soon." },
        { text: "Someone says “Don't tell anyone I touched you”", correct: false, feedback: "That's a secret you must always tell a grown-up you trust." },
      ] },
      { prompt: "If something feels wrong with your body, what do you do?", options: [
        { text: "Say NO, get away, and tell a grown-up", correct: true, feedback: "Yes. And keep telling until someone helps." },
        { text: "Keep it secret so nobody gets mad", correct: false, feedback: "You will never be in trouble for telling. Tell a grown-up you trust." },
      ] },
      { prompt: "If the first grown-up you tell doesn't help, what then?", options: [
        { text: "Tell another grown-up, and keep telling", correct: true, feedback: "Exactly. Keep telling until someone helps you." },
        { text: "Stop telling", correct: false, feedback: "Keep telling different grown-ups you trust until someone helps." },
      ] },
    ],
    iCan: ["I can choose how to say hello.", "I know the difference between a surprise and a secret.", "I can name 3 grown-ups I trust."],
    mission: { title: "My Safety Circle", text: "With a grown-up, name (don't type!) 3 grown-ups you can always tell. Say them out loud together." },
    grownUps: { text: "These rules follow American Academy of Pediatrics tips and the NSPCC's “PANTS” Underwear Rule. Use correct names for body parts, let children choose how to greet relatives, and promise they will never be in trouble for telling. Safety rules apply to everyone, including people the child knows well. Avianaa never asks children to type or store anything about this topic. If you are worried, call or text the Childhelp Hotline (U.S. and Canada) at 1-800-422-4453.", sources: ["American Academy of Pediatrics", "NSPCC — Talk PANTS", "Childhelp National Child Abuse Hotline"] },
  },
  {
    id: "safety-star", realm: "safety", chapter: 8, withGrownUp: true, title: "No, Go, Tell", badge: "Safety Star",
    bigQuestion: "What if I get lost, or a grown-up I don't know asks me to go with them?", blurb: "Stay put, find a safe helper, and know NO-GO-TELL.", minutes: 8,
    learned: ["If you get lost: stay put. Ask a worker, a police officer or a mom with kids.", "Safe grown-ups don't ask kids for help or to go somewhere without your grown-up.", "NO in a loud voice. GO to your grown-up. TELL what happened."],
    check: [
      { prompt: "You can't find your grown-up in a store. What first?", options: [
        { text: "Stay put, then ask a worker or a mom with kids", correct: true, feedback: "Yes! Staying put makes it easier to find you." },
        { text: "Run outside to look for the car", correct: false, feedback: "Stay inside and stay put. Ask a store worker for help." },
      ] },
      { prompt: "A grown-up you don't know asks you to help find their puppy. What do you do?", options: [
        { text: "Say NO, GO to your grown-up, TELL what happened", correct: true, feedback: "Safety Star! Grown-ups ask other grown-ups for help, not kids." },
        { text: "Go help — puppies are cute", correct: false, feedback: "That's a trick some people use. Say NO, GO and TELL." },
      ] },
      { prompt: "Who is a good helper if you're lost?", options: [
        { text: "A store worker with a name badge", correct: true, feedback: "Right — people in uniform or with badges, or a mom with kids." },
        { text: "Anyone who offers you candy", correct: false, feedback: "Candy offers are a warning sign. Look for a worker in uniform." },
      ] },
      { prompt: "What number do you call in an emergency in the U.S.?", options: [
        { text: "911", correct: true, feedback: "Yes. 911 is for when someone is in danger right now." },
        { text: "123", correct: false, feedback: "In the U.S., the emergency number is 911." },
      ] },
    ],
    iCan: ["I know my grown-up's name and phone number.", "I can say NO in a loud voice.", "I can find a safe helper if I am lost."],
    mission: { title: "The What If game", text: "Play the What If game with a grown-up: What if you lose your grown-up at the store? What if someone offers you a treat to come with them?" },
    grownUps: { text: "KidsHealth (Nemours) advises teaching children to judge people by actions, not looks; to be wary of common lures like asking for help finding a lost dog or offering treats or rides; and, if lost, to look for someone in uniform or a parent with children. Role-play calmly so the lesson builds confidence, not fear. The phone-number game never saves what your child types.", sources: ["Nemours KidsHealth — Stranger Smarts"] },
  },
  {
    id: "brave-heart", realm: "heart", chapter: 9, withGrownUp: true, title: "After Something Scary", badge: "Brave Heart",
    bigQuestion: "Why do I still feel scared after the scary thing is over?", blurb: "Shrink worries with your safe people and calm tools.", minutes: 8,
    learned: ["After something scary, it's normal to feel scared, jumpy or have bad dreams for a while.", "Talk about it, draw it, and ask questions. Stay close to your safe people.", "If the scared feeling doesn't get smaller, grown-ups can find a helper, like a counselor."],
    check: [
      { prompt: "After a big storm, Sam keeps thinking about the BOOM. Is that normal?", options: [
        { text: "Yes — feelings can stay for a while after something scary", correct: true, feedback: "Right. Your brain is trying to keep you safe. Talking helps it settle." },
        { text: "No, something is wrong with him", correct: false, feedback: "It's very normal. Talking, drawing and safe people help it get smaller." },
      ] },
      { prompt: "What helps a scary feeling get smaller?", options: [
        { text: "Talking about it with a safe grown-up", correct: true, feedback: "Yes! Having your people is the most powerful helper." },
        { text: "Never talking about it", correct: false, feedback: "Hiding feelings can make them grow. Talking helps them shrink." },
      ] },
      { prompt: "A loud bang makes you jump at school. What can you do?", options: [
        { text: "Take slow breaths and remember you're safe", correct: true, feedback: "Great! Breathing tells your body it's safe now." },
        { text: "Hide under the desk all day", correct: false, feedback: "Breathe slowly and tell your teacher — they'll help you feel safe." },
      ] },
      { prompt: "What if the scared feeling doesn't get smaller after a long time?", options: [
        { text: "Grown-ups can find a helper, like a counselor", correct: true, feedback: "Yes. Counselors are helpers for feelings, just like doctors are for bodies." },
        { text: "Just ignore it", correct: false, feedback: "Tell your grown-up. They can find a counselor to help." },
      ] },
    ],
    iCan: ["I can tell a grown-up about a worry.", "I can use my calm breaths.", "I can name my safe people."],
    mission: { title: "My Safe Place", text: "Draw your Safe Place in your Avianaa diary: a real or pretend place where you feel calm. Who is there? What can you hear?" },
    grownUps: { text: "After frightening events, young children may cling, have trouble sleeping or replay the event in play. The National Child Traumatic Stress Network suggests calm reassurance, simple honest answers, steady routines and extra comfort. Harvard's Center on the Developing Child finds the most common factor in resilient children is at least one stable, caring adult. If reactions are strong or last more than a few weeks, ask your pediatrician about a child therapist.", sources: ["National Child Traumatic Stress Network", "Harvard Center on the Developing Child, Working Paper 13"] },
  },
  {
    id: "never-give-up", realm: "heart", chapter: 10, title: "The Power of Yet", badge: "Never Give Up",
    bigQuestion: "What if I'm just not good at it?", blurb: "Grow your brain with practice — and the word YET.", minutes: 7,
    learned: ["Your brain grows stronger when you practice hard things.", "Mistakes help you learn what to try next.", "Add YET: “I can't do it YET.” Try a new way, or ask for help."],
    check: [
      { prompt: "What happens in your brain when you practice something hard?", options: [
        { text: "It makes new paths and gets stronger", correct: true, feedback: "Yes! Like a trail in the grass that gets clearer every time." },
        { text: "Nothing — brains don't change", correct: false, feedback: "Brains change and grow with practice. That's the power of yet!" },
      ] },
      { prompt: "Which sentence uses the Power of Yet?", options: [
        { text: "“I can't tie my shoes yet.”", correct: true, feedback: "That little word means you're still learning — and you will!" },
        { text: "“I'll never tie my shoes.”", correct: false, feedback: "Try adding YET: “I can't tie my shoes… yet!”" },
      ] },
      { prompt: "What do mistakes do?", options: [
        { text: "Show you what to try next", correct: true, feedback: "Right! Mistakes are clues, not failures." },
        { text: "Prove you're not smart", correct: false, feedback: "Everyone makes mistakes when learning. They're how we grow." },
      ] },
      { prompt: "A puzzle is really hard. What's a good next step?", options: [
        { text: "Try a new way, or ask for help", correct: true, feedback: "Smart move! Sagana tried one side at a time." },
        { text: "Throw it away", correct: false, feedback: "Try a smaller step or a new way. You'll get there!" },
      ] },
    ],
    iCan: ["I can say “I can't do it YET.”", "I can try a new way.", "I can practice a little every day."],
    mission: { title: "My YET List", text: "Tell a grown-up 3 things you can't do yet, and one small step you'll practice for each." },
    grownUps: { text: "Psychologist Carol Dweck calls the belief that abilities grow with effort a “growth mindset.” A national study of more than 12,000 U.S. students found a short growth-mindset program raised grades for lower-achieving students. Praise effort and strategies (“You tried a new way!”) more than being “smart.”", sources: ["Dweck, 2006, Mindset", "Yeager et al., 2019, Nature"] },
  },
  {
    id: "smart-chooser", realm: "choice", chapter: 11, title: "Stop, Think, Choose", badge: "Smart Chooser",
    bigQuestion: "What should I do when friends want me to do something I know is wrong?", blurb: "Pause, think it through, and pick the best choice.", minutes: 7,
    learned: ["STOP: take a pause before you act.", "THINK: Is it safe? Is it kind? Is it fair? How will I feel later?", "CHOOSE: pick the best choice. If you make a mistake, tell the truth and help fix it."],
    check: [
      { prompt: "Friends say “Everybody does it!” about taking something. What first?", options: [
        { text: "STOP and THINK: is it fair? Is it kind?", correct: true, feedback: "Yes! A pause gives your brain time to choose well." },
        { text: "Do it fast before anyone sees", correct: false, feedback: "Stop and think first. How will you feel later?" },
      ] },
      { prompt: "Which is a good way to say no to friends?", options: [
        { text: "“No thanks. Let's play tag instead!”", correct: true, feedback: "Perfect! Offering a fun idea makes no easier to hear." },
        { text: "Say yes so they like you", correct: false, feedback: "Real friends respect your choice. Try “No thanks, let's ___ instead!”" },
      ] },
      { prompt: "You broke something by accident. What's the brave choice?", options: [
        { text: "Tell the truth and help fix it", correct: true, feedback: "Brave and honest — just like Sam!" },
        { text: "Hide it and hope no one finds out", correct: false, feedback: "Hiding makes it worse. Telling the truth helps fix it." },
      ] },
      { prompt: "Which question helps you THINK?", options: [
        { text: "“How will I feel later?”", correct: true, feedback: "Great question! Thinking ahead helps you choose." },
        { text: "“What's the fastest thing to do?”", correct: false, feedback: "Fast isn't always best. Ask: is it safe, kind and fair?" },
      ] },
    ],
    iCan: ["I can stop and think first.", "I can say “No thanks, let's ___ instead.”", "I can tell the truth."],
    mission: { title: "Traffic light at home", text: "Ask a grown-up to name 5 choices. Show red (stop), yellow (think) or green (go) with your hands for each one." },
    grownUps: { text: "Responsible decision-making is one of the five CASEL competencies. Role-play peer pressure with easy scripts, and suggest a fun alternative to offer friends. When your child admits a mistake, thank them for their honesty first, then focus on repair rather than punishment, so telling the truth feels safe.", sources: ["CASEL Framework"] },
  },
  {
    id: "little-leader", realm: "leader", chapter: 12, title: "Little Leaders", badge: "Little Leader",
    bigQuestion: "What does it take to be a good leader?", blurb: "Listen, include everyone, set a goal and say thank you.", minutes: 8,
    learned: ["Leaders listen and include everyone.", "Leaders set a goal and make a plan, one small step at a time.", "Leaders work hard too, help others and say thank you."],
    check: [
      { prompt: "What's the difference between bossing and leading?", options: [
        { text: "Leaders listen to everyone's ideas", correct: true, feedback: "Yes! Bossing tells. Leading listens and includes." },
        { text: "Leaders decide everything alone", correct: false, feedback: "That's bossing. Good leaders ask for the team's ideas." },
      ] },
      { prompt: "The team has a big goal. What does a leader do?", options: [
        { text: "Break it into small steps and share jobs", correct: true, feedback: "Right — like 10 flowers by Friday, one job each." },
        { text: "Hope it happens by itself", correct: false, feedback: "Leaders make a plan with small steps." },
      ] },
      { prompt: "A teammate is stuck. A good leader…", options: [
        { text: "Helps them", correct: true, feedback: "Leaders work hard too and lift others up." },
        { text: "Tells them to hurry up", correct: false, feedback: "Helping works better than rushing." },
      ] },
      { prompt: "The project is done! What do good leaders say?", options: [
        { text: "“Thank you, team!”", correct: true, feedback: "Gratitude makes teams strong." },
        { text: "“I did it all by myself!”", correct: false, feedback: "The team did it together. Say thank you!" },
      ] },
    ],
    iCan: ["I can listen to ideas.", "I can set a goal and plan steps.", "I can say thank you."],
    mission: { title: "Three thank-yous", text: "At dinner tonight, everyone names 3 things they're thankful for. You lead it!" },
    grownUps: { text: "Leadership grows when children get real responsibility, like family jobs or leading a game. Help your child break goals into small steps and notice progress. In a study of middle-school students, counting blessings for two weeks was linked to more gratitude and optimism and greater school satisfaction.", sources: ["Froh, Sefick and Emmons, 2008, Journal of School Psychology"] },
  },
];
