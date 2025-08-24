const db = require('../db');
const nowISO = () => new Date().toISOString();

exports.list = (_req, res) => {
  const rows = db.prepare('SELECT id, name, created_at FROM categories ORDER BY name ASC').all();
  res.json(rows);
};

exports.create = (req, res) => {
  const { name } = req.body || {};
  if (!name) return res.status(400).json({ error: 'name required' });
  try {
    const info = db.prepare('INSERT INTO categories (name, created_at) VALUES (?,?)').run(String(name).trim(), nowISO());
    const row = db.prepare('SELECT id, name, created_at FROM categories WHERE id = ?').get(info.lastInsertRowid);
    res.status(201).json(row);
  } catch (e) {
    res.status(400).json({ error: 'Category already exists' });
  }
};

exports.remove = (req, res) => {
  const id = Number(req.params.id);
  const info = db.prepare('DELETE FROM categories WHERE id = ?').run(id);
  if (info.changes === 0) return res.status(404).json({ error: 'Not found' });
  res.status(204).end();
};