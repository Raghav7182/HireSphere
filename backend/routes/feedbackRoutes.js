const router = require('express').Router();
const interview = require('../controllers/interviewController');
const { protect, allowRoles } = require('../middleware/authMiddleware');
router.post('/', protect, allowRoles('recruiter', 'admin'), interview.addFeedback);
router.get(
  '/:id',
  protect,
  allowRoles('candidate', 'recruiter', 'admin'),
  interview.feedbackForInterview
);
module.exports = router;
