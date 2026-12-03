import { createClient } from "@supabase/supabase-js";
import type { Entry } from "./log";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
export const supabase = url && key ? createClient(url, key) : null;

export async function loadLog(owner: string): Promise<Entry[]> {
  if (!supabase) throw new Error("Database configuration is missing.");
  const entries: Entry[] = [];
  const pageSize = 100;
  let cursor: { id: string; created_at: string } | undefined;

  for (;;) {
    let query = supabase.from("exercise_sets").select("id, exercise, weight_lb, reps, created_at")
      .eq("owner_id", owner).order("created_at", { ascending: false }).order("id", { ascending: false }).limit(pageSize);
    if (cursor) {
      query = query.or(`created_at.lt.${cursor.created_at},and(created_at.eq.${cursor.created_at},id.lt.${cursor.id})`);
    }
    const { data, error } = await query;
    if (error) throw error;
    entries.push(...data.map(row => ({
      id: row.id, exercise: row.exercise, weightLb: row.weight_lb,
      reps: row.reps, createdAt: row.created_at,
    })));
    if (data.length < pageSize) return entries;
    cursor = data.at(-1);
  }
}

export async function saveSets(owner: string, entries: Entry[]) {
  if (!supabase) throw new Error("Database configuration is missing.");
  const p_sets = entries.map(entry => {
    const date = new Date(entry.createdAt);
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return {
      id: entry.id, workout_date: `${date.getFullYear()}-${month}-${day}`,
      exercise: entry.exercise, weight_lb: entry.weightLb, reps: entry.reps,
      created_at: entry.createdAt,
    };
  });
  const { error } = await supabase.rpc("log_sets", { p_owner: owner, p_sets });
  if (error) throw error;
}
