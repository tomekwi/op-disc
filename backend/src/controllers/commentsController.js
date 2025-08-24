const db = require('../db');
const nowISO = () => new Date().toISOString();

exports.listForThread = (req, res) => {
  const id = Number(req.params.id);
  const rows = db.prepare(`
    SELECT c.id, c.thread_id, c.body, c.score, c.created_at, c.user_id,
           u.name AS author_name, u.clock_number AS author_clock
    FROM comments c
    LEFT JOIN users u ON u.id = c.user_id
    WHERE c.thread_id = ?
    ORDER BY c.score DESC, datetime(c.created_at) ASC
  `).all(id);
  res.json(rows);
};

exports.createForThread = (req, res) => {
  if (!req.user) return res.status(401).json({ error: 'Unauthorized' });
  const id = Number(req.params.id);
  const { body } = req.body || {};
  if (!body || String(body).trim() === '') return res.status(400).json({ error: 'body required' });
  const info = db.prepare('INSERT INTO comments (thread_id, body, score, user_id, created_at) VALUES (?,?,0,?,?)')
    .run(id, String(body).trim(), req.user.id, nowISO());
  res.status(201).json({ id: info.lastInsertRowid });
};

exports.vote = (req, res) => {
  const id = Number(req.params.id);
  const d = Number((req.body || {}).delta);
  if (![1,-1].includes(d)) return res.status(400).json({ error: 'delta must be 1 or -1' });
  const row = db.prepare('SELECT score FROM comments WHERE id = ?').get(id);
  if (!row) return res.status(404).json({ error: 'Not found' });
  const newScore = Math.max(-999, row.score + d);
  db.prepare('UPDATE comments SET score = ? WHERE id = ?').run(newScore, id);
  res.json({ id, score: newScore });
};

exports.remove = (req, res) => {
  const id = Number(req.params.id);
  if (!req.user) return res.status(401).json({ error: 'Unauthorized' });

  const cmt = db.prepare('SELECT id, user_id FROM comments WHERE id = ?').get(id);
  if (!cmt) return res.status(404).json({ error: 'Not found' });

  if (!req.user.is_admin && cmt.user_id !== req.user.id) {
    return res.status(403).json({ error: 'Forbidden' });
  }
  const info = db.prepare('DELETE FROM comments WHERE id = ?').run(id);
  if (info.changes === 0) return res.status(404).json({ error: 'Not found' });
  res.status(204).end();
};