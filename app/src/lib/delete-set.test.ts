import { describe, expect, it, vi } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import { deleteSet } from "./supabase";

/** A stand-in for the Supabase client that records the delete and returns the rows we choose. */
function fakeClient(rows: { id: string }[] | null, error: unknown = null) {
  const calls: { table?: string; deleted: boolean; eq: [string, string][] } = { deleted: false, eq: [] };
  const builder = {
    delete() { calls.deleted = true; return builder; },
    eq(col: string, val: string) { calls.eq.push([col, val]); return builder; },
    select: vi.fn().mockResolvedValue({ data: rows, error }),
  };
  const client = { from(table: string) { calls.table = table; return builder; } } as unknown as SupabaseClient;
  return { client, calls };
}

describe("S10: delete a saved set", () => {
  it("deletes exactly one set, filtered by this owner and this set's ID", async () => {
    const { client, calls } = fakeClient([{ id: "set-1" }]);
    await deleteSet("owner-1", "set-1", client);
    expect(calls.table).toBe("exercise_sets");
    expect(calls.deleted).toBe(true);
    expect(calls.eq).toEqual([["owner_id", "owner-1"], ["id", "set-1"]]);
  });

  it("fails when no row was deleted, which is what row level security does for another person's set", async () => {
    const { client } = fakeClient([]);
    await expect(deleteSet("owner-1", "someone-elses-set", client)).rejects.toThrow("not found");
  });

  it("passes a database error through so the screen keeps the set and shows a message", async () => {
    const { client } = fakeClient(null, { message: "permission denied for table exercise_sets" });
    await expect(deleteSet("owner-1", "set-1", client)).rejects.toBeTruthy();
  });

  it("refuses to run without a database connection", async () => {
    await expect(deleteSet("owner-1", "set-1", null)).rejects.toThrow("configuration");
  });
});
