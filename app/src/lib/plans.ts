import { type Entry, validate } from "./log";
import { supabase } from "./supabase";

export type PlanExercise = { exercise: string; targetWeightLb: number; targetReps: number; targetSets: number };
export type Plan = { id: string; name: string; exercises: PlanExercise[] };
/** What the editor holds while typing: every field is a string until it is validated. */
export type RowDraft = { exercise: string; weight: string; reps: string; sets: string };
export type PlanErrors = { name?: string; list?: string; rows: Record<number, Partial<Record<keyof RowDraft, string>>> };

export const MAX_EXERCISES = 30;
export const emptyRow = (): RowDraft => ({ exercise: "", weight: "", reps: "", sets: "3" });
const normalize = (name: string) => name.trim().replace(/\s+/g, " ").toLowerCase();

export function toDrafts(plan: Plan): RowDraft[] {
  return plan.exercises.map(e => ({
    exercise: e.exercise, weight: String(e.targetWeightLb), reps: String(e.targetReps), sets: String(e.targetSets),
  }));
}

/** Checks a plan before saving (S6). Reuses the set rules from S1 for exercise, weight and reps. */
export function validatePlan(name: string, rows: RowDraft[], others: Plan[]): { errors: PlanErrors; plan?: Omit<Plan, "id"> } {
  const errors: PlanErrors = { rows: {} };
  const trimmed = name.trim();
  if (!trimmed || trimmed.length > 40) errors.name = "Enter a plan name (1–40 characters).";
  else if (others.some(p => p.name.toLowerCase() === trimmed.toLowerCase())) errors.name = "You already have a plan with that name.";
  if (rows.length < 1 || rows.length > MAX_EXERCISES) errors.list = `A plan needs 1 to ${MAX_EXERCISES} exercises.`;

  rows.forEach((row, i) => {
    const rowErrors: PlanErrors["rows"][number] = { ...validate(row.exercise, row.weight, row.reps) };
    if (rowErrors.weight) rowErrors.weight = "0–2000 lb, up to two decimals.";
    if (rowErrors.reps) rowErrors.reps = "Whole number, 1–1000.";
    const sets = row.sets.trim();
    if (!/^\d+$/.test(sets) || Number(sets) < 1 || Number(sets) > 20) rowErrors.sets = "Whole number, 1–20.";
    if (Object.keys(rowErrors).length) errors.rows[i] = rowErrors;
  });

  if (errors.name || errors.list || Object.keys(errors.rows).length) return { errors };
  return {
    errors,
    plan: {
      name: trimmed,
      exercises: rows.map(r => ({
        exercise: r.exercise.trim(), targetWeightLb: Number(r.weight), targetReps: Number(r.reps), targetSets: Number(r.sets),
      })),
    },
  };
}

/** How many sets of this exercise were logged today (local date), matched like the Last time box. */
export function setsToday(entries: Entry[], exercise: string, now = new Date()): number {
  const name = normalize(exercise);
  const today = now.toLocaleDateString();
  return entries.filter(e => normalize(e.exercise) === name && new Date(e.createdAt).toLocaleDateString() === today).length;
}

export class PlanError extends Error {}

export async function loadPlans(): Promise<Plan[]> {
  if (!supabase) throw new PlanError("Database configuration is missing.");
  const { data, error } = await supabase.from("plans")
    .select("id, name, plan_exercises(position, exercise, target_weight_lb, target_reps, target_sets)")
    .order("name").order("position", { referencedTable: "plan_exercises" });
  if (error) throw error;
  return data.map(p => ({
    id: p.id, name: p.name,
    exercises: p.plan_exercises.map(e => ({
      exercise: e.exercise, targetWeightLb: Number(e.target_weight_lb), targetReps: e.target_reps, targetSets: e.target_sets,
    })),
  }));
}

/** Creates (id null) or replaces a plan in one database transaction. Returns the plan's id. */
export async function savePlan(id: string | null, plan: Omit<Plan, "id">): Promise<string> {
  if (!supabase) throw new PlanError("Database configuration is missing.");
  const { data, error } = await supabase.rpc("save_plan", {
    p_plan_id: id, p_name: plan.name,
    p_exercises: plan.exercises.map(e => ({
      exercise: e.exercise, target_weight_lb: e.targetWeightLb, target_reps: e.targetReps, target_sets: e.targetSets,
    })),
  });
  if (error) {
    if (error.code === "23505") throw new PlanError("You already have a plan with that name.");
    if (error.code === "P0002") throw new PlanError("That plan no longer exists. Reload and try again.");
    throw new PlanError("Could not save the plan. Your changes are still here. Try again.");
  }
  return data as string;
}

export async function deletePlan(id: string): Promise<void> {
  if (!supabase) throw new PlanError("Database configuration is missing.");
  const { error } = await supabase.from("plans").delete().eq("id", id);
  if (error) throw new PlanError("Could not delete the plan. Try again.");
}
