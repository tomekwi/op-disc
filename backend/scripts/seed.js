// Seed extra demo data (categories, threads, comments)
require('dotenv').config({ path: require('path').join(__dirname, '../.env') });
const db = require('../src/db');

function now() { return new Date().toISOString(); }
function getUserIdByClock(clock) {
  const row = db.prepare('SELECT id FROM users WHERE clock_number = ?').get(String(clock));
  return row?.id;
}
function getCategoryIdByName(name) {
  const row = db.prepare('SELECT id FROM categories WHERE name = ?').get(String(name));
  return row?.id;
}

db.transaction(() => {
  // Categories
  ['MACHINE 3', 'MACHINE 4', 'MACHINE 5'].forEach(name => {
    db.prepare('INSERT OR IGNORE INTO categories (name, created_at) VALUES (?,?)')
      .run(name, now());
  });

  const adminId = getUserIdByClock('99999');
  const aliceId = getUserIdByClock('10001');
  const bobId   = getUserIdByClock('10002');

  const cats = [
    getCategoryIdByName('MACHINE 1'),
    getCategoryIdByName('MACHINE 2'),
    getCategoryIdByName('MACHINE 3'),
    getCategoryIdByName('MACHINE 4'),
    getCategoryIdByName('MACHINE 5')
  ].filter(Boolean);

  // Threads (a couple in each category)
  const insertThread = db.prepare(
    'INSERT INTO threads (category_id, title, body, user_id, created_at) VALUES (?,?,?,?,?)'
  );
  const insertComment = db.prepare(
    'INSERT INTO comments (thread_id, body, score, user_id, created_at) VALUES (?,?,?,?,?)'
  );

  cats.forEach((catId, i) => {
    const t1 = insertThread.run(catId, `Sample thread ${i+1}A`,
      'Quick note on using the app.', adminId, now()).lastInsertRowid;
    const t2 = insertThread.run(catId, `Sample thread ${i+1}B`,
      'Another discussion starter.', aliceId, now()).lastInsertRowid;

    // Comments with some votes
    insertComment.run(t1, 'This is helpful 👍', 3, bobId, now());
    insertComment.run(t1, 'Can confirm it works.', 1, aliceId, now());
    insertComment.run(t2, 'I have the same question.', 0, bobId, now());
    insertComment.run(t2, 'Try the new + Thread dialog.', 2, adminId, now());
  });
})();

console.log('Seed complete ✔');