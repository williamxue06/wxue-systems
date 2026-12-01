# Repbook data flow

## When someone first opens the app

1. The browser requests the Repbook page from the deployed site at Vercel.
2. Next.js returns the page, layout, styles, and JavaScript needed by the browser.
3. React starts the `Home` component in `app/src/app/page.tsx`.
4. The component's `useEffect` reads the `gym-workout-log:v1` key from `localStorage` using `readEntries` in `app/src/lib/log.ts`.
5. The browser shows the saved workout history. If the key is absent, it shows an empty history.

## When someone saves a set

1. The person enters an exercise, weight, and reps, then clicks **Save set**.
2. The form's `onSubmit` handler calls `save` in `app/src/app/page.tsx`.
3. `save` calls `validate` from `app/src/lib/log.ts`. Invalid values are shown in the page and are not saved.
4. For valid values, `save` creates an entry with a random ID and the current date and time, then adds it to the in-memory React state.
5. `persist` in `app/src/lib/log.ts` serializes the entries and writes them to `localStorage` under `gym-workout-log:v1`.
6. React displays the new entry in the history list and a confirmation message.

The save action does not send a request to an app API or database. It writes directly from the browser to that browser's storage.

## Where data lives and what can be lost

Workout entries live in the browser's `localStorage`, under the key `gym-workout-log:v1`. They are not currently stored in a server database or synced between devices. Clearing site data for this browser, using a different browser/device, or losing the browser profile can make the history unavailable. The page also holds a temporary copy of entries in React state while it is open.

The deployed page is served through Vercel. Confirm the actual page and asset requests in Chrome DevTools before finalizing the Lab 5 architecture diagram; this code inspection alone does not establish every network request made by the deployed site.
