const Application = require('../models/Application');
const CandidateProfile = require('../models/CandidateProfile');
const Job = require('../models/Job');
const Notification = require('../models/Notification');
const ActivityLog = require('../models/ActivityLog');
const { uploadFile, removeFile } = require('../utils/fileStorage');

exports.apply = async (req, res, next) => {
  let uploadedResume;
  try {
    const job = await Job.findById(req.params.jobId);
    if (!job || job.status !== 'active')
      return res
        .status(400)
        .json({ success: false, message: 'This job is not accepting applications' });
    if (job.deadline && job.deadline < new Date())
      return res
        .status(400)
        .json({ success: false, message: 'The application deadline has passed' });
    if (await Application.exists({ job: job._id, candidate: req.user._id }))
      return res
        .status(409)
        .json({ success: false, message: 'You have already applied for this job' });

    const profile = req.file ? null : await CandidateProfile.findOne({ user: req.user._id });
    if (req.file) uploadedResume = await uploadFile('resumes', req.file);
    const resume = uploadedResume ? `/api/files/resume/${uploadedResume.path}` : profile?.resume;
    if (!resume)
      return res.status(400).json({
        success: false,
        message: 'Upload a resume in your profile or with this application'
      });

    let application;
    try {
      application = await Application.create({
        job: job._id,
        candidate: req.user._id,
        resume,
        statusHistory: [{ status: 'Applied', changedBy: req.user._id }]
      });
      uploadedResume = null;
    } catch (error) {
      if (uploadedResume?.path) {
        await removeFile('resumes', uploadedResume.path).catch((cleanupError) =>
          console.error('Could not clean up the unapplied resume:', cleanupError.message)
        );
        uploadedResume = null;
      }
      throw error;
    }
    await Promise.all([
      Notification.create({
        user: job.recruiter,
        type: 'application',
        message: `${req.user.name} applied for ${job.title}`
      }),
      ActivityLog.create({
        user: req.user._id,
        action: 'Applied for job',
        entityType: 'Application',
        entityId: application._id
      })
    ]);
    res
      .status(201)
      .json({ success: true, application, message: 'Application submitted successfully' });
  } catch (error) {
    if (uploadedResume?.path)
      await removeFile('resumes', uploadedResume.path).catch((cleanupError) =>
        console.error('Could not clean up the unapplied resume:', cleanupError.message)
      );
    if (error.code === 11000)
      return res
        .status(409)
        .json({ success: false, message: 'You have already applied for this job' });
    next(error);
  }
};

exports.myApplications = async (req, res, next) => {
  try {
    const applications = await Application.find({ candidate: req.user._id })
      .populate({ path: 'job', populate: { path: 'company', select: 'name logo' } })
      .sort({ createdAt: -1 });
    res.json({ success: true, applications });
  } catch (error) {
    next(error);
  }
};

exports.forJob = async (req, res, next) => {
  try {
    const job = await Job.findById(req.params.jobId);
    if (!job) return res.status(404).json({ success: false, message: 'Job not found' });
    if (req.user.role !== 'admin' && String(job.recruiter) !== String(req.user._id))
      return res
        .status(403)
        .json({ success: false, message: 'You cannot view these applications' });
    const query = { job: job._id };
    if (req.query.status) {
      const allowedStatuses = [
        'Applied',
        'Under Review',
        'Shortlisted',
        'Interview Scheduled',
        'Selected',
        'Rejected'
      ];
      if (!allowedStatuses.includes(req.query.status))
        return res
          .status(400)
          .json({ success: false, message: 'Choose a valid application status' });
      query.status = req.query.status;
    }

    const profileQuery = {};
    if (req.query.skill) {
      const skill = String(req.query.skill)
        .trim()
        .replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      if (skill) profileQuery.skills = { $regex: skill, $options: 'i' };
    }
    if (req.query.experience) {
      const experience = String(req.query.experience)
        .trim()
        .replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      if (experience) {
        profileQuery.experience = {
          $elemMatch: {
            $or: [
              { title: { $regex: experience, $options: 'i' } },
              { company: { $regex: experience, $options: 'i' } },
              { description: { $regex: experience, $options: 'i' } }
            ]
          }
        };
      }
    }
    if (Object.keys(profileQuery).length) {
      const candidateIds = await CandidateProfile.find(profileQuery).distinct('user');
      query.candidate = { $in: candidateIds };
    }

    const applications = await Application.find(query)
      .populate('candidate', 'name email avatar')
      .sort({ createdAt: -1 });
    const enriched = await Promise.all(
      applications.map(async (app) => ({
        ...app.toObject(),
        profile: await CandidateProfile.findOne({ user: app.candidate._id })
      }))
    );
    res.json({ success: true, applications: enriched });
  } catch (error) {
    next(error);
  }
};

exports.updateStatus = async (req, res, next) => {
  try {
    const allowed = [
      'Applied',
      'Under Review',
      'Shortlisted',
      'Interview Scheduled',
      'Selected',
      'Rejected'
    ];
    if (!allowed.includes(req.body.status))
      return res.status(400).json({ success: false, message: 'Choose a valid application status' });
    const application = await Application.findById(req.params.id).populate('job');
    if (!application)
      return res.status(404).json({ success: false, message: 'Application not found' });
    if (req.user.role !== 'admin' && String(application.job.recruiter) !== String(req.user._id))
      return res
        .status(403)
        .json({ success: false, message: 'You cannot update this application' });
    const statusChanged = application.status !== req.body.status;
    application.status = req.body.status;
    if (req.body.notes !== undefined)
      application.recruiterNotes = String(req.body.notes).slice(0, 3000);
    if (statusChanged)
      application.statusHistory.push({ status: req.body.status, changedBy: req.user._id });
    await application.save();
    if (statusChanged)
      await Notification.create({
        user: application.candidate,
        type: 'application_status',
        message: `Your application for ${application.job.title} is now ${application.status}`
      });
    res.json({ success: true, application });
  } catch (error) {
    next(error);
  }
};

exports.toggleSaved = async (req, res, next) => {
  const SavedJob = require('../models/SavedJob');
  try {
    const job = await Job.findOne({ _id: req.params.jobId, status: 'active' });
    if (!job) return res.status(404).json({ success: false, message: 'Job not found' });
    const saved = await SavedJob.findOne({ user: req.user._id, job: job._id });
    if (saved) {
      await saved.deleteOne();
      return res.json({ success: true, saved: false });
    }
    await SavedJob.create({ user: req.user._id, job: job._id });
    res.status(201).json({ success: true, saved: true });
  } catch (error) {
    next(error);
  }
};
exports.savedJobs = async (req, res, next) => {
  const SavedJob = require('../models/SavedJob');
  try {
    const saved = await SavedJob.find({ user: req.user._id })
      .populate({ path: 'job', populate: { path: 'company', select: 'name logo' } })
      .sort({ createdAt: -1 });
    res.json({ success: true, jobs: saved.map((item) => item.job).filter(Boolean) });
  } catch (e) {
    next(e);
  }
};
