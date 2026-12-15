begin;

alter table public.workouts enable row level security;
alter table public.exercise_sets enable row level security;

grant select, insert on public.workouts, public.exercise_sets to authenticated;
-- S10: edit saved sets. First applied with edit-sets.sql.
grant update (exercise, weight_lb, reps) on public.exercise_sets to authenticated;
grant execute on function public.log_sets(uuid, jsonb) to authenticated;

drop policy if exists workouts_read_own on public.workouts;
create policy workouts_read_own on public.workouts for select to authenticated
  using ((select auth.uid()) = owner_id);

drop policy if exists workouts_insert_own on public.workouts;
create policy workouts_insert_own on public.workouts for insert to authenticated
  with check ((select auth.uid()) = owner_id);

drop policy if exists sets_read_own on public.exercise_sets;
create policy sets_read_own on public.exercise_sets for select to authenticated
  using ((select auth.uid()) = owner_id);

drop policy if exists sets_insert_own on public.exercise_sets;
create policy sets_insert_own on public.exercise_sets for insert to authenticated
  with check ((select auth.uid()) = owner_id);

drop policy if exists sets_update_own on public.exercise_sets;
create policy sets_update_own on public.exercise_sets for update to authenticated
  using ((select auth.uid()) = owner_id)
  with check ((select auth.uid()) = owner_id);

commit;

-- Saved workout plans (S6 / FR-5). First applied with saved-plans.sql.
begin;

grant select, insert, update, delete on public.plans, public.plan_exercises to authenticated;
grant execute on function public.save_plan(uuid, text, jsonb) to authenticated;

create policy plans_read_own on public.plans for select to authenticated
  using ((select auth.uid()) = owner_id);
create policy plans_insert_own on public.plans for insert to authenticated
  with check ((select auth.uid()) = owner_id);
create policy plans_update_own on public.plans for update to authenticated
  using ((select auth.uid()) = owner_id) with check ((select auth.uid()) = owner_id);
create policy plans_delete_own on public.plans for delete to authenticated
  using ((select auth.uid()) = owner_id);

create policy plan_exercises_read_own on public.plan_exercises for select to authenticated
  using ((select auth.uid()) = owner_id);
create policy plan_exercises_insert_own on public.plan_exercises for insert to authenticated
  with check ((select auth.uid()) = owner_id);
create policy plan_exercises_delete_own on public.plan_exercises for delete to authenticated
  using ((select auth.uid()) = owner_id);

commit;
