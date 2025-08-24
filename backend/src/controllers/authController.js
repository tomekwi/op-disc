const crypto = require('crypto');
const db = require('../db');

const sessions = new Map();
const makeToken = () => crypto.randomBytes(24).toString('hex');

exports.middleware = (req, _res, next) => {
  const auth = req.headers['authorization'] || '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7) : null;
  if (token && sessions.has(token)) req.user = sessions.get(token);
  next();
};

exports.requireAuth = (req, res, next) => {
  if (!req.user) return res.status(401).json({ error: 'Unauthorized' });
  next();
};

exports.requireAdmin = (req, res, next) => {
  if (!req.user) return res.status(401).json({ error: 'Unauthorized' });
  if (!req.user.is_admin) return res.status(403).json({ error: 'Forbidden' });
  next();
};

exports.login = (req, res) => {
  const { clock_number } = req.body || {};
  if (!clock_number) return res.status(400).json({ error: 'clock_number required' });
  const user = db.prepare('SELECT id, name, clock_number, is_admin FROM users WHERE clock_number = ?').get(String(clock_number).trim());
  if (!user) return res.status(404).json({ error: 'Unknown clock number' });
  const token = makeToken();
  sessions.set(token, user);
  res.json({ token, user });
};

exports.me = (req, res) => {
  if (!req.user) return res.status(401).json({ error: 'Unauthorized' });
  res.json(req.user);
};

exports.logout = (req, res) => {
  const auth = req.headers['authorization'] || '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7) : null;
  if (token) sessions.delete(token);
  res.status(204).end();
};