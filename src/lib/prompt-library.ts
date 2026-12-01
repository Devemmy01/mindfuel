import { REFLECTION_PROMPTS, type DailyPrompt } from "@/lib/dailyPrompts";

/**
 * The public prompt library (/prompts): every reflection prompt grouped into
 * categories, each with a readable URL. The internal category keys in
 * dailyPrompts.ts are loose, so the public names describe what is actually in
 * each set and use the words people search for.
 */

export type PromptCategoryKey = DailyPrompt["category"];

export interface PromptCategory {
  key: PromptCategoryKey;
  slug: string;
  /** Short label for chips and cards. */
  name: string;
  /** Page heading and search title. */
  title: string;
  /** Meta description. */
  description: string;
  /** Opening paragraph on the category page. */
  intro: string;
  /** Short ways into a question from this set. */
  angles: string[];
  /** Brand palette accent for the category's chips and cards. */
  accent: string;
}

// Accents come from the share-card palette, so the library matches the cards
// people already download.
export const PROMPT_CATEGORIES: PromptCategory[] = [
  {
    key: "heart",
    slug: "deep-questions",
    name: "Deep questions",
    title: "Deep Questions to Ask Yourself",
    description: "Deep questions to ask yourself about the people you love, what you carry, and what matters most. Answer one today and see how others answered.",
    intro: "Questions for the quieter moments: the people who shaped you, the things you're still carrying, and the moments that changed how you see the world. Take one slowly. There are no wrong answers, only honest ones.",
    angles: [
      "Start with the first person or moment that comes to mind, before you second-guess it.",
      "Write what you felt then, and then what you feel about it now.",
      "End with one thing you'd like to do or say because of it.",
    ],
    accent: "#7c3aed",
  },
  {
    key: "growth",
    slug: "self-reflection-questions",
    name: "Self-reflection",
    title: "Self-Reflection Questions for Personal Growth",
    description: "Self-reflection questions that help you understand how you're changing, what you want next, and the small step to take today.",
    intro: "Questions that help you notice how you're growing: what you understand now that you didn't before, what you're avoiding, and who you want to become. Answer one a day and you'll have a record of your own growth.",
    angles: [
      "Answer as if you were advising a close friend in your position.",
      "Compare where you are now with where you were a year ago.",
      "Finish with the smallest next step you could take this week.",
    ],
    accent: "#00a855",
  },
  {
    key: "habits",
    slug: "daily-journal-prompts",
    name: "Daily journal",
    title: "Daily Journal Prompts for Better Habits",
    description: "Quick daily journal prompts for tracking habits, small wins and how you spent today. Two minutes a day, one honest answer.",
    intro: "Short, end-of-day prompts for building better habits: what you did for your future self, what you skipped, and the small wins worth counting. They take two minutes, and they add up.",
    angles: [
      "Keep it to one or two sentences. Consistency beats length.",
      "Name one specific thing you did, not a general feeling.",
      "Note what you'd repeat tomorrow and what you'd change.",
    ],
    accent: "#ff6719",
  },
  {
    key: "life",
    slug: "get-to-know-yourself-questions",
    name: "Get to know yourself",
    title: "Get-to-Know-Yourself Questions",
    description: "Playful, revealing get-to-know-yourself questions about your tastes, quirks and everyday life. Find out what your answers say about you.",
    intro: "Light questions with surprisingly revealing answers: your quirks, your tastes, the small things that say a lot about you. Great for journaling when you don't feel like going deep, or for getting to know someone new.",
    angles: [
      "Go with your first instinct, then add the reason behind it.",
      "Add a quick story or example that proves your answer.",
      "Ask yourself whether your answer would have been different five years ago.",
    ],
    accent: "#0ea5e9",
  },
  {
    key: "fun",
    slug: "fun-questions-to-ask",
    name: "Fun questions",
    title: "Fun Questions to Ask Yourself and Your Friends",
    description: "Fun questions to ask yourself or your friends, from guilty pleasures to the worst first job. Answer one and read everyone else's answers.",
    intro: "Easy, fun questions that make reflecting feel less like homework: the show you can quote too much of, the smell that stresses you out, the excuses you use to skip a call. Perfect for a quick daily habit or a group chat.",
    angles: [
      "Tell the story behind your answer. That's where the fun is.",
      "Be specific: name the show, the place, the person.",
      "Ask a friend the same question and compare answers.",
    ],
    accent: "#f43f5e",
  },
  {
    key: "social",
    slug: "questions-to-ask-friends",
    name: "Questions to ask friends",
    title: "Questions to Ask Friends (Including Would You Rather)",
    description: "Questions to ask friends, including would-you-rather and this-or-that picks, that spark great conversations. Answer one and see how others chose.",
    intro: "Questions made for sharing: would-you-rather dilemmas, this-or-that picks and the kind of questions that keep a conversation going. Answer them yourself first, then bring them to your next dinner or group chat.",
    angles: [
      "Pick a side quickly, then explain what made it an easy (or hard) call.",
      "Think about what your answer says about what you value.",
      "Guess how your closest friend would answer, then ask them.",
    ],
    accent: "#facc15",
  },
  {
    key: "talk",
    slug: "conversation-starters",
    name: "Conversation starters",
    title: "Conversation Starters That Go Beyond Small Talk",
    description: "Conversation starters that go beyond small talk, for friends, family, dates and new people. Try one on yourself first.",
    intro: "Conversation starters that skip the small talk, for dinner tables, first meetings and long catch-ups. Answering them yourself first is a good way to find out what you'd love to talk about.",
    angles: [
      "Answer it the way you'd say it out loud to a friend.",
      "Add the question you'd ask back.",
      "Note who you'd most like to hear answer it.",
    ],
    accent: "#14b8a6",
  },
  {
    key: "hypothetical",
    slug: "everyday-life-questions",
    name: "Everyday life",
    title: "Everyday Life Questions: Chores, Habits and Little Wins",
    description: "Relatable everyday life questions about chores, routines, small victories and the funny bits in between. Answer one and laugh at the replies.",
    intro: "Relatable questions about the everyday: chores you dodge, routines you swear by, tiny victories and small disasters. The ordinary stuff is where a lot of life happens, and it's often the funniest to reflect on.",
    angles: [
      "Pick the most recent example, not the most impressive one.",
      "Notice what it says about how you handle the boring parts of life.",
      "Share the trick or hack you'd pass on to someone else.",
    ],
    accent: "#84cc16",
  },
  {
    key: "confession",
    slug: "confession-questions",
    name: "Confessions",
    title: "Confession Questions: Honest Things to Admit",
    description: "Lighthearted confession questions about cravings, bad ideas and strong opinions. Admit something small and read what everyone else confessed.",
    intro: "Lighthearted confessions: the snack you still crave, the bad idea you talked yourself into, the strong opinion you hold about socks with sandals. Small admissions that are easy to write and fun to read.",
    angles: [
      "Admit it plainly first, then explain yourself.",
      "Add what you'd do differently, or why you'd do it again.",
      "Keep it kind: the best confessions are about yourself.",
    ],
    accent: "#ec4899",
  },
  {
    key: "humor",
    slug: "funny-questions",
    name: "Funny questions",
    title: "Funny Questions With Hilarious Answers",
    description: "Funny questions about embarrassing moments, childhood lies and dramatic exits. Write your story and read the community's best answers.",
    intro: "Questions that bring out your funniest stories: the dramatic exit, the lie you believed as a kid, the moment you felt 85 years old. Writing them down is a great reminder not to take life too seriously.",
    angles: [
      "Set the scene in one line, then get to the punchline.",
      "Include the reaction of whoever else was there.",
      "Say what you learned, even if it's just 'never again'.",
    ],
    accent: "#f59e0b",
  },
  {
    key: "pop",
    slug: "pop-culture-questions",
    name: "Pop culture",
    title: "Pop Culture Questions About Movies, Music and Memes",
    description: "Pop culture questions about the movies, songs, books and memes that shaped you. Share your picks and discover new favorites from others.",
    intro: "Questions about the movies, music, books, shows and memes that live in your head rent-free. Your favorites say a lot about you, and other people's answers are a great source of new recommendations.",
    angles: [
      "Name the exact title and the moment that stuck with you.",
      "Say when it came into your life and why it landed then.",
      "Recommend it to someone in one line.",
    ],
    accent: "#a855f7",
  },
];

const byKey = new Map(PROMPT_CATEGORIES.map((category) => [category.key, category]));
const bySlug = new Map(PROMPT_CATEGORIES.map((category) => [category.slug, category]));
const byId = new Map(REFLECTION_PROMPTS.map((prompt) => [prompt.id, prompt]));

const promptsByCategory = new Map<PromptCategoryKey, DailyPrompt[]>();
for (const prompt of REFLECTION_PROMPTS) {
  const list = promptsByCategory.get(prompt.category) || [];
  list.push(prompt);
  promptsByCategory.set(prompt.category, list);
}

export const PROMPT_TOTAL = REFLECTION_PROMPTS.length;

export function categoryForKey(key: PromptCategoryKey): PromptCategory {
  return byKey.get(key)!;
}

export function categoryForSlug(slug: string): PromptCategory | undefined {
  return bySlug.get(slug);
}

export function promptsInCategory(key: PromptCategoryKey): DailyPrompt[] {
  return promptsByCategory.get(key) || [];
}

export function promptById(id: string): DailyPrompt | undefined {
  return byId.get(id);
}

/** URL-safe words from a question, kept short enough to read in a link. */
export function slugifyQuestion(question: string, maxWords = 10) {
  return question
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .split(/\s+/)
    .slice(0, maxWords)
    .join("-");
}

/** The prompt's own segment: readable words, then its id (which is what resolves it). */
export function promptSlug(prompt: Pick<DailyPrompt, "id" | "question">) {
  const words = slugifyQuestion(prompt.question);
  return words ? `${words}-${prompt.id}` : prompt.id;
}

export function promptPath(prompt: DailyPrompt) {
  return `/prompts/${categoryForKey(prompt.category).slug}/${promptSlug(prompt)}`;
}

export function categoryPath(category: PromptCategory) {
  return `/prompts/${category.slug}`;
}

/** Resolves a prompt from its URL segment by the id after the last hyphen. */
export function promptFromSlug(slug: string): DailyPrompt | undefined {
  const id = slug.slice(slug.lastIndexOf("-") + 1);
  return promptById(id);
}

/** The prompts either side of this one in its category, wrapping around. */
export function neighbours(prompt: DailyPrompt) {
  const list = promptsInCategory(prompt.category);
  const index = list.findIndex((item) => item.id === prompt.id);
  return {
    previous: list[(index - 1 + list.length) % list.length],
    next: list[(index + 1) % list.length],
  };
}

/** A few other questions from the same category, starting after this one. */
export function relatedPrompts(prompt: DailyPrompt, count = 6) {
  const list = promptsInCategory(prompt.category);
  const index = list.findIndex((item) => item.id === prompt.id);
  const related: DailyPrompt[] = [];
  for (let step = 2; related.length < count && step < list.length; step += 1) {
    related.push(list[(index + step) % list.length]);
  }
  return related;
}

export function randomPrompt(categoryKey?: PromptCategoryKey, excludeId?: string) {
  const list = categoryKey ? promptsInCategory(categoryKey) : REFLECTION_PROMPTS;
  if (list.length === 0) return undefined;
  let pick = list[Math.floor(Math.random() * list.length)];
  for (let tries = 0; pick.id === excludeId && list.length > 1 && tries < 5; tries += 1) {
    pick = list[Math.floor(Math.random() * list.length)];
  }
  return pick;
}

/** A tinted background for an accent, as an rgba() string. */
export function accentTint(hex: string, alpha: number) {
  const value = parseInt(hex.slice(1), 16);
  return `rgba(${(value >> 16) & 255}, ${(value >> 8) & 255}, ${value & 255}, ${alpha})`;
}

/** Readable text colour on a solid accent fill. */
export function accentForeground(hex: string) {
  const value = parseInt(hex.slice(1), 16);
  const [r, g, b] = [(value >> 16) & 255, (value >> 8) & 255, value & 255].map((channel) => {
    const c = channel / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  // Pick whichever of near-black or white contrasts more.
  return (luminance + 0.05) / 0.05 > 1.05 / (luminance + 0.05) ? "#111113" : "#ffffff";
}
