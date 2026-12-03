const router = require('express').Router();
const user = require('../controllers/userController');
const { protect, allowRoles } = require('../middleware/authMiddleware');
const { avatarUpload, resumeUpload } = require('../middleware/uploadMiddleware');
router.get('/profile', protect, allowRoles('candidate'), user.getProfile);
router.get('/profile/:id', protect, allowRoles('recruiter', 'admin'), user.getProfile);
router.put('/profile', protect, allowRoles('candidate'), user.updateProfile);
router.post('/avatar', protect, avatarUpload.single('avatar'), user.uploadAvatar);
router.post(
  '/resume',
  protect,
  allowRoles('candidate'),
  resumeUpload.single('resume'),
  user.uploadResume
);
module.exports = router;
