const router = require('express').Router();
const reports = require('../controllers/reportController');
const { protect, allowRoles } = require('../middleware/authMiddleware');
router.post('/', protect, allowRoles('candidate', 'recruiter'), reports.create);
router.get('/', protect, allowRoles('admin'), reports.list);
router.patch('/:id', protect, allowRoles('admin'), reports.update);
module.exports = router;
