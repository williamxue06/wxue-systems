-- Run the whole script in one SQL Editor execution on a test-only project.
-- Replace the UUIDs with the same two test user IDs used in seed.sql.
-- Transactional DDL keeps RLS off only inside this drill. Both tables have
-- RLS enabled when the transaction commits.
begin;
select set_config('repbook.account_a', '00000000-0000-0000-0000-000000000001', true);
select set_config('repbook.account_b', '00000000-0000-0000-0000-000000000002', true);
select set_config('repbook.workout_a', (
  select id::text from public.workouts
  where owner_id = current_setting('repbook.account_a')::uuid and workout_date = '2026-11-26'
), true);

drop table if exists pg_temp.repbook_lab6_drill_results;
create temporary table repbook_lab6_drill_results (phase text, workouts bigint, sets bigint, foreign_sets bigint);
grant insert on repbook_lab6_drill_results to authenticated;

set local role authenticated;
select set_config('request.jwt.claim.sub', current_setting('repbook.account_a'), true);

insert into repbook_lab6_drill_results
select '1. A, RLS on', (select count(*) from public.workouts), count(*),
  count(*) filter (where owner_id <> auth.uid()) from public.exercise_sets;

select set_config('request.jwt.claim.sub', current_setting('repbook.account_b'), true);
insert into repbook_lab6_drill_results
select '2. B, RLS on', (select count(*) from public.workouts), count(*),
  count(*) filter (where owner_id <> auth.uid()) from public.exercise_sets;

do $$
begin
  begin
    insert into public.exercise_sets (workout_id, owner_id, exercise, weight_lb, reps)
    values (current_setting('repbook.workout_a')::uuid, current_setting('repbook.account_a')::uuid, 'Drill only', 0, 1);
    raise exception 'Expected RLS to reject a forged owner';
  exception when insufficient_privilege then
    raise notice 'RLS rejected the forged owner';
  end;
  begin
    insert into public.exercise_sets (workout_id, exercise, weight_lb, reps)
    values (current_setting('repbook.workout_a')::uuid, 'Drill only', 0, 1);
    raise exception 'Expected the foreign key to reject the cross-owner parent';
  exception when foreign_key_violation then
    raise notice 'Composite foreign key rejected the cross-owner parent';
  end;
end;
$$;

reset role;
alter table public.exercise_sets disable row level security;
alter table public.workouts disable row level security;
set local role authenticated;
insert into repbook_lab6_drill_results
select '3. B, RLS off', (select count(*) from public.workouts), count(*),
  count(*) filter (where owner_id <> auth.uid()) from public.exercise_sets;

reset role;
alter table public.workouts enable row level security;
alter table public.exercise_sets enable row level security;
set local role authenticated;
insert into repbook_lab6_drill_results
select '4. B, RLS restored', (select count(*) from public.workouts), count(*),
  count(*) filter (where owner_id <> auth.uid()) from public.exercise_sets;

commit;
select * from repbook_lab6_drill_results order by phase;
