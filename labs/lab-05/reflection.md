# Lab 5 Reflection

## What happens when I post a message?

When I click **Post**, the browser sends my message as JSON to the server’s `POST /messages` route at `http://localhost:3000/messages`. The server checks the message and saves it in the `messages` table in `messages.db`. It then returns the saved message—its ID, content, and creation time—with a `201 Created` status. The page asks the server for the messages again with `GET /messages` and redraws the list, so I can see my message.

## What in my app runs in the browser but should not be trusted?

Repbook's workout input validation (exercise name 1–80 characters, weight 0–2000 lb, reps 1–1000) runs only in the browser, in the `validate()` function, so it shouldn't be trusted. Anyone can open DevTools to remove the checks or edit the saved data in `localStorage` directly. Right now that only affects their own log, but once Repbook saves workouts to a shared Supabase database, the same rules need to be enforced on the server or in the database (for example, with `CHECK` constraints) so bad data can't get in.

## What did the large-site teardown suggest?

The Gonzaga teardown shows that a big website isn't one system built by one team. It's put together from many separate services. Of the 135 requests the homepage made, 82 (about 60%) went to outside domains, such as Curator for the Instagram feed, a CDN (content delivery network, which serves files from servers close to the user) for JavaScript libraries, and Facebook for social features. So the page depends on many other companies' servers working at the same moment. If Curator went down, that section of Gonzaga's homepage would be empty even though Gonzaga's own server was fine. That makes the site quicker to build, but it adds dependencies, slows down loading, and sends visitors' data to outside companies.
