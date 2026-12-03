const CandidateProfile = require('../models/CandidateProfile');
const User = require('../models/User');
const ActivityLog = require('../models/ActivityLog');
const Application = require('../models/Application');
const {
  uploadFile,
  removeFile,
  getPublicFilePath,
  getResumeFilePath
} = require('../utils/fileStorage');

exports.getProfile = async (req, res, next) => {
  try {
    const userId = req.params.id || req.user._id;
    if (
      String(userId) !== String(req.user._id) &&
      req.user.role !== 'recruiter' &&
      req.user.role !== 'admin'
    )
      return res.status(403).json({ success: false, message: 'Not allowed to view this profile' });
    const [user, profile] = await Promise.all([
      User.findById(userId).select('name email role avatar'),
      CandidateProfile.findOne({ user: userId }).populate('user', 'name email avatar')
    ]);
    if (!user) return res.status(404).json({ success: false, message: 'Profile not found' });
    const fields = [
      user.name,
      profile?.phone,
      profile?.location,
      profile?.headline,
      profile?.summary,
      profile?.skills?.length,
      profile?.education?.length,
      profile?.experience?.length,
      profile?.resume,
      profile?.linkedin
    ];
    const completion = Math.round((fields.filter(Boolean).length / fields.length) * 100);
    res.json({ success: true, user, profile, completion });
  } catch (error) {
    next(error);
  }
};

exports.updateProfile = async (req, res, next) => {
  try {
    const { name } = req.body;
    const profileData = {};
    for (const field of [
      'phone',
      'location',
      'headline',
      'summary',
      'education',
      'skills',
      'experience',
      'certifications',
      'projects',
      'achievements',
      'linkedin',
      'github'
    ]) {
      if (req.body[field] !== undefined) profileData[field] = req.body[field];
    }
    if (name) await User.findByIdAndUpdate(req.user._id, { name: String(name).trim() });
    const profile = await CandidateProfile.findOneAndUpdate(
      { user: req.user._id },
      { $set: profileData },
      { new: true, upsert: true, runValidators: true }
    );
    await ActivityLog.create({
      user: req.user._id,
      action: 'Updated candidate profile',
      entityType: 'CandidateProfile',
      entityId: profile._id
    });
    res.json({ success: true, profile });
  } catch (error) {
    next(error);
  }
};

exports.uploadAvatar = async (req, res, next) => {
  let uploaded;
  try {
    if (!req.file) return res.status(400).json({ success: false, message: 'Choose an image file' });
    uploaded = await uploadFile('profile-photos', req.file);
    const user = await User.findByIdAndUpdate(
      req.user._id,
      { avatar: uploaded.publicUrl },
      { new: true }
    ).select('name email role avatar');
    if (!user) {
      await removeFile('profile-photos', uploaded.path);
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    const previousPath = getPublicFilePath('profile-photos', req.user.avatar);
    if (previousPath)
      await removeFile('profile-photos', previousPath).catch((error) =>
        console.error('Could not remove the previous profile photo:', error.message)
      );
    res.json({ success: true, user });
  } catch (error) {
    if (uploaded?.path)
      await removeFile('profile-photos', uploaded.path).catch((cleanupError) =>
        console.error('Could not clean up the new profile photo:', cleanupError.message)
      );
    next(error);
  }
};

exports.uploadResume = async (req, res, next) => {
  let uploaded;
  try {
    if (!req.file) return res.status(400).json({ success: false, message: 'Choose a PDF resume' });
    uploaded = await uploadFile('resumes', req.file);
    const previousProfile = await CandidateProfile.findOne({ user: req.user._id });
    const resume = `/api/files/resume/${uploaded.path}`;
    const profile = await CandidateProfile.findOneAndUpdate(
      { user: req.user._id },
      { resume },
      { new: true, upsert: true }
    );
    const previousPath = getResumeFilePath(previousProfile?.resume);
    if (previousPath && previousProfile.resume !== resume) {
      try {
        const stillUsed = await Application.exists({ resume: previousProfile.resume });
        if (!stillUsed) await removeFile('resumes', previousPath);
      } catch (error) {
        console.error('Could not remove the previous resume:', error.message);
      }
    }
    res.json({ success: true, resume: profile.resume });
  } catch (error) {
    if (uploaded?.path)
      await removeFile('resumes', uploaded.path).catch((cleanupError) =>
        console.error('Could not clean up the new resume:', cleanupError.message)
      );
    next(error);
  }
};
