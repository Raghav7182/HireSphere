const path = require('path');
const fs = require('fs');
const CandidateProfile = require('../models/CandidateProfile');
const Application = require('../models/Application');
const { getResumeFilePath, createResumeSignedUrl } = require('../utils/fileStorage');

exports.viewResume = async (req, res, next) => {
  try {
    const filename = req.params.filename;
    const legacyFilename = /^\d+-\d+\.pdf$/i.test(filename);
    const reference = `/api/files/resume/${filename}`;
    const storagePath = getResumeFilePath(reference);
    if (!legacyFilename && !storagePath)
      return res.status(400).json({ success: false, message: 'Invalid resume path' });

    let allowed = req.user.role === 'admin';
    if (req.user.role === 'candidate') {
      const profile = await CandidateProfile.findOne({ user: req.user._id });
      const isProfileResume = profile?.resume === reference;
      const isApplicationResume = await Application.exists({
        candidate: req.user._id,
        resume: reference
      });
      allowed = isProfileResume || Boolean(isApplicationResume);
    }
    if (req.user.role === 'recruiter') {
      const jobIds = await require('../models/Job')
        .find({ recruiter: req.user._id })
        .distinct('_id');
      allowed = await Application.exists({
        job: { $in: jobIds },
        resume: reference
      });
    }
    if (!allowed)
      return res
        .status(403)
        .json({ success: false, message: 'You do not have permission to view this resume' });
    const filePath = path.join(__dirname, '..', 'uploads', 'resumes', filename);
    if (legacyFilename && fs.existsSync(filePath))
      return res.type('application/pdf').sendFile(filePath);
    if (!storagePath)
      return res.status(404).json({ success: false, message: 'Resume file not found' });

    const signedUrl = await createResumeSignedUrl(storagePath);
    res.json({ success: true, signedUrl, expiresIn: 300 });
  } catch (error) {
    next(error);
  }
};
