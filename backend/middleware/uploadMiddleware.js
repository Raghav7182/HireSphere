const multer = require('multer');
const path = require('path');

function makeUpload(allowedTypes, maxMb) {
  return multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: maxMb * 1024 * 1024 },
    fileFilter: (req, file, done) => {
      const extension = path.extname(file.originalname).toLowerCase();
      const extensionsByType = {
        'image/jpeg': ['.jpg', '.jpeg'],
        'image/png': ['.png'],
        'image/webp': ['.webp'],
        'application/pdf': ['.pdf']
      };
      if (
        allowedTypes.includes(file.mimetype) &&
        (extensionsByType[file.mimetype] || []).includes(extension)
      )
        return done(null, true);
      const error = new Error(`Unsupported file type. Allowed: ${allowedTypes.join(', ')}`);
      error.status = 400;
      done(error);
    }
  });
}

module.exports = {
  avatarUpload: makeUpload(['image/jpeg', 'image/png', 'image/webp'], 3),
  logoUpload: makeUpload(['image/jpeg', 'image/png', 'image/webp'], 3),
  resumeUpload: makeUpload(['application/pdf'], 5)
};
