import { randomId } from "@/lib/random";
import type { DiaryEntry, DiaryMood } from "@/lib/types";

export interface DiaryField {
  id: string;
  label: string;
  placeholder: string;
}

export interface DiaryTemplate {
  id: string;
  name: string;
  description: string;
  emoji: string;
  fields: DiaryField[];
}

export const DIARY_TEMPLATES: DiaryTemplate[] = [
  {
    id: "daily", name: "My Daily Diary", emoji: "📔", description: "Ten little prompts to capture your whole day.",
    fields: [
      { id: "learned", label: "Today I learned…", placeholder: "Something new from school, a book or a friend" },
      { id: "favorite", label: "My favorite thing today…", placeholder: "The best part of my day" },
      { id: "discovered", label: "Something new I discovered…", placeholder: "Did you notice anything surprising?" },
      { id: "difficult", label: "Something I found difficult…", placeholder: "It's okay — hard things help us grow" },
      { id: "solved", label: "What I did to solve it…", placeholder: "Did you try again, ask for help, or take a break?" },
      { id: "achievement", label: "My best achievement today…", placeholder: "Big or small, it counts!" },
      { id: "kind", label: "Something kind I did…", placeholder: "Helping, sharing, a kind word" },
      { id: "thankful", label: "Something I am thankful for…", placeholder: "A person, a place, a moment" },
      { id: "goal", label: "My goal for tomorrow…", placeholder: "One thing I'd like to do" },
    ],
  },
  {
    id: "school", name: "School Day Diary", emoji: "🎒", description: "Remember what happened at school.",
    fields: [
      { id: "learned", label: "What did I learn at school?", placeholder: "Today in class…" },
      { id: "favoriteSubject", label: "What was my favorite subject?", placeholder: "And why?" },
      { id: "homework", label: "What homework do I have?", placeholder: "Subject and when it's due" },
      { id: "askTeacher", label: "What question would I like to ask my teacher?", placeholder: "I'm curious about…" },
    ],
  },
  {
    id: "reflection", name: "Learning Reflection", emoji: "🧠", description: "Think about how you learn.",
    fields: [
      { id: "understood", label: "What did I understand?", placeholder: "I now know how to…" },
      { id: "challenging", label: "What was challenging?", placeholder: "The tricky part was…" },
      { id: "practiceAgain", label: "What would I like to practice again?", placeholder: "Next time I'll practice…" },
      { id: "explain", label: "What new thing can I explain to someone?", placeholder: "I could teach…" },
    ],
  },
  {
    id: "weekend", name: "Weekend Diary", emoji: "🌈", description: "Adventures outside school.",
    fields: [
      { id: "explored", label: "What did I explore?", placeholder: "Places, books, games…" },
      { id: "built", label: "What did I build or create?", placeholder: "A drawing, a fort, a story…" },
      { id: "learnedOutside", label: "What did I learn outside school?", placeholder: "From family, friends or nature" },
      { id: "tryNext", label: "What would I like to try next?", placeholder: "Next weekend I want to…" },
    ],
  },
  {
    id: "gratitude", name: "Gratitude & Wellbeing", emoji: "💛", description: "Notice the good things.",
    fields: [
      { id: "thankful", label: "One thing I am thankful for", placeholder: "I'm grateful for…" },
      { id: "smile", label: "Something that made me smile", placeholder: "It made me smile when…" },
      { id: "didWell", label: "Something I did well", placeholder: "I'm proud that…" },
      { id: "improve", label: "Something I want to improve", placeholder: "I'd like to get better at…" },
    ],
  },
];

export const REFLECTION_PROMPTS = [
  "If today were a color, what color would it be? Why?",
  "What's a question you wondered about today?",
  "Who made you laugh today?",
  "What would you tell your future self about today?",
  "What's something you noticed outside?",
  "If you could teach the class one thing, what would it be?",
  "What did you do today that took courage?",
  "What's a mistake that taught you something?",
];

export const MOODS: { id: DiaryMood; emoji: string; label: string }[] = [
  { id: "amazing", emoji: "🤩", label: "Amazing" },
  { id: "happy", emoji: "😊", label: "Happy" },
  { id: "calm", emoji: "😌", label: "Calm" },
  { id: "okay", emoji: "🙂", label: "Okay" },
  { id: "tired", emoji: "🥱", label: "Tired" },
  { id: "worried", emoji: "😟", label: "Worried" },
  { id: "sad", emoji: "😢", label: "Sad" },
  { id: "frustrated", emoji: "😤", label: "Frustrated" },
];

export const STICKERS = ["⭐", "🌈", "🚀", "🦄", "🐢", "🌻", "🎨", "⚽", "🎵", "📚", "🧩", "🍕", "🐶", "🦋", "🌙", "🏆"];
export const SUBJECT_TAGS = ["math", "reading", "writing", "science", "social studies", "art", "music", "sports", "coding", "nature", "family", "friends"];

export function getTemplate(id: string): DiaryTemplate {
  return DIARY_TEMPLATES.find((t) => t.id === id) ?? DIARY_TEMPLATES[0];
}

export function newDiaryEntry(templateId: string, date: string, now: number): DiaryEntry {
  return { id: `dia_${randomId(12)}`, date, templateId, fields: {}, freeWrite: "", tags: [], stickers: [], createdAt: now, updatedAt: now };
}

export function entryHasContent(e: DiaryEntry): boolean {
  return Object.values(e.fields).some((v) => v.trim()) || !!e.freeWrite.trim() || !!e.mood || !!e.drawing || e.stickers.length > 0;
}

/** Case-insensitive search over fields, free writing, tags and template names. */
export function searchDiary(entries: DiaryEntry[], query: string, templateId: string): DiaryEntry[] {
  const q = query.trim().toLowerCase();
  return entries.filter((e) => {
    if (templateId !== "all" && e.templateId !== templateId) return false;
    if (!q) return true;
    const hay = [...Object.values(e.fields), e.freeWrite, ...e.tags, e.mood ?? "", getTemplate(e.templateId).name, e.date].join(" \n ").toLowerCase();
    return hay.includes(q);
  });
}
