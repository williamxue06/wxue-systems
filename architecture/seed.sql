-- Run in a lab Supabase project after creating two confirmed test users.
-- Replace both placeholder UUIDs with IDs from Authentication > Users.
begin;
create temporary table lab6_seed_owners (
  label text primary key,
  owner_id uuid unique not null
) on commit drop;

insert into lab6_seed_owners values
  ('A', '00000000-0000-0000-0000-000000000001'),
  ('B', '00000000-0000-0000-0000-000000000002');

insert into public.workouts (owner_id, workout_date)
select owner_id, workout_date
from lab6_seed_owners cross join (values (date '2026-11-26'), (date '2026-11-28')) as days(workout_date)
on conflict (owner_id, workout_date) do nothing;

insert into public.exercise_sets (id, workout_id, owner_id, exercise, weight_lb, reps, created_at)
select md5(o.owner_id::text || ':' || s.ordinal)::uuid, w.id, o.owner_id,
       s.exercise, s.weight_lb, s.reps, s.created_at
from (values
  ('A', 1, date '2026-11-26', 'Cable lateral raise', 15, 10, timestamptz '2026-11-26 18:00:00+00'),
  ('A', 2, date '2026-11-26', 'Goblet squat', 35, 8, timestamptz '2026-11-26 18:05:00+00'),
  ('A', 3, date '2026-11-28', 'Cable lateral raise', 17.5, 10, timestamptz '2026-11-28 18:00:00+00'),
  ('B', 1, date '2026-11-26', 'Dumbbell chest press', 25, 12, timestamptz '2026-11-26 19:00:00+00'),
  ('B', 2, date '2026-11-28', 'Dumbbell chest press', 30, 10, timestamptz '2026-11-28 19:00:00+00')
) as s(label, ordinal, workout_date, exercise, weight_lb, reps, created_at)
join lab6_seed_owners o using (label)
join public.workouts w on w.owner_id = o.owner_id and w.workout_date = s.workout_date
on conflict (owner_id, id) do nothing;
commit;
