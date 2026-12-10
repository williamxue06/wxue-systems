import { describe, expect, it } from "vitest";
import { emptyRow, setsToday, toDrafts, validatePlan, type Plan, type RowDraft } from "./plans";
import type { Entry } from "./log";

const bench: RowDraft = { exercise: " Bench press ", weight: "135", reps: "8", sets: "3" };
const dips: RowDraft = { exercise: "Dips", weight: "0", reps: "10", sets: "3" };
const existing: Plan[] = [{ id: "p1", name: "Leg Day", exercises: [] }];

describe("S6: validatePlan", () => {
  it("accepts a valid plan and returns trimmed, typed values", () => {
    const { errors, plan } = validatePlan("  Chest Day ", [bench, dips], existing);
    expect(errors).toEqual({ rows: {} });
    expect(plan).toEqual({
      name: "Chest Day",
      exercises: [
        { exercise: "Bench press", targetWeightLb: 135, targetReps: 8, targetSets: 3 },
        { exercise: "Dips", targetWeightLb: 0, targetReps: 10, targetSets: 3 },
      ],
    });
  });

  it("rejects a blank or too-long name", () => {
    expect(validatePlan("   ", [bench], []).errors.name).toBeDefined();
    expect(validatePlan("x".repeat(41), [bench], []).errors.name).toBeDefined();
    expect(validatePlan("x".repeat(41), [bench], []).plan).toBeUndefined();
  });

  it("rejects a name already used by another plan, ignoring capital letters", () => {
    expect(validatePlan("leg day", [bench], existing).errors.name).toContain("already");
  });

  it("requires 1 to 30 exercises", () => {
    expect(validatePlan("Empty", [], []).errors.list).toBeDefined();
    expect(validatePlan("Huge", Array(31).fill(bench), []).errors.list).toBeDefined();
    expect(validatePlan("Full", Array(30).fill(bench), []).plan?.exercises).toHaveLength(30);
  });

  it("flags each invalid field on the row where it happens", () => {
    const bad: RowDraft = { exercise: "", weight: "2000.001", reps: "1.5", sets: "21" };
    const { errors, plan } = validatePlan("Bad", [bench, bad], []);
    expect(plan).toBeUndefined();
    expect(errors.rows[0]).toBeUndefined();
    expect(Object.keys(errors.rows[1]).sort()).toEqual(["exercise", "reps", "sets", "weight"]);
  });

  it("rejects 0 sets and accepts 1 and 20", () => {
    expect(validatePlan("A", [{ ...bench, sets: "0" }], []).errors.rows[0]?.sets).toBeDefined();
    expect(validatePlan("A", [{ ...bench, sets: "1" }], []).plan).toBeDefined();
    expect(validatePlan("A", [{ ...bench, sets: "20" }], []).plan).toBeDefined();
  });

  it("round-trips a saved plan into editor rows", () => {
    const plan: Plan = { id: "p2", name: "Chest", exercises: [{ exercise: "Dips", targetWeightLb: 0, targetReps: 10, targetSets: 3 }] };
    expect(toDrafts(plan)).toEqual([dips]);
    expect(emptyRow()).toEqual({ exercise: "", weight: "", reps: "", sets: "3" });
  });
});

describe("S6: setsToday", () => {
  const now = new Date(2026, 11, 10, 18, 0);
  const at = (exercise: string, date: Date): Entry => ({ id: crypto.randomUUID(), exercise, weightLb: 135, reps: 8, createdAt: date.toISOString() });

  it("counts today's sets whose exercise matches, ignoring capital letters and extra spaces", () => {
    const entries = [
      at("Bench press", new Date(2026, 11, 10, 17, 0)),
      at("  bench   PRESS ", new Date(2026, 11, 10, 17, 5)),
      at("Bench press", new Date(2026, 11, 9, 17, 0)), // yesterday
      at("Incline bench press", new Date(2026, 11, 10, 17, 10)), // different exercise
    ];
    expect(setsToday(entries, "Bench Press", now)).toBe(2);
  });

  it("returns 0 when nothing matches", () => {
    expect(setsToday([], "Squat", now)).toBe(0);
  });
});
