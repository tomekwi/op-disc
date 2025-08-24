const db = require('../db');
const nowISO = () => new Date().toISOString();

exports.list = (_req, res) => {
  const rows = db.prepare('SELECT id, name, clock_number, is_admin, created_at FROM users ORDER BY name ASC').all();
  res.json(rows);
};

exports.create = (req, res) => {
  const { name, clock_number, is_admin } = req.body || {};
  if (!name || !clock_number) return res.status(400).json({ error: 'name and clock_number required' });
  try {
    const info = db.prepare('INSERT INTO users (name, clock_number, is_admin, created_at) VALUES (?,?,?,?)')
      .run(String(name).trim(), String(clock_number).trim(), is_admin ? 1 : 0, nowISO());
    const row = db.prepare('SELECT id, name, clock_number, is_admin, created_at FROM users WHERE id = ?').get(info.lastInsertRowid);
    res.status(201).json(row);
  } catch (e) {
    res.status(400).json({ error: 'Clock number must be unique' });
  }
};

exports.remove = (req, res) => {
  const id = Number(req.params.id);
  const info = db.prepare('DELETE FROM users WHERE id = ?').run(id);
  if (info.changes === 0) return res.status(404).json({ error: 'Not found' });
  res.status(204).end();
};