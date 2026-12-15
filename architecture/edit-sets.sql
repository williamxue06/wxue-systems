-- Edit saved sets (S10 / FR-9). Run once in the Supabase SQL Editor, after schema.sql and policies.sql.
-- schema.sql and policies.sql already include these lines for a fresh database.
begin;

-- Column-level grant: a signed-in lifter may change only exercise, weight and reps.
-- owner_id, workout_id, id and created_at cannot be updated at all.
grant update (exercise, weight_lb, reps) on public.exercise_sets to authenticated;

-- Row level security: only the owner's rows can be updated, and the row must still belong to them afterward.
-- The table's check constraints (1-80 character name, 0-2000 lb, 1-1000 reps) still apply to every update.
drop policy if exists sets_update_own on public.exercise_sets;
create policy sets_update_own on public.exercise_sets for update to authenticated
  using ((select auth.uid()) = owner_id)
  with check ((select auth.uid()) = owner_id);

commit;
