-- Saved workout plans (S6 / FR-5). Run once in the Supabase SQL editor.
-- Adds two tables, one function, and their row level security. Existing tables are not changed.
-- The same definitions are kept in schema.sql and policies.sql.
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

-- Policies: each account sees and changes only its own plans.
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
