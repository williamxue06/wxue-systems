# Lab 6 reflection

## 1. What did the data model change for Repbook, and how did you check it for normalization?

Before this lab, Repbook saved workouts in one browser, so the log was stuck on one device and wasn't tied to anyone. Now the data lives in Supabase with three related levels: an account owns many workout days, and each workout day contains many exercise sets. Each set points to its workout day with a foreign key, and each workout day points to its account. That's why the Lab A step-up I saved in the local app (0 lb × 8 reps) was there when I signed in on the live site.

To check normalization, I looked at which facts belong to each table. The workout date belongs to the workout day, and each set gets its own row. The set also stores the owner as part of its key so the database can check ownership directly. A composite foreign key makes sure the set and its workout day have the same owner. If I needed to change a workout day's date, I would change one row.

## 2. Which SQL query answered a useful question about the workout data? What did it return?

The most useful query listed Account A's recent sets in order. It let me compare the latest cable lateral raise, 17.5 lb × 10, with the earlier set of 15 lb × 10. The sample data showed an increase in weight at the same number of reps. Another query found Account A's heaviest goblet squat, which was 35 lb. Queries like these turn a list of logged sets into an answer to “Am I getting stronger?” The app's log screen doesn't show that directly.

## 3. What changed for Account B when row-level security was disabled and then restored? What does that tell you about relying on the app's interface alone?

With row-level security (RLS) on, Account B saw two sets, both its own. During the temporary SQL test, the query ran as Account B and returned six sets, including four from Account A. After RLS was restored, the query returned B's two sets again. The app's interface did not change during the test. A signed-in user can send requests directly to the Data API, so the database needs to enforce which rows that user can access.

## 4. What did you observe when the external API failed or timed out? What could you still do in Repbook?

When the provider was working, the exercise lookup on the live site returned five suggestions for “squat.” Automated tests simulated provider errors and a timeout. The lookup route returned an error message telling users they could still type an exercise name manually. The save form accepts manually entered names, so logging a workout doesn't depend on the provider. A third-party service shouldn't be able to stop someone from logging a workout.

## 5. Which part was hardest or still needs work, and what would you change next?

The hardest part was row-level security. At first it felt like extra setup, since the app already showed each user only their own workouts. The temporary SQL test changed my mind. Account B went from two sets to six without any change to the interface. Getting the policies right took the most care because a mistake there can quietly expose data. Next, I would add a progress view that charts each exercise's weight and reps over time, using queries like the lateral raise comparison. I would also add a way to edit or delete a set, since right now a typo means a wrong record stays in my history.
