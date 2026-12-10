begin;

create table public.workouts (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  workout_date date not null,
  unique (owner_id, workout_date),
  unique (id, owner_id)
);

create table public.exercise_sets (
  id uuid not null default gen_random_uuid(),
  workout_id uuid not null,
  owner_id uuid not null default auth.uid(),
  exercise text not null check (exercise = btrim(exercise) and char_length(exercise) between 1 and 80),
  weight_lb numeric not null check (weight_lb between 0 and 2000 and scale(weight_lb) <= 2),
  reps integer not null check (reps between 1 and 1000),
  created_at timestamptz not null default now(),
  primary key (owner_id, id),
  foreign key (workout_id, owner_id) references public.workouts (id, owner_id) on delete cascade
);

create index exercise_sets_owner_history on public.exercise_sets (owner_id, created_at desc, id desc);
create index exercise_sets_workout_owner on public.exercise_sets (workout_id, owner_id);

alter table public.workouts enable row level security;
alter table public.exercise_sets enable row level security;

revoke all on public.workouts, public.exercise_sets from public, anon, authenticated;

-- Each request is atomic. Stable IDs let callers retry a save or browser import.
create function public.log_sets(p_owner uuid, p_sets jsonb)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  item record;
  day_id uuid;
begin
  if auth.uid() is null or auth.uid() is distinct from p_owner then
    raise exception 'Sign in as the account saving these sets' using errcode = '42501';
  end if;

  for item in select * from jsonb_to_recordset(p_sets) as entry(
    id uuid, workout_date date, exercise text, weight_lb numeric, reps integer, created_at timestamptz
  ) loop
    insert into public.workouts (workout_date) values (item.workout_date)
      on conflict (owner_id, workout_date) do nothing;
    select id into strict day_id from public.workouts
      where owner_id = auth.uid() and workout_date = item.workout_date;

    insert into public.exercise_sets (id, workout_id, exercise, weight_lb, reps, created_at)
      values (item.id, day_id, item.exercise, item.weight_lb, item.reps, item.created_at)
      on conflict (owner_id, id) do nothing;

    if not found and not exists (
      select 1 from public.exercise_sets
      where id = item.id and owner_id = auth.uid() and workout_id = day_id
        and exercise = item.exercise and weight_lb = item.weight_lb
        and reps = item.reps and created_at = item.created_at
    ) then
      raise exception 'Set ID is already in use' using errcode = '23505';
    end if;
  end loop;
end;
$$;

revoke all on function public.log_sets(uuid, jsonb) from public, anon, authenticated;

commit;

-- Saved workout plans (S6 / FR-5), added in Sprint 2. First applied with saved-plans.sql.
begin;

create table public.plans (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null check (name = btrim(name) and char_length(name) between 1 and 40),
  created_at timestamptz not null default now(),
  unique (id, owner_id)
);

-- One plan name per account, ignoring capital letters.
create unique index plans_owner_name on public.plans (owner_id, lower(name));

create table public.plan_exercises (
  plan_id uuid not null,
  owner_id uuid not null default auth.uid(),
  position integer not null check (position between 1 and 30),
  exercise text not null check (exercise = btrim(exercise) and char_length(exercise) between 1 and 80),
  target_weight_lb numeric not null check (target_weight_lb between 0 and 2000 and scale(target_weight_lb) <= 2),
  target_reps integer not null check (target_reps between 1 and 1000),
  target_sets integer not null check (target_sets between 1 and 20),
  primary key (plan_id, position),
  foreign key (plan_id, owner_id) references public.plans (id, owner_id) on delete cascade
);

alter table public.plans enable row level security;
alter table public.plan_exercises enable row level security;
revoke all on public.plans, public.plan_exercises from public, anon, authenticated;

-- Creates a plan (p_plan_id null) or replaces an existing plan's name and exercises.
-- Runs as the caller, so row level security still applies. All or nothing.
create function public.save_plan(p_plan_id uuid, p_name text, p_exercises jsonb)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  saved_id uuid;
begin
  if auth.uid() is null then
    raise exception 'Sign in to save plans' using errcode = '42501';
  end if;
  if jsonb_typeof(p_exercises) is distinct from 'array'
     or jsonb_array_length(p_exercises) not between 1 and 30 then
    raise exception 'A plan needs 1 to 30 exercises' using errcode = '22023';
  end if;

  if p_plan_id is null then
    insert into public.plans (name) values (btrim(p_name)) returning id into saved_id;
  else
    update public.plans set name = btrim(p_name)
      where id = p_plan_id and owner_id = auth.uid()
      returning id into saved_id;
    if saved_id is null then
      raise exception 'Plan not found' using errcode = 'P0002';
    end if;
    delete from public.plan_exercises where plan_id = saved_id;
  end if;

  insert into public.plan_exercises (plan_id, position, exercise, target_weight_lb, target_reps, target_sets)
  select saved_id, item.position, btrim(item.exercise), item.target_weight_lb, item.target_reps, item.target_sets
  from rows from (
    jsonb_to_recordset(p_exercises) as (exercise text, target_weight_lb numeric, target_reps integer, target_sets integer)
  ) with ordinality as item(exercise, target_weight_lb, target_reps, target_sets, position);

  return saved_id;
end;
$$;

revoke all on function public.save_plan(uuid, text, jsonb) from public, anon, authenticated;

commit;
