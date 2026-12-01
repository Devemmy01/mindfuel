import { describe, expect, it } from "vitest";
import { computeRecap, countWords, isRecapSeason, longestRun, recapYear, type RecapPost } from "@/lib/recap";

// Local-time timestamps, so the tests hold in any timezone.
const at = (y: number, m: number, d: number, h = 20) => new Date(y, m, d, h).toISOString();
const post = (t: string, extra: Partial<RecapPost> = {}): RecapPost => ({ t, w: 10, l: 0, c: 0, p: false, ...extra });

describe("recap year and season", () => {
  it("covers the current year in December and the previous one in January", () => {
    expect(recapYear(new Date(2026, 11, 1))).toBe(2026);
    expect(recapYear(new Date(2027, 0, 15))).toBe(2026);
    expect(recapYear(new Date(2026, 5, 1))).toBe(2026);
  });

  it("is only in season in December and January", () => {
    expect(isRecapSeason(new Date(2026, 11, 1))).toBe(true);
    expect(isRecapSeason(new Date(2027, 0, 31))).toBe(true);
    expect(isRecapSeason(new Date(2027, 1, 1))).toBe(false);
  });
});

describe("longestRun", () => {
  it("counts consecutive calendar days, ignoring several posts on one day", () => {
    const dates = [new Date(2026, 2, 1, 9), new Date(2026, 2, 1, 22), new Date(2026, 2, 2), new Date(2026, 2, 3), new Date(2026, 2, 5)];
    expect(longestRun(dates)).toBe(3);
  });

  it("keeps a run across a month boundary and is zero for no posts", () => {
    expect(longestRun([new Date(2026, 0, 31), new Date(2026, 1, 1), new Date(2026, 1, 2)])).toBe(3);
    expect(longestRun([])).toBe(0);
  });
});

describe("computeRecap", () => {
  it("only counts reflections from the requested year", () => {
    const stats = computeRecap([post(at(2025, 11, 31)), post(at(2026, 0, 1)), post(at(2027, 0, 1))], 2026);
    expect(stats.reflections).toBe(1);
    expect(stats.months[0]).toBe(1);
  });

  it("adds up words, prompts, likes and comments, and finds the busiest month", () => {
    const stats = computeRecap(
      [
        post(at(2026, 4, 1), { w: 30, l: 2, c: 1, p: true }),
        post(at(2026, 4, 2), { w: 20, l: 3, p: true }),
        post(at(2026, 6, 9), { w: 5 }),
      ],
      2026,
    );
    expect(stats).toMatchObject({ words: 55, promptsAnswered: 2, likesReceived: 5, commentsReceived: 1, activeDays: 3, longestStreak: 2 });
    expect(stats.topMonth).toEqual({ index: 4, count: 2 });
  });

  it("names the time of day people reflect most and picks a persona", () => {
    const night = computeRecap([post(at(2026, 1, 1, 23)), post(at(2026, 1, 3, 1)), post(at(2026, 1, 5, 9))], 2026);
    expect(night.timeOfDay).toBe("night");
    expect(night.persona.title).toBe("The Night Owl");

    const streak = computeRecap(Array.from({ length: 14 }, (_, i) => post(at(2026, 3, 1 + i))), 2026);
    expect(streak.persona.title).toBe("The Unstoppable");
  });

  it("returns empty stats for a year with no reflections", () => {
    const stats = computeRecap([], 2026);
    expect(stats).toMatchObject({ reflections: 0, activeDays: 0, longestStreak: 0, topMonth: null, timeOfDay: null });
    expect(stats.persona.title).toBe("The Beginner");
  });
});

describe("countWords", () => {
  it("ignores the stored prompt prefix", () => {
    expect(countWords('Reflecting on: "What made you smile?"\n\nMy dog did, twice.')).toBe(4);
    expect(countWords("  ")).toBe(0);
  });
});
