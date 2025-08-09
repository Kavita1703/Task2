const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');
const sqlite3 = require('sqlite3').verbose();
const dbFile = './library.db';

const app = express();
app.use(cors());
app.use(bodyParser.json());

// Initialize DB
const db = new sqlite3.Database(dbFile);
db.serialize(()=>{
  db.run(`CREATE TABLE IF NOT EXISTS books (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    author TEXT,
    year INTEGER,
    available INTEGER DEFAULT 1
  )`);
});

// CRUD endpoints
app.get('/books', (req, res) => {
  db.all('SELECT * FROM books', [], (err, rows) => {
    if (err) return res.status(500).json({error: err.message});
    res.json(rows);
  });
});

app.get('/books/:id', (req, res) => {
  db.get('SELECT * FROM books WHERE id = ?', [req.params.id], (err, row) => {
    if (err) return res.status(500).json({error: err.message});
    if (!row) return res.status(404).json({error: 'Not found'});
    res.json(row);
  });
});

app.post('/books', (req, res) => {
  const {title, author, year, available} = req.body;
  if (!title) return res.status(400).json({error:'title required'});
  db.run('INSERT INTO books (title,author,year,available) VALUES (?,?,?,?)',
    [title, author||'', year||null, available===0?0:1],
    function(err){
      if (err) return res.status(500).json({error:err.message});
      db.get('SELECT * FROM books WHERE id = ?', [this.lastID], (e,row)=> res.status(201).json(row));
    });
});

app.put('/books/:id', (req, res) => {
  const {title, author, year, available} = req.body;
  db.run('UPDATE books SET title=?,author=?,year=?,available=? WHERE id=?',
    [title, author, year, available, req.params.id],
    function(err){
      if (err) return res.status(500).json({error:err.message});
      res.json({updated: this.changes});
    });
});

app.delete('/books/:id', (req, res) => {
  db.run('DELETE FROM books WHERE id=?', [req.params.id], function(err){
    if (err) return res.status(500).json({error:err.message});
    res.json({deleted: this.changes});
  });
});

const PORT = process.env.PORT || 4000;
app.listen(PORT, ()=> console.log('Library API running on', PORT));
