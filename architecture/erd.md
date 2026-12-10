# Repbook data model

A lifter signs in through Supabase Auth. Repbook automatically groups each recorded set with the lifter's workout for that calendar day. The browser supplies the local date and keeps showing each set's timestamp in local time. A lifter can log multiple identical sets on the same day because each save has its own ID.

```mermaid
erDiagram
    AUTH_USERS ||--o{ WORKOUTS : owns
    WORKOUTS ||--o{ EXERCISE_SETS : contains
    AUTH_USERS {
        uuid id PK
    }
    WORKOUTS {
        uuid id PK
        uuid owner_id FK
        date workout_date
    }
    EXERCISE_SETS {
        uuid id PK
        uuid workout_id FK
        uuid owner_id PK, FK
        text exercise
        numeric weight_lb
        integer reps
        timestamptz created_at
    }
    AUTH_USERS ||--o{ PLANS : owns
    PLANS ||--|{ PLAN_EXERCISES : lists
    PLANS {
        uuid id PK
        uuid owner_id FK
        text name
        timestamptz created_at
    }
    PLAN_EXERCISES {
        uuid plan_id PK, FK
        integer position PK
        uuid owner_id FK
        text exercise
        numeric target_weight_lb
        integer target_reps
        integer target_sets
    }
```

- `workouts` has one row per owner and local date. Both `id` and `(owner_id, workout_date)` identify a workout.
- `exercise_sets` stores one performed set per row. The composite foreign key `(workout_id, owner_id)` must match the same pair in `workouts`. A caller cannot attach one account's set to another account's workout, even with a valid workout ID.
- `plans` holds a lifter's optional named plans (for example Chest Day). Names are unique per owner, ignoring capital letters.
- `plan_exercises` holds each plan's exercises in order, with target weight, reps and number of sets. Like sets, it repeats the owner and uses the composite foreign key `(plan_id, owner_id)`, so one account's exercises cannot be attached to another account's plan. Deleting a plan deletes its exercises but never touches logged sets: plans and sets are not linked, and plan progress is computed by matching exercise names.
- `save_plan` creates or replaces a plan and its exercises in one transaction, so a failed edit changes nothing.
- The last-set display matches the trimmed exercise name case-insensitively. The data model retains the spelling the lifter logged. No separate exercise catalog is needed for the free-text form.

## Normalization check

| Form | Check |
|---|---|
| 1NF | Each column stores one value. Each performed set gets a row instead of repeating weight and reps columns or storing a list inside a workout row. |
| 2NF | Workout date is a fact about the complete workout key. Exercise, weight, reps and timestamp depend on the complete set key. |
| 3NF | Account attributes stay in Supabase Auth and the workout date stays in the parent. `workout_id → owner_id` repeats the owner on set rows. The owner is part of the set key, so this satisfies 3NF but falls short of Boyce–Codd normal form. The composite foreign key prevents the repeated owner from drifting. |

The constraints and policies are in [schema.sql](schema.sql) and [policies.sql](policies.sql).
