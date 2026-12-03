begin;

alter table public.workouts enable row level security;
alter table public.exercise_sets enable row level security;

grant select, insert on public.workouts, public.exercise_sets to authenticated;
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

commit;
