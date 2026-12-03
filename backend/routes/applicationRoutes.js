const router = require('express').Router();
const app = require('../controllers/applicationController');
const { protect, allowRoles } = require('../middleware/authMiddleware');
const { resumeUpload } = require('../middleware/uploadMiddleware');
router.post(
  '/:jobId/apply',
  protect,
  allowRoles('candidate'),
  resumeUpload.single('resume'),
  app.apply
);
router.get('/my', protect, allowRoles('candidate'), app.myApplications);
router.get('/job/:jobId', protect, allowRoles('recruiter', 'admin'), app.forJob);
router.patch('/:id/status', protect, allowRoles('recruiter', 'admin'), app.updateStatus);
router.get('/saved', protect, allowRoles('candidate'), app.savedJobs);
router.post('/saved/:jobId', protect, allowRoles('candidate'), app.toggleSaved);
module.exports = router;
