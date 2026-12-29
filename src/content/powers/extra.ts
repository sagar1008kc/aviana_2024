import type { PowerData } from "./types";

/** New powers that extend the book: self-talk, self-control, teamwork and money. */
export const EXTRA_POWERS: PowerData[] = [
  {
    id: "inner-coach", realm: "heart", title: "My Inner Coach", badge: "Inner Coach",
    bigQuestion: "What do I say to myself when things go wrong?", blurb: "Talk to yourself like a kind coach.", minutes: 7,
    learned: ["Everyone has a voice inside. You can make it a kind coach.", "Coach talk is kind and helpful: “You can practice. Try again.”", "Use your own name: “Sagana, you've got this!”"],
    check: [
      { prompt: "Which is coach talk?", options: [
        { text: "“You missed. Practice your kick — you've got this.”", correct: true, feedback: "That's a coach: kind, honest and helpful." },
        { text: "“You're terrible. Give up.”", correct: false, feedback: "That's the grumpy critic. A coach helps you try again." },
      ] },
      { prompt: "Why use your own name when you talk to yourself?", options: [
        { text: "It helps you calm down, like a friend talking to you", correct: true, feedback: "Yes! It's like having your own coach on the sidelines." },
        { text: "It doesn't matter at all", correct: false, feedback: "Using your name really can help your brain feel calmer." },
      ] },
      { prompt: "You lost a game. What would your inner coach say?", options: [
        { text: "“That was fun. Next time I'll try a new plan.”", correct: true, feedback: "Great coaching — you learned and kept going." },
        { text: "“I'm a loser.”", correct: false, feedback: "Losing a game doesn't make you a loser. Coach yourself to try again." },
      ] },
      { prompt: "Would you say the grumpy critic's words to your best friend?", options: [
        { text: "No — so I won't say them to me either", correct: true, feedback: "Exactly. Be your own best friend." },
        { text: "Yes", correct: false, feedback: "Those words would hurt a friend. Be just as kind to yourself." },
      ] },
    ],
    iCan: ["I can notice my grumpy critic.", "I can change it into coach talk.", "I can cheer myself on by name."],
    mission: { title: "Coach card", text: "Make a little card with your coach words (like “Sagana, you've got this!”) and keep it in your backpack." },
    grownUps: { text: "How children talk to themselves shapes how they handle setbacks. Research on “distanced self-talk” found that referring to yourself by name or in the third person helps people regulate emotion under stress. Model it aloud (“Okay, Mom, slow down and try again”) and gently ask, “What would a kind coach say?”", sources: ["Kross et al., 2014, Journal of Personality and Social Psychology", "CASEL Framework — self-management"] },
  },
  {
    id: "wait-wizard", realm: "choice", title: "The Waiting Wizard", badge: "Wait Wizard",
    bigQuestion: "How can I wait when I REALLY want something now?", blurb: "Use wizard tricks to wait for something better.", minutes: 6,
    learned: ["Sometimes waiting gets you something better.", "Wizard tricks: look away, sing, or keep your hands busy.", "Waiting is a muscle — it gets stronger every time you use it."],
    check: [
      { prompt: "Grandpa offers 1 cookie now or 2 later. What does a Waiting Wizard think?", options: [
        { text: "“If I wait, I get more. I can use my tricks!”", correct: true, feedback: "Wizard thinking! Waiting can bring something better." },
        { text: "“Grab it before he changes his mind!”", correct: false, feedback: "Sometimes now is fine — but waiting got Sam two cookies." },
      ] },
      { prompt: "Which trick helps you wait?", options: [
        { text: "Look away and sing a song", correct: true, feedback: "Yes! Keeping your mind busy makes waiting easier." },
        { text: "Stare at the treat the whole time", correct: false, feedback: "Staring makes it harder. Look away and do something fun." },
      ] },
      { prompt: "Sagana wants a big paint set that costs a lot. What helps?", options: [
        { text: "Save a little money each week", correct: true, feedback: "Saving is waiting with a plan!" },
        { text: "Spend it all on stickers today", correct: false, feedback: "Then the paint set gets further away. Save a little each week." },
      ] },
      { prompt: "It's your friend's turn on the swing. What can you do?", options: [
        { text: "Count to 50 and play something else while you wait", correct: true, feedback: "Great wizard trick — busy hands, happy wait." },
        { text: "Pull them off the swing", correct: false, feedback: "Waiting for your turn is fair. Try counting or another game." },
      ] },
    ],
    iCan: ["I can wait for my turn.", "I can use a wizard trick.", "I can wait for something better."],
    mission: { title: "Wizard practice", text: "Today, choose to wait for something you want (a snack, a turn, a show) and tell a grown-up which trick you used." },
    grownUps: { text: "Self-control can be practiced. In classic studies of delay of gratification, children waited longer when they used strategies like distraction or thinking about something else. A large long-term study (Dunedin, New Zealand) found childhood self-control predicted adult health and financial well-being. Practice small, fun waits and praise the strategy, not just the wait.", sources: ["Mischel, Shoda and Rodriguez, 1989, Science", "Moffitt et al., 2011, PNAS"] },
  },
  {
    id: "team-captain", realm: "leader", title: "Team Captain", badge: "Team Captain",
    bigQuestion: "How do we work together when everyone is different?", blurb: "Match jobs to strengths and decide fairly.", minutes: 8,
    learned: ["Everyone has different strengths, and a team needs them all.", "Match jobs to what people are good at, and make sure everyone has a job.", "Decide fairly: share ideas, listen, then vote or take turns."],
    check: [
      { prompt: "Your team must pick a name. What's a fair way?", options: [
        { text: "Everyone shares an idea, then vote", correct: true, feedback: "Fair and kind — every voice counts." },
        { text: "The loudest person picks", correct: false, feedback: "That leaves people out. Share ideas, then vote." },
      ] },
      { prompt: "A quiet teammate hasn't said anything. A good captain…", options: [
        { text: "Asks, “What do you think?”", correct: true, feedback: "Great captain move! Quiet people have great ideas too." },
        { text: "Moves on without them", correct: false, feedback: "Including everyone makes the team stronger." },
      ] },
      { prompt: "Why give jobs that match strengths?", options: [
        { text: "People do their best work and have fun", correct: true, feedback: "Yes! And the whole project shines." },
        { text: "So the captain can do nothing", correct: false, feedback: "Captains work too! Matching strengths helps everyone." },
      ] },
      { prompt: "Two teammates want the same job. What could you do?", options: [
        { text: "Take turns or share the job", correct: true, feedback: "Fair solutions keep teams happy." },
        { text: "Pick your best friend", correct: false, feedback: "Fair captains don't play favorites. Take turns or share." },
      ] },
    ],
    iCan: ["I can find my teammates' strengths.", "I can include quiet teammates.", "I can help my team decide fairly."],
    mission: { title: "Family team job", text: "Lead your family in a 10-minute team job (like tidying a room). Give everyone a job that fits them, then say thanks!" },
    grownUps: { text: "Working in teams builds the CASEL relationship skills of communication, cooperation and constructive conflict resolution. Give children chances to lead small family projects, ask everyone for ideas, and use simple fair-decision tools like voting, taking turns or drawing straws.", sources: ["CASEL Framework — relationship skills"] },
  },
  {
    id: "needs-ninja", realm: "money", title: "Needs or Wants?", badge: "Needs Ninja",
    bigQuestion: "What do I need, and what do I just want?", blurb: "Sort needs from wants like a money ninja.", minutes: 6,
    learned: ["Needs are things we must have: food, water, a home, clothes, a doctor.", "Wants are nice extras: toys, treats, games.", "Take care of needs first. Wants can wait or go on a wish list."],
    check: [
      { prompt: "Which one is a NEED?", options: [
        { text: "Healthy food", correct: true, feedback: "Yes — we need food to live and grow." },
        { text: "A new toy", correct: false, feedback: "Toys are fun, but they're wants." },
      ] },
      { prompt: "You have money for one thing. You need school shoes and want a game. What first?", options: [
        { text: "The school shoes", correct: true, feedback: "Ninja choice! Needs first." },
        { text: "The game", correct: false, feedback: "Games are fun, but shoes are a need. Needs come first." },
      ] },
      { prompt: "Are wants bad?", options: [
        { text: "No — wants are fine after needs are covered", correct: true, feedback: "Right! Wants make life fun. We just plan for them." },
        { text: "Yes, never buy wants", correct: false, feedback: "Wants are okay! Take care of needs first." },
      ] },
      { prompt: "Where can a want go if you can't get it now?", options: [
        { text: "On a wish list or a savings goal", correct: true, feedback: "Smart! Then you can plan for it." },
        { text: "Cry until someone buys it", correct: false, feedback: "Try a wish list or save up for it." },
      ] },
    ],
    iCan: ["I can tell a need from a want.", "I can put needs first.", "I can make a wish list."],
    mission: { title: "Grocery ninja", text: "On the next shopping trip, point out 3 needs and 3 wants to your grown-up." },
    grownUps: { text: "Research summarized by the U.S. Consumer Financial Protection Bureau suggests many basic money habits are forming by about age 7. Talk out loud about needs and wants while shopping, and let your child see you choose needs first. National standards for personal finance education list this as a foundation skill.", sources: ["CFPB — Building blocks of financial capability", "Jump$tart National Standards for Personal Financial Education"] },
  },
  {
    id: "saving-superstar", realm: "money", title: "Save, Spend, Share", badge: "Saving Superstar",
    bigQuestion: "What should I do with my money?", blurb: "Split money into three jars and reach a goal.", minutes: 8,
    learned: ["Use three jars: Save for later, Spend for now, Share to help.", "A savings goal grows a little at a time.", "The more you save each time, the sooner you reach your goal."],
    check: [
      { prompt: "What's the SAVE jar for?", options: [
        { text: "Bigger goals later", correct: true, feedback: "Yes! Saving makes big goals possible." },
        { text: "Candy today", correct: false, feedback: "That's the SPEND jar. SAVE is for later goals." },
      ] },
      { prompt: "A toy costs $12. You save $3 each week. How many weeks?", options: [
        { text: "4 weeks", correct: true, feedback: "3 + 3 + 3 + 3 = 12. Superstar math!" },
        { text: "2 weeks", correct: false, feedback: "After 2 weeks you'd have $6. You need 4 weeks to reach $12." },
        { text: "12 weeks", correct: false, feedback: "Saving $3 each week gets you there in 4 weeks." },
      ] },
      { prompt: "What could the SHARE jar do?", options: [
        { text: "Help an animal shelter or a friend in need", correct: true, feedback: "Sharing helps others and feels great." },
        { text: "Buy more toys for me", correct: false, feedback: "That's spending. Sharing helps someone else." },
      ] },
      { prompt: "You want your goal sooner. What helps?", options: [
        { text: "Save a little more each time", correct: true, feedback: "Right — bigger savings, faster goal!" },
        { text: "Spend more", correct: false, feedback: "Spending more makes the goal take longer." },
      ] },
    ],
    iCan: ["I can split money into save, spend and share.", "I can set a savings goal.", "I can count how long it will take."],
    mission: { title: "Make three jars", text: "With a grown-up, label three jars or envelopes: SAVE, SPEND, SHARE. Put the next money you get into all three." },
    grownUps: { text: "Splitting money into save, spend and share helps children practice planning and delayed gratification with real stakes. Let your child make small spending choices — even mistakes — and talk about trade-offs. Concrete goals with a visual tracker make saving feel real.", sources: ["CFPB — Money as You Grow", "Jump$tart National Standards for Personal Financial Education"] },
  },
  {
    id: "smart-shopper", realm: "money", title: "Smart Shopper", badge: "Smart Shopper",
    bigQuestion: "How do I make my money go far?", blurb: "Plan a picnic on a budget and compare choices.", minutes: 8,
    learned: ["Make a list and put needs first.", "Check prices and add them up as you go.", "A budget is how much you can spend. Stay inside it!"],
    check: [
      { prompt: "What does a budget tell you?", options: [
        { text: "How much money you can spend", correct: true, feedback: "Yes! Staying inside it is the smart-shopper goal." },
        { text: "What's on sale", correct: false, feedback: "A budget is the total you can spend." },
      ] },
      { prompt: "You have $10. Sandwiches are $4 and water is $2. How much is left?", options: [
        { text: "$4", correct: true, feedback: "10 − 4 − 2 = 4. Great adding and subtracting!" },
        { text: "$6", correct: false, feedback: "$6 is what you spent. 10 − 6 = $4 left." },
      ] },
      { prompt: "An ad says “The BEST toy EVER!” What does a smart shopper do?", options: [
        { text: "Think: do I need it? Is it worth the price?", correct: true, feedback: "Ads try to make you want things. Think first!" },
        { text: "Buy it right away", correct: false, feedback: "Ads are made to make you want things. Stop and think first." },
      ] },
      { prompt: "Two juice boxes are the same size. One is $1, one is $2. Which is the better deal?", options: [
        { text: "The $1 one", correct: true, feedback: "Same amount, lower price = better deal." },
        { text: "The $2 one", correct: false, feedback: "They're the same size, so the $1 one saves money." },
      ] },
    ],
    iCan: ["I can make a shopping list.", "I can add up prices.", "I can stay inside a budget."],
    mission: { title: "Shopping helper", text: "Help a grown-up with a small shopping list. Find the prices and add them up together." },
    grownUps: { text: "Let children practice budgeting with small, real amounts: a snack budget, picnic shopping or a birthday gift. Talk about advertising (“What does this ad want you to feel?”) and comparing prices for the same amount. Budgeting and consumer decision-making are core topics in national financial education standards.", sources: ["Jump$tart National Standards for Personal Financial Education", "CFPB — Money as You Grow"] },
  },
];
