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

Acceptance criteria:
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
