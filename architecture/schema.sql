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
