const router = require('express').Router();
const a = require('../controllers/authController');

router.post('/login', a.login);
router.get('/me', a.me);
router.post('/logout', a.logout);

module.exports = router;