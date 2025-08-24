// Deletes the SQLite DB file for a clean slate
const fs = require('fs');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env') });

const dbPath = process.env.DB_PATH || path.join(__dirname, '../op_disc.sqlite');
['', '-wal', '-shm'].forEach(suffix => {
  const p = dbPath + suffix;
  if (fs.existsSync(p)) {
    fs.unlinkSync(p);
    console.log('Removed', p);
  }
});
console.log('DB reset complete ✔');