-- Delete saved sets (S10 / FR-9). Run once in the Supabase SQL Editor, after schema.sql and policies.sql.
-- policies.sql already includes these lines for a fresh database.
begin;

-- A signed-in lifter may delete rows from exercise_sets (no update permission is added).
grant delete on public.exercise_sets to authenticated;

-- Row level security: only the owner's rows can be deleted.
drop policy if exists sets_delete_own on public.exercise_sets;
create policy sets_delete_own on public.exercise_sets for delete to authenticated
  using ((select auth.uid()) = owner_id);

commit;
