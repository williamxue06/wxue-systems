import { describe, expect, it } from "vitest";
import type { Entry } from "./log";
import { addDays, dayKey, exerciseNames, mondayOf, progressPoints, weeklyStats } from "./stats";

const set = (id: string, exercise: string, weightLb: number, reps: number, createdAt: string): Entry =>
  ({ id, exercise, weightLb, reps, createdAt });
const UTC = "UTC";

describe("S9: weekly statistics (Monday to Sunday)", () => {
  // Wednesday, December 16, 2026
  const now = new Date("2026-12-16T15:00:00Z");

  it("finds Monday for every day of the week, including Sunday", () => {
    expect(mondayOf("2026-12-14")).toBe("2026-12-14"); // Monday
    expect(mondayOf("2026-12-16")).toBe("2026-12-14"); // Wednesday
    expect(mondayOf("2026-12-20")).toBe("2026-12-14"); // Sunday belongs to the week before it
    expect(mondayOf("2026-12-21")).toBe("2026-12-21");
    expect(mondayOf("2027-01-01")).toBe("2026-12-28"); // across a year boundary
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
  });

  it("counts workout days, sets, reps and volume (weight × reps) for this week only", () => {
    const entries = [
      set("a", "Bench", 135, 8, "2026-12-14T10:00:00Z"),   // Monday
      set("b", "Bench", 135, 6, "2026-12-14T10:05:00Z"),   // same day: one workout
      set("c", "Squat", 225.5, 5, "2026-12-16T09:00:00Z"), // Wednesday
      set("d", "Squat", 225, 5, "2026-12-13T23:59:00Z"),   // last Sunday: excluded
      set("e", "Squat", 225, 5, "2026-12-21T00:00:00Z"),   // next Monday: excluded
    ];
    expect(weeklyStats(entries, now, UTC)).toEqual({
      start: "2026-12-14", end: "2026-12-20", workouts: 2, sets: 3, reps: 19,
      volumeLb: 135 * 8 + 135 * 6 + 225.5 * 5,
    });
  });

  it("counts bodyweight sets (0 lb) as sets and reps but adds no volume", () => {
    const s = weeklyStats([set("a", "Pull ups", 0, 10, "2026-12-15T10:00:00Z")], now, UTC);
    expect(s).toMatchObject({ workouts: 1, sets: 1, reps: 10, volumeLb: 0 });
  });

  it("shows zeros when nothing was logged this week", () => {
    expect(weeklyStats([], now, UTC)).toMatchObject({ workouts: 0, sets: 0, reps: 0, volumeLb: 0 });
  });

  it("uses the lifter's time zone, so a late Sunday set in Los Angeles stays in that week", () => {
    // 2026-12-21 05:00 UTC is still Sunday, December 20, at 9 pm in Los Angeles.
    const late = set("a", "Bench", 100, 5, "2026-12-21T05:00:00Z");
    expect(dayKey(late.createdAt, "America/Los_Angeles")).toBe("2026-12-20");
    expect(weeklyStats([late], now, "America/Los_Angeles").sets).toBe(1);
    expect(weeklyStats([late], now, UTC).sets).toBe(0);
  });
});

describe("S8: progress chart data", () => {
  const entries = [
    set("1", "Bench press", 135, 8, "2026-12-01T10:00:00Z"),
    set("2", "bench  press", 145, 5, "2026-12-01T10:10:00Z"), // same exercise, heavier: wins the day
    set("3", "Bench press", 140, 6, "2026-12-03T10:00:00Z"),
    set("4", "Bench press", 140, 8, "2026-12-03T10:10:00Z"),  // same weight, more reps: wins the tie
    set("5", "Squat", 225, 5, "2026-12-04T10:00:00Z"),
  ];

  it("plots one point per day, the heaviest set, oldest first, ignoring capitals and extra spaces", () => {
    expect(progressPoints(entries, "BENCH PRESS", UTC)).toEqual([
      { day: "2026-12-01", weightLb: 145, reps: 5 },
      { day: "2026-12-03", weightLb: 140, reps: 8 },
    ]);
  });

  it("returns no points for an exercise that was never logged", () => {
    expect(progressPoints(entries, "Deadlift", UTC)).toEqual([]);
  });

  it("lists each exercise once, most recently logged first", () => {
    expect(exerciseNames(entries)).toEqual(["Squat", "Bench press"]);
  });
});
