const router = require('express').Router();
const company = require('../controllers/companyController');
const { protect, allowRoles } = require('../middleware/authMiddleware');
const { logoUpload } = require('../middleware/uploadMiddleware');
router.get('/', company.listCompanies);
router.post(
  '/',
  protect,
  allowRoles('recruiter'),
  logoUpload.single('logo'),
  company.createCompany
);
router.get('/mine', protect, allowRoles('recruiter'), company.myCompany);
router.put(
  '/mine',
  protect,
  allowRoles('recruiter'),
  logoUpload.single('logo'),
  company.updateCompany
);
router.patch('/:id/review', protect, allowRoles('admin'), company.reviewCompany);
module.exports = router;
