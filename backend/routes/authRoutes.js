const router = require('express').Router();
const auth = require('../controllers/authController');
const { protect } = require('../middleware/authMiddleware');
router.post('/register', auth.register);
router.post('/login', auth.login);
router.get('/me', protect, auth.me);
router.post('/forgot-password', auth.forgotPassword);
router.post('/reset-password/:token', auth.resetPassword);
module.exports = router;
