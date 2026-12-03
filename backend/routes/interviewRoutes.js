const router = require('express').Router();
const interview = require('../controllers/interviewController');
const { protect, allowRoles } = require('../middleware/authMiddleware');
router.get('/my', protect, interview.myInterviews);
router.post('/', protect, allowRoles('recruiter', 'admin'), interview.schedule);
router.put('/:id', protect, allowRoles('recruiter', 'admin'), interview.updateInterview);
module.exports = router;
