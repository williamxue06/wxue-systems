# User Stories and Acceptance Criteria

Each story cites the requirement it comes from in [requirements.md](../discovery/requirements.md). Criteria use the
EARS pattern (WHEN / IF / WHILE … THE SYSTEM SHALL …), so each one can be checked with a yes or no. Every story has at
least one criterion for something going wrong.

### S1 (FR-1): Log a performed set
As a **lifter**, I want **to enter an exercise, weight, and reps** so that **I can remember what I did**.

Acceptance criteria:
- WHEN the lifter saves a nonblank exercise of up to 80 characters, a weight from 0 through 2000 lb with at most two
  decimals, and a whole number of reps from 1 through 1000, THE SYSTEM SHALL create exactly one dated entry.
- WHEN the weight is 0, THE SYSTEM SHALL accept it (for exercises without added weight).
- WHEN any field is missing or invalid, THE SYSTEM SHALL show a helpful error under that field, keep the typed values,
  and create no entry.
- WHEN a save succeeds, THE SYSTEM SHALL show a confirmation and add the entry to history without a page refresh.
- WHEN the lifter deliberately saves a second set with identical values, THE SYSTEM SHALL create a separate entry with
  its own ID.

### S2 (FR-3): Review past performance
As a **lifter**, I want **to review prior entries** so that **I can compare my weights and reps over time**.

Acceptance criteria:
- WHEN history is shown, THE SYSTEM SHALL display each entry's exercise, weight with the lb unit, reps, and local date
  and time, newest first.
- IF there are no entries, THE SYSTEM SHALL explain how to add the first set.
- WHEN an exercise name contains HTML characters (for example `<b>`), THE SYSTEM SHALL display them as plain text.

### S3 (FR-2): Keep entries after refresh
As a **lifter**, I want **my entries to survive a refresh** so that **I do not need to enter them again**.

Acceptance criteria (updated December 15, 2026, to match the Supabase version built in Lab 6):
- WHEN the lifter signs in to the same account, on this or another browser or device, THE SYSTEM SHALL show every set
  previously saved to that account, unchanged and newest first.
- THE SYSTEM SHALL show and change only the signed-in lifter's own sets (row level security).
- IF a save cannot be confirmed, THE SYSTEM SHALL show an error, SHALL NOT claim success, and SHALL keep the inputs;
  WHEN the lifter retries the same set, THE SYSTEM SHALL NOT create a duplicate entry.
- IF the saved history cannot be loaded, THE SYSTEM SHALL show an error with a way to try again and SHALL NOT allow
  saving until the history has loaded.
- WHEN this browser still holds sets from the Sprint 1 browser-only log, THE SYSTEM SHALL offer to import the sets not
  already in the account and SHALL leave the browser copy unchanged; IF that log cannot be read, THE SYSTEM SHALL say so
  and leave it unchanged.

Sprint 1 criteria, replaced when entries moved from browser storage to the lifter's account (kept for the record):
- WHEN the lifter refreshes or reopens the same site in the same browser profile, THE SYSTEM SHALL show all previously
  saved entries unchanged.
- THE SYSTEM SHALL NOT promise that entries appear in another browser or device, and SHALL say entries are saved in this
  browser only.
- IF saving is blocked or storage is full, THE SYSTEM SHALL show an error, SHALL NOT claim success, and SHALL keep the
  inputs.
- IF saved data cannot be read, THE SYSTEM SHALL show a recovery message, pause saving, and leave the stored data
  unchanged.

### S4 (NFR-1): Use a phone during a workout
As a **lifter**, I want **a simple phone-friendly screen** so that **logging is easy between sets**.

Acceptance criteria:
- WHILE the screen is 375 pixels wide, THE SYSTEM SHALL fit the form and history without horizontal scrolling.
- THE SYSTEM SHALL give every input a visible label, and SHALL request a numeric keyboard for weight and reps.
- WHEN the lifter uses only a keyboard, THE SYSTEM SHALL let them complete and submit the form; errors and confirmations
  SHALL be announced to assistive technology.
- THE SYSTEM SHALL ask only for an email and password to sign in, with labeled fields and no setup questions, and
  SHALL show the log as soon as sign-in succeeds. (Updated December 15, 2026: accounts were added in Lab 6. Repbook has
  no sign-up screen; accounts are created in Supabase.)

Historical criterion from version 1, replaced when sign-in was added in Lab 6 (kept for the record):
- THE SYSTEM SHALL NOT require an account or setup questions in version 1.

### S5 (FR-4): See last time beside the form
As a **lifter**, I want **to see my last result for an exercise while I log it** so that **I do not have to remember
or scroll for it**.

Acceptance criteria:
- WHEN the typed exercise matches a saved exercise (ignoring capital letters and extra spaces), THE SYSTEM SHALL show
  "Last time" with the date, weight, and reps of the newest matching entry, directly under the Exercise field.
- IF the exercise is blank or has never been logged, THE SYSTEM SHALL show no "Last time" box.
- WHEN a new set is saved, THE SYSTEM SHALL update the "Last time" box to that set without a page refresh.
- WHEN the lifter selects "Use these numbers" in the Last time box, THE SYSTEM SHALL fill the weight and reps
  fields with that set's values and SHALL NOT save until the lifter selects Save set.

### S6 (FR-5): Save and use workout plans
As a **lifter**, I want **to save the exercises I always do together as a named plan with target numbers** so that
**I can fill in each set quickly instead of typing the same exercises every time**.

Acceptance criteria:
- WHEN the lifter saves a plan with a name of 1 to 40 characters and 1 to 30 exercises, each with a nonblank name of up
  to 80 characters, a target weight from 0 through 2000 lb with at most two decimals, target reps from 1 through 1000,
  and target sets from 1 through 20, THE SYSTEM SHALL store the plan in the lifter's account and list it by name.
- IF the plan name is blank or already used by another of the lifter's plans (ignoring capital letters), or any
  exercise row is invalid, THE SYSTEM SHALL show an error, keep what was typed, and save nothing.
- WHEN the lifter edits a plan and saves, THE SYSTEM SHALL replace its name and exercises completely, or change nothing
  if the save fails.
- WHEN the lifter starts a plan, THE SYSTEM SHALL list its exercises above the set form with "N of M sets today", where
  N counts today's saved sets whose exercise matches (ignoring capital letters and extra spaces).
- WHEN the lifter selects an exercise in the started plan, THE SYSTEM SHALL fill the Exercise, Weight and Reps fields
  with its targets and SHALL NOT save until the lifter selects Save set.
- WHEN the lifter deletes a plan and confirms, THE SYSTEM SHALL remove the plan and SHALL NOT change any logged sets.
- IF plans cannot be loaded or saved, THE SYSTEM SHALL say so and still allow logging a single set without a plan.
- THE SYSTEM SHALL show plans only to the account that created them.

### S7 (FR-6): Ask about my training
As a **lifter**, I want **to ask questions about my progress, records and recent workouts** so that **I get answers
without scrolling through my history**.

Acceptance criteria:
- WHEN a signed-in lifter sends a question of 1 to 500 characters, THE SYSTEM SHALL answer using only that lifter's
  saved sets, read on the server with their own sign-in so row level security applies.
- WHEN the history does not contain the answer, THE SYSTEM SHALL say so and SHALL NOT invent sets or numbers.
- WHEN the lifter asks for a routine, THE SYSTEM SHALL show it as text labeled as a suggestion to review.
- THE SYSTEM SHALL NOT create, change or delete sets or plans from the chat, and SHALL NOT claim that it did.
- IF the lifter is not signed in, THE SYSTEM SHALL refuse the request (401) before reading history or calling the model.
- IF the model is unavailable, slow or busy, THE SYSTEM SHALL show a readable error and return the question to the box.
- THE SYSTEM SHALL keep the AI API key on the server, and SHALL treat text inside the history (such as exercise names)
  as data, not instructions.

### S8 (FR-7): See weight over time
As a **lifter**, I want **a chart of the weight I lift for one exercise over time** so that **I can see whether I am
getting stronger**.

Acceptance criteria:
- WHEN the lifter selects an exercise, THE SYSTEM SHALL plot one point per day: that day's heaviest set (most reps
  breaks a tie), oldest day on the left, matching names while ignoring capital letters and extra spaces.
- WHILE the screen is 375 pixels wide, THE SYSTEM SHALL fit the chart without horizontal scrolling and keep its labels
  at a readable size.
- WHEN the lifter taps, hovers, or uses the arrow keys on the chart, THE SYSTEM SHALL show that day's date, weight and
  reps; THE SYSTEM SHALL also offer the same values as a table.
- IF no sets have been logged, THE SYSTEM SHALL explain that the chart appears after the first set.

### S9 (FR-8): See this week's totals
As a **lifter**, I want **a summary of this week's training** so that **I know how much work I have done**.

Acceptance criteria:
- THE SYSTEM SHALL show, for the current Monday-to-Sunday week in the lifter's local time: workouts (days with at least
  one set), total sets, total reps, and total volume (the sum of weight × reps).
- WHEN a set is a bodyweight set (0 lb), THE SYSTEM SHALL count its set and reps but add no volume.
- WHEN a set is saved or edited, THE SYSTEM SHALL update the totals without a page refresh.
- IF no sets were logged this week, THE SYSTEM SHALL show zeros.

### S10 (FR-9): Correct a saved set
As a **lifter**, I want **to fix a mistake in a set I already saved** so that **my history and records are accurate**.

Acceptance criteria:
- WHEN the lifter selects Edit on a history entry, changes the exercise, weight or reps, and saves, THE SYSTEM SHALL
  update that entry in place, keep its date, and update Last time, stats and charts without a refresh.
- IF any changed value breaks the S1 rules, THE SYSTEM SHALL show the error under that field, keep the typed values,
  and send nothing.
- THE SYSTEM SHALL let a lifter change only their own sets, and only the exercise, weight and reps (row level security
  and a column-level grant in the database).
- IF the change cannot be saved, THE SYSTEM SHALL show an error, keep the edits, and leave the saved set unchanged.
- WHEN the lifter selects Cancel, THE SYSTEM SHALL discard the edits and change nothing.
