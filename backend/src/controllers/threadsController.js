const db = require('../db');
const nowISO = () => new Date().toISOString();

exports.list = (req, res) => {
  const { category_id, q } = req.query;
  let sql = 'SELECT id, category_id, title, body, user_id, created_at FROM threads WHERE 1=1';
  const params = [];
  if (category_id) { sql += ' AND category_id = ?'; params.push(Number(category_id)); }
  if (q) { sql += ' AND (LOWER(title) LIKE ? OR LOWER(body) LIKE ?)'; const s = `%${String(q).toLowerCase()}%`; params.push(s, s); }
  sql += ' ORDER BY datetime(created_at) DESC';
  const rows = db.prepare(sql).all(...params);
  res.json(rows);
};

exports.get = (req, res) => {
  const id = Number(req.params.id);
  const t = db.prepare('SELECT id, category_id, title, body, user_id, created_at FROM threads WHERE id = ?').get(id);
  if (!t) return res.status(404).json({ error: 'Not found' });
  res.json(t);
};

exports.create = (req, res) => {
  if (!req.user) return res.status(401).json({ error: 'Unauthorized' });
  const { category_id, title, body } = req.body || {};
  if (!category_id || !title) return res.status(400).json({ error: 'category_id and title required' });
  const exists = db.prepare('SELECT id FROM categories WHERE id = ?').get(Number(category_id));
  if (!exists) return res.status(400).json({ error: 'Unknown category_id' });
  const info = db.prepare('INSERT INTO threads (category_id, title, body, user_id, created_at) VALUES (?,?,?,?,?)')
    .run(Number(category_id), String(title).trim(), body ? String(body) : null, req.user.id, nowISO());
  res.status(201).json({ id: info.lastInsertRowid });
};

exports.remove = (req, res) => {
  const id = Number(req.params.id);
  const info = db.prepare('DELETE FROM threads WHERE id = ?').run(id);
  if (info.changes === 0) return res.status(404).json({ error: 'Not found' });
  res.status(204).end();
};