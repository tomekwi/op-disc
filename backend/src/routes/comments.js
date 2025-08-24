const router = require('express').Router();
const cm = require('../controllers/commentsController');
const { requireAuth } = require('../controllers/authController');

router.post('/:id/vote', cm.vote);
router.delete('/:id', requireAuth, cm.remove);

module.exports = router;