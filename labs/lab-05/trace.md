# Digital Message Wall request trace

> Fill this in after building and running the Digital Message Wall. Use the Network tab for the first section and inspect the code for the second section.

## Restart and persistence check

I posted three messages, stopped the server, started it again, and refreshed the page. The three messages were still there. This app saves them in the SQLite `messages.db` file on the server. The Lab 2 tracker saved data in the browser, so it was tied to that browser; here, the server-side database keeps the messages available after a server restart.

## DevTools notes

- Request method: `POST` for the first `messages` request (status `201`); the follow-up request is `GET` (status `200`).
- Request URL: `http://localhost:3000/messages`.
- Status code: `201 Created` for the POST request.
- Request body (what the browser sent): `{ "content": "Network trace test" }`.
- Response body (what the server sent back): `{ "id": 2, "content": "Network trace test", "created_at": "2026-12-01T19:36:37.899Z" }`.

## Code trace

1. **Front end —** In `message-wall/public/index.html`, the `post-form` submit event handler runs at lines 57–76. It stops the normal page reload and sends a request using `fetch()` at lines 62–66.
2. **Request —** The browser sends `POST /messages` with the JSON body `{ "content": "Network trace test" }`. Since the page is at `http://localhost:3000`, the full URL is `http://localhost:3000/messages`.
3. **Server —** In `message-wall/server.js`, the `app.post('/messages', ...)` route handles the request at lines 49–71. It reads and checks the message at lines 51–60.
4. **Database —** The route creates a timestamp and runs `insertMessage` at lines 62–63. The prepared SQL statement is `INSERT INTO messages (content, created_at) VALUES (?, ?)` at lines 30–32; it adds a row to the SQLite `messages` table.
5. **Response and page update —** The server sends status `201` and a JSON object with the saved message's `id`, `content`, and `created_at` at lines 65–70. This matches the DevTools response. The browser clears the input and calls `loadMessages()` at lines 74–75; `loadMessages()` makes a `GET /messages` request at lines 35–55 and redraws the list with the saved message.

The DevTools notes agree with the code: the POST uses `/messages`, sends the `content` JSON field, receives `201 Created`, and returns the saved message. The following GET request refreshes the list and returns status `200`.
