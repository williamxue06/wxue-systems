import { describe, expect, it, vi } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import { checkEdit, updateSet } from "./supabase";

/** A stand-in for the Supabase client that records the update and returns the rows we choose. */
function fakeClient(rows: { id: string }[] | null, error: unknown = null) {
  const calls: { table?: string; update?: unknown; eq: [string, string][] } = { eq: [] };
  const builder = {
    update(values: unknown) { calls.update = values; return builder; },
    eq(col: string, val: string) { calls.eq.push([col, val]); return builder; },
    select: vi.fn().mockResolvedValue({ data: rows, error }),
  };
  const client = { from(table: string) { calls.table = table; return builder; } } as unknown as SupabaseClient;
  return { client, calls };
}

describe("S10: edit a saved set", () => {
  it("accepts valid changes and trims the exercise name", () => {
    expect(checkEdit({ exercise: "  Incline bench ", weight: "102.5", reps: "8" }))
      .toEqual({ errors: {}, changes: { exercise: "Incline bench", weightLb: 102.5, reps: 8 } });
  });

  it("rejects invalid values with the S1 rules and returns nothing to save", () => {
    const { errors, changes } = checkEdit({ exercise: " ", weight: "2000.001", reps: "0" });
    expect(Object.keys(errors).sort()).toEqual(["exercise", "reps", "weight"]);
    expect(changes).toBeUndefined();
  });

  it("still accepts 0 lb for bodyweight exercises", () => {
    expect(checkEdit({ exercise: "Dips", weight: "0", reps: "12" }).changes?.weightLb).toBe(0);
  });

  it("sends only exercise, weight and reps, limited to this owner's set", async () => {
    const { client, calls } = fakeClient([{ id: "set-1" }]);
    await updateSet("owner-1", "set-1", { exercise: "Squat", weightLb: 230, reps: 5 }, client);
    expect(calls.table).toBe("exercise_sets");
    expect(calls.update).toEqual({ exercise: "Squat", weight_lb: 230, reps: 5 });
    expect(calls.eq).toEqual([["owner_id", "owner-1"], ["id", "set-1"]]);
  });

  it("fails when no row was changed, which is what row level security does for another person's set", async () => {
    const { client } = fakeClient([]);
    await expect(updateSet("owner-1", "someone-elses-set", { exercise: "Squat", weightLb: 230, reps: 5 }, client))
      .rejects.toThrow("not found");
  });

  it("passes a database error through so the screen can keep the edits and show a message", async () => {
    const { client } = fakeClient(null, { message: "new row violates row-level security policy" });
    await expect(updateSet("owner-1", "set-1", { exercise: "Squat", weightLb: 230, reps: 5 }, client)).rejects.toBeTruthy();
  });
});
