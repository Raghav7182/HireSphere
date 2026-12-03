const router = require('express').Router();
const { protect, allowRoles } = require('../middleware/authMiddleware');
const files = require('../controllers/fileController');
router.get(
  '/resume/:filename',
  protect,
  allowRoles('candidate', 'recruiter', 'admin'),
  files.viewResume
);
module.exports = router;
