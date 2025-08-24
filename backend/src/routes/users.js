const router = require('express').Router();
const u = require('../controllers/usersController');
const { requireAdmin } = require('../controllers/authController');

router.get('/', requireAdmin, u.list);
router.post('/', requireAdmin, u.create);
router.delete('/:id', requireAdmin, u.remove);

module.exports = router;