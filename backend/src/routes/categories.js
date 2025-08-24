const router = require('express').Router();
const c = require('../controllers/categoriesController');
const { requireAdmin } = require('../controllers/authController');

router.get('/', c.list);
router.post('/', requireAdmin, c.create);
router.delete('/:id', requireAdmin, c.remove);

module.exports = router;