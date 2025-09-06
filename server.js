const express = require('express');
const cors = require('cors');
const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

// SQLite setup
const dbPath = path.join(__dirname, 'notes.db');
const db = new sqlite3.Database(dbPath);

db.serialize(() => {
  db.run(`CREATE TABLE IF NOT EXISTS notes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    text TEXT NOT NULL,
    created_at TEXT DEFAULT (datetime('now'))
  )`);
});

// Routes
app.get('/api/notes', (req, res) => {
  db.all('SELECT * FROM notes ORDER BY id DESC', [], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows);
  });
});

app.post('/api/notes', (req, res) => {
  const { text } = req.body;
  if (!text || !text.trim()) return res.status(400).json({ error: 'Text is required' });
  const stmt = db.prepare('INSERT INTO notes (text) VALUES (?)');
  stmt.run(text.trim(), function(err) {
    if (err) return res.status(500).json({ error: err.message });
    db.get('SELECT * FROM notes WHERE id = ?', [this.lastID], (err2, row) => {
      if (err2) return res.status(500).json({ error: err2.message });
      res.status(201).json(row);
    });
  });
  stmt.finalize();
});

app.put('/api/notes/:id', (req, res) => {
  const { id } = req.params;
  const { text } = req.body;
  if (!text || !text.trim()) return res.status(400).json({ error: 'Text is required' });
  const stmt = db.prepare('UPDATE notes SET text = ? WHERE id = ?');
  stmt.run(text.trim(), id, function(err) {
    if (err) return res.status(500).json({ error: err.message });
    if (this.changes === 0) return res.status(404).json({ error: 'Note not found' });
    db.get('SELECT * FROM notes WHERE id = ?', [id], (err2, row) => {
      if (err2) return res.status(500).json({ error: err2.message });
      res.json(row);
    });
  });
  stmt.finalize();
});

app.delete('/api/notes/:id', (req, res) => {
  const { id } = req.params;
  const stmt = db.prepare('DELETE FROM notes WHERE id = ?');
  stmt.run(id, function(err) {
    if (err) return res.status(500).json({ error: err.message });
    if (this.changes === 0) return res.status(404).json({ error: 'Note not found' });
    res.status(204).send();
  });
  stmt.finalize();
});

app.listen(PORT, () => {
  console.log(`✅ Notes API running on http://localhost:${PORT}`);
});
