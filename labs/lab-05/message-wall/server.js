// server.js: the Digital Message Wall server.
// Express handles web requests; node:sqlite (built into Node) stores the data.

const path = require('node:path');
const express = require('express');
const { DatabaseSync } = require('node:sqlite');

const PORT = 3000;
const MAX_LENGTH = 280; // longest message we accept, in characters

// ---------- Database ----------
// Open the database file. If messages.db doesn't exist yet, SQLite creates it.
// Because it's a file on disk, messages survive a server restart.
const db = new DatabaseSync(path.join(__dirname, 'messages.db'));

// Create the messages table the first time only (IF NOT EXISTS).
//   id         - a number SQLite assigns automatically to each row
//   content    - the message text
//   created_at - when it was posted, stored as ISO text, e.g. 2026-12-01T18:30:00.000Z
db.exec(`
  CREATE TABLE IF NOT EXISTS messages (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    content    TEXT    NOT NULL,
    created_at TEXT    NOT NULL
  )
`);

// Prepared statements: SQL with ? placeholders. SQLite fills in the values
// safely, so a message containing SQL code can't change the query (SQL injection).
const insertMessage = db.prepare(
  'INSERT INTO messages (content, created_at) VALUES (?, ?)'
);
const selectAllMessages = db.prepare(
  'SELECT id, content, created_at FROM messages ORDER BY id DESC' // newest first
);

// ---------- Web server ----------
const app = express();

app.use(express.json()); // turn JSON request bodies into req.body
app.use(express.static(path.join(__dirname, 'public'))); // serve index.html

// GET /messages: send back every message as JSON.
app.get('/messages', (req, res) => {
  const messages = selectAllMessages.all();
  res.json(messages);
});

// POST /messages: save a new message. Expects JSON like { "content": "Hello" }.
app.post('/messages', (req, res) => {
  const content = typeof req.body?.content === 'string' ? req.body.content.trim() : '';

  if (content === '') {
    return res.status(400).json({ error: 'Message cannot be empty.' });
  }
  if (content.length > MAX_LENGTH) {
    return res
      .status(400)
      .json({ error: `Message must be ${MAX_LENGTH} characters or fewer.` });
  }

  const createdAt = new Date().toISOString();
  const result = insertMessage.run(content, createdAt);

  // 201 = "Created". Send the saved message back so the page can show it.
  res.status(201).json({
    id: Number(result.lastInsertRowid),
    content,
    created_at: createdAt,
  });
});

app.listen(PORT, () => {
  console.log(`Message Wall running at http://localhost:${PORT}`);
});
