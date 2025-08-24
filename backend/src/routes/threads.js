const router = require('express').Router();
const t = require('../controllers/threadsController');
const cm = require('../controllers/commentsController');
const { requireAuth, requireAdmin } = require('../controllers/authController');

router.get('/', t.list);
router.get('/:id', t.get);

router.post('/', requireAuth, t.create);
router.delete('/:id', requireAdmin, t.remove);

router.get('/:id/comments', cm.listForThread);
router.post('/:id/comments', requireAuth, cm.createForThread);

module.exports = router;