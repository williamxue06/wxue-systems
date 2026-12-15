# Gym Workout Log — Requirements

Status: Interview synthesis and first-version requirements. The first version is built and deployed; see the version 1 verification report for checks completed.

## Problem statement

The interviewed lifters use notes, spreadsheets, or memory to track workouts. All three described forgetting previous weights or reps. Finding past numbers and entering new results can interrupt a workout.

Each described a recent incident. [Participant 1](interview-1.md) guessed at the weight for cable lateral raises. [Participant 2](interview-2.md) lost track of the prior top set after changing bars and described pinching and zooming in a spreadsheet between sets. [Participant 3](interview-3.md) could not recall the exact weight or reps for a dumbbell chest press. The interviews did not establish a weekly frequency or measure time lost.

## Job to be done

When I am logging an exercise at the gym, I want to quickly see what I lifted previously and record today’s weight and reps, so I can track changes without relying on memory.

## Users and stakeholders

| Role | Who | Need |
|---|---|---|
| Primary user | Individual lifter | Record sets on a phone and retrieve recent results during workouts ([P1](interview-1.md), [P2](interview-2.md), [P3](interview-3.md)). |
| Other stakeholders | To be determined | Interviews focused on the lifters' own tracking. |

The first version is for individual workout tracking. Coaching and team management are outside its scope.

## Persona

A lifter who uses a phone during workouts, wants to record weights and reps with little effort, and needs previous results easy to find. This is a synthesis of the interviews rather than an additional participant.

## Current process (as-is)

1. Begin an exercise and try to recall or retrieve a prior result ([P1](interview-1.md), [P2](interview-2.md), [P3](interview-3.md)).
2. Depending on the lifter, scroll through phone notes, navigate a training spreadsheet or rely on memory ([P1](interview-1.md), [P2](interview-2.md), [P3](interview-3.md)).
3. If the prior weight or reps are unclear, use a workaround. Participant 1 described guessing and choosing a conservative weight ([P1](interview-1.md)).

## Journey map

This map follows Participant 1's account. Mood scores are illustrative estimates based on the reported friction.

```mermaid
journey
  title Participant 1 looking up a prior lift
  section Between sets
    Try to recall the previous weight and reps: 3: Lifter
    Scroll through phone notes during the workout: 2: Lifter
  section Choose a weight
    Guess and choose a conservative weight: 2: Lifter
```

## Evidence

- [Participant 1](interview-1.md): messy notes are difficult to search; wants previous numbers beside new entry fields.
- [Participant 2](interview-2.md): spreadsheet cells are awkward on a phone; wants fast logging and accessible history.
- [Participant 3](interview-3.md): relies mainly on memory; wants minimal setup and logging in about ten seconds per exercise.

## Riskiest assumption

A simple form plus accessible previous results will be fast enough that users keep logging during actual workouts. The interviews show interest but do not demonstrate continued use.

Proposed validation: ask the three participants to log an exercise and find its previous result on their phones without help. Record time, errors, and their feedback. No usability testing has been completed yet.

## Functional requirements

| ID | The system shall | Priority | Source |
|---|---|---|---|
| FR-1 | Accept an exercise, weight in pounds and reps for one performed set. | Must | [P1](interview-1.md), [P3](interview-3.md) |
| FR-2 | Save a dated entry to the signed-in lifter's account, confirm the save, and show the entry after a refresh or a new sign-in on any browser or device. | Must | [P1](interview-1.md), [P2](interview-2.md) support keeping history. Updated December 15, 2026: entries moved from browser storage to Supabase accounts in Lab 6 (Sprint 2). |
| FR-2 (historical, version 1) | Save a dated entry, confirm the save and retain the entry after refresh in the same browser. | Must | [P1](interview-1.md), [P2](interview-2.md) support keeping history. Dating, confirmation and same-browser persistence are design decisions. Replaced by the FR-2 row above. |
| FR-3 | Display saved results with exercise, date, weight and reps. | Must | [P1](interview-1.md), [P2](interview-2.md), [P3](interview-3.md) |
| FR-4 | Show the previous result beside the new entry fields. | Should | [P1](interview-1.md). Moved into version 1 after the Lab 4 mockup comparison; see [design decision](../design/decision.md). |
| FR-5 | Let a signed-in lifter save optional named plans (for example Chest Day) listing exercises with target weight, reps and number of sets, and use a plan to fill the set form. | Should | [Usability test 1](../design/usability-test-1.md) change #1; the saved workout days idea in the [design decision](../design/decision.md). Added in Sprint 2. |
| FR-6 | Let a signed-in lifter ask questions about their own progress, records and recent workouts, and get text answers (including routine suggestions to review) based only on their saved sets, without changing any data. | Should | AI features and progression recommendations were deferred interview requests (see Deferred features). Added after Sprint 2. |
| FR-7 | Show a chart of one chosen exercise's heaviest set per day over time, readable on a phone. | Should | Charts were a deferred interview request. Added after Sprint 2. |
| FR-8 | Show this week's workouts, total sets, total reps and total volume (weight × reps). | Should | Supports the job to be done of seeing progress over time. Added after Sprint 2. |
| FR-9 | Let a lifter correct the exercise, weight and reps of their own saved sets, with the same validation as a new set. | Should | Keeps history and records accurate after a typing mistake. Added after Sprint 2. |

## Non-functional requirements

| ID | Category | Requirement | Source |
|---|---|---|---|
| NFR-1 | Usability | Let lifters enter data and review history on a phone with minimal setup. | [P1](interview-1.md), [P2](interview-2.md), [P3](interview-3.md) |
| NFR-2 | Security and privacy | Each lifter can read and change only their own data (row level security), and AI API keys stay on the server. | Added with accounts (Lab 6) and the AI features (Lab 8, FR-6). |

## MVP scope

**In** — FR-1 through FR-4 and NFR-1. **Out** — the deferred features below. FR-4 was originally out of scope and was added after the Lab 4 design decision chose a "Last time" display beside the form.

- Enter an exercise, weight in pounds, and reps.
- Save a dated entry and show a clear confirmation.
- View workout history with the exercise, weight, reps, and date.
- Keep saved entries after refreshing in the same browser.
- Use a phone-friendly layout with minimal setup.
- Show the last result for the typed exercise beside the form.

Each saved entry represents one performed set. Users can add more entries for additional sets. Previous results appear both in history and in a "Last time" box beside the form.

## Deferred features

Rest timers, repeat-session shortcuts, optional saved workout days (for example Chest Day), exercise swaps, progression recommendations, charts, accounts, cloud synchronization, and AI features. These requests are recorded but are not all necessary for the first version.

## Limits and implementation decisions

- Version 1 uses browser local storage. Data stays in the same browser profile and site, does not synchronize, and can be lost if browser data is cleared. Accounts and a database belong to Sprint 2.
- Interview dates and methods were not supplied.
- Exercise names are free text, trimmed before saving. Entries are displayed newest first and dated automatically; there is no separate workout-session object in version 1.
- This document records proposed requirements, not completed app behavior.
