-- The dashboard's SQL editor can see both accounts. Replace the UUID to ask about A only.
-- 1. What did A lift most recently? SELECT, WHERE, ORDER BY and LIMIT.
select exercise, weight_lb, reps, created_at
from public.exercise_sets
where owner_id = '00000000-0000-0000-0000-000000000001'
order by created_at desc, id desc
limit 5;

-- 2. How many sets did A log per workout day? JOIN, GROUP BY and COUNT.
select w.workout_date, count(s.id) as sets_logged
from public.workouts w
left join public.exercise_sets s on (s.workout_id, s.owner_id) = (w.id, w.owner_id)
where w.owner_id = '00000000-0000-0000-0000-000000000001'
group by w.workout_date
order by w.workout_date desc;

-- 3. What was A's heaviest weight for each exercise? GROUP BY and MAX.
select lower(exercise) as exercise, max(weight_lb) as heaviest_lb, sum(reps) as total_reps
from public.exercise_sets
where owner_id = '00000000-0000-0000-0000-000000000001'
group by lower(exercise)
order by heaviest_lb desc, exercise;
