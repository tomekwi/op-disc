const express = require('express');
const path = require('path');
const cors = require('cors');

require('./db'); // init schema + seeds

const { middleware: attachUser } = require('./controllers/authController');

const categories = require('./routes/categories');
const threads = require('./routes/threads');
const comments = require('./routes/comments');
const users = require('./routes/users');
const auth = require('./routes/auth');

const app = express();
app.use(cors());
app.use(express.json());
app.use(attachUser);

app.use('/api/categories', categories);
app.use('/api/threads', threads);
app.use('/api/comments', comments);
app.use('/api/users', users);
app.use('/api/auth', auth);

app.use(express.static(path.join(__dirname, '../../frontend/public')));
app.get('*', (_req, res) => res.sendFile(path.join(__dirname, '../../frontend/public/index.html')));

module.exports = app;