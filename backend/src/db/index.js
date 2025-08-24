const Database = require('better-sqlite3');
const fs = require('fs');
const path = require('path');

const DB_PATH = process.env.DB_PATH || path.join(__dirname, '../../op_disc.sqlite');
const db = new Database(DB_PATH);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

const schema = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8');
db.exec(schema);

function hasRows(table) {
  const row = db.prepare(`SELECT COUNT(*) AS c FROM ${table}`).get();
  return row.c > 0;
}

if (!hasRows('users')) {
  const now = new Date().toISOString();
  db.prepare('INSERT INTO users (name, clock_number, is_admin, created_at) VALUES (?,?,?,?)')
    .run('Admin', '99999', 1, now);
  db.prepare('INSERT INTO users (name, clock_number, is_admin, created_at) VALUES (?,?,?,?)')
    .run('Alice Operator', '10001', 0, now);
  db.prepare('INSERT INTO users (name, clock_number, is_admin, created_at) VALUES (?,?,?,?)')
    .run('Bob Operator', '10002', 0, now);
}

if (!hasRows('categories')) {
  const now = new Date().toISOString();
  db.prepare('INSERT INTO categories (name, created_at) VALUES (?,?)').run('MACHINE 1', now);
  db.prepare('INSERT INTO categories (name, created_at) VALUES (?,?)').run('MACHINE 2', now);
}

module.exports = db;