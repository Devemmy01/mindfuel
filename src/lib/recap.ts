/**
 * "Your year in reflection": turns a member's raw activity for one year into
 * the stats the recap page and share card show. Pure functions, so every
 * day-based number uses the viewer's own timezone (the server only sends
 * timestamps) and can be unit-tested.
 */

export interface RecapPost {
  /** ISO timestamp the reflection was created. */
  t: string;
  /** Word count of the answer (not the stored prompt prefix). */
  w: number;
  /** Likes and comments it received. */
  l: number;
  c: number;
  /** Whether it answered a prompt. */
  p: boolean;
}

export interface RecapResponse {
  year: number;
  user: { name: string; username?: string; image?: string; firebaseId: string };
  posts: RecapPost[];
  hashtags: Array<{ tag: string; count: number }>;
  topPost: { id: string; body: string; prompt: string | null; likes: number; comments: number; createdAt: string } | null;
  likesGiven: number;
  commentsWritten: number;
  newFollowers: number;
}

export type TimeOfDay = "morning" | "afternoon" | "evening" | "night";

export interface RecapStats {
  reflections: number;
  activeDays: number;
  longestStreak: number;
  words: number;
  promptsAnswered: number;
  likesReceived: number;
  commentsReceived: number;
  /** Reflections per month, January first. */
  months: number[];
  topMonth: { index: number; count: number } | null;
  favouriteWeekday: { index: number; count: number } | null;
  timeOfDay: TimeOfDay | null;
  persona: { title: string; line: string };
}

export const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
export const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

/**
 * The year a recap covers right now: the current year from December, the year
 * just finished during January. Outside that window it is still the current
 * year (for anyone who opens /recap directly).
 */
export function recapYear(now = new Date()) {
  return now.getMonth() === 0 ? now.getFullYear() - 1 : now.getFullYear();
}

/** Recap season: December and January, when the app invites people to look back. */
export function isRecapSeason(now = new Date()) {
  return now.getMonth() === 11 || now.getMonth() === 0;
}

function localDayKey(date: Date) {
  return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
}

/** Longest run of consecutive calendar days in a set of local dates. */
export function longestRun(dates: Date[]) {
  const days = [...new Set(dates.map((date) => new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime()))].sort(
    (a, b) => a - b,
  );
  let best = 0;
  let run = 0;
  let previous: number | null = null;
  for (const day of days) {
    // Compare calendar days, not 24h gaps, so daylight-saving shifts don't break a run.
    const expected = previous === null ? null : new Date(previous);
    if (expected) expected.setDate(expected.getDate() + 1);
    run = expected && expected.getTime() === day ? run + 1 : 1;
    best = Math.max(best, run);
    previous = day;
  }
  return best;
}

function timeOfDayFor(hour: number): TimeOfDay {
  if (hour >= 5 && hour < 12) return "morning";
  if (hour >= 12 && hour < 17) return "afternoon";
  if (hour >= 17 && hour < 21) return "evening";
  return "night";
}

function maxIndex(values: number[]) {
  let index = -1;
  let count = 0;
  values.forEach((value, i) => {
    if (value > count) {
      index = i;
      count = value;
    }
  });
  return index === -1 ? null : { index, count };
}

const PERSONAS: Record<TimeOfDay, { title: string; line: string }> = {
  morning: { title: "The Early Riser", line: "You did your best thinking before the day got loud." },
  afternoon: { title: "The Midday Thinker", line: "You found room to reflect right in the middle of things." },
  evening: { title: "The Evening Reflector", line: "You closed your days by making sense of them." },
  night: { title: "The Night Owl", line: "Your clearest thoughts arrived after dark." },
};

function personaFor(stats: Omit<RecapStats, "persona">) {
  if (stats.longestStreak >= 14) {
    return { title: "The Unstoppable", line: `A ${stats.longestStreak}-day streak. You kept showing up, again and again.` };
  }
  if (stats.reflections >= 5 && stats.words / stats.reflections >= 60) {
    return { title: "The Deep Diver", line: "You didn't just answer. You went all the way in." };
  }
  if (stats.reflections >= 5 && stats.promptsAnswered / stats.reflections >= 0.7) {
    return { title: "The Question Collector", line: "Give you a good question and you'll give it an honest answer." };
  }
  if (stats.timeOfDay) return PERSONAS[stats.timeOfDay];
  return { title: "The Beginner", line: "Every habit starts with a first honest answer." };
}

/** Computes the recap for `year` in the viewer's local timezone. */
export function computeRecap(posts: RecapPost[], year: number): RecapStats {
  const inYear = posts
    .map((post) => ({ ...post, date: new Date(post.t) }))
    .filter((post) => !Number.isNaN(post.date.getTime()) && post.date.getFullYear() === year);

  const months = Array.from({ length: 12 }, () => 0);
  const weekdays = Array.from({ length: 7 }, () => 0);
  const hours: Record<TimeOfDay, number> = { morning: 0, afternoon: 0, evening: 0, night: 0 };
  for (const post of inYear) {
    months[post.date.getMonth()] += 1;
    weekdays[post.date.getDay()] += 1;
    hours[timeOfDayFor(post.date.getHours())] += 1;
  }
  const topTime = (Object.entries(hours) as Array<[TimeOfDay, number]>).sort((a, b) => b[1] - a[1])[0];

  const base = {
    reflections: inYear.length,
    activeDays: new Set(inYear.map((post) => localDayKey(post.date))).size,
    longestStreak: longestRun(inYear.map((post) => post.date)),
    words: inYear.reduce((sum, post) => sum + post.w, 0),
    promptsAnswered: inYear.filter((post) => post.p).length,
    likesReceived: inYear.reduce((sum, post) => sum + post.l, 0),
    commentsReceived: inYear.reduce((sum, post) => sum + post.c, 0),
    months,
    topMonth: maxIndex(months),
    favouriteWeekday: maxIndex(weekdays),
    timeOfDay: topTime && topTime[1] > 0 ? topTime[0] : null,
  };
  return { ...base, persona: personaFor(base) };
}

/** Words in a reflection's answer, ignoring the stored "Reflecting on" prefix. */
export function countWords(text: string) {
  const body = text.replace(/^Reflecting on: "[\s\S]*?"\n\n/, "").trim();
  return body ? body.split(/\s+/).length : 0;
}
