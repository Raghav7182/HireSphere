const Interview = require('../models/Interview');
const Application = require('../models/Application');
const Notification = require('../models/Notification');
const InterviewFeedback = require('../models/InterviewFeedback');

exports.schedule = async (req, res, next) => {
  try {
    const application = await Application.findById(req.body.application).populate('job');
    if (!application)
      return res.status(404).json({ success: false, message: 'Application not found' });
    if (req.user.role !== 'admin' && String(application.job.recruiter) !== String(req.user._id))
      return res
        .status(403)
        .json({ success: false, message: 'You cannot schedule for this application' });
    const date = new Date(req.body.date);
    if (Number.isNaN(date.getTime()) || date <= new Date())
      return res
        .status(400)
        .json({ success: false, message: 'Interview date must be in the future' });
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(req.body.time || ''))
      return res.status(400).json({ success: false, message: 'Enter the interview time as HH:MM' });
    if (!['Video', 'Phone', 'In-person'].includes(req.body.type))
      return res.status(400).json({ success: false, message: 'Choose an interview type' });
    if (req.body.type === 'Video' && !req.body.meetingLink)
      return res
        .status(400)
        .json({ success: false, message: 'Add a meeting link for a video interview' });
    if (req.body.type === 'In-person' && !req.body.location)
      return res
        .status(400)
        .json({ success: false, message: 'Add a location for an in-person interview' });
    const interview = await Interview.create({
      application: application._id,
      date,
      time: req.body.time,
      type: req.body.type,
      meetingLink: req.body.meetingLink,
      location: req.body.location,
      round: req.body.round,
      interviewer: req.user._id,
      status: 'scheduled'
    });
    application.status = 'Interview Scheduled';
    application.statusHistory.push({ status: application.status, changedBy: req.user._id });
    await application.save();
    await Notification.create({
      user: application.candidate,
      type: 'interview',
      message: `Interview scheduled for ${application.job.title} on ${date.toLocaleDateString()}`
    });
    res.status(201).json({ success: true, interview });
  } catch (e) {
    next(e);
  }
};

exports.myInterviews = async (req, res, next) => {
  try {
    let applications;
    if (req.user.role === 'candidate')
      applications = await Application.find({ candidate: req.user._id }).distinct('_id');
    else if (req.user.role === 'recruiter') {
      const jobs = await require('../models/Job').find({ recruiter: req.user._id }).distinct('_id');
      applications = await Application.find({ job: { $in: jobs } }).distinct('_id');
    }
    const query = req.user.role === 'admin' ? {} : { application: { $in: applications } };
    const interviews = await Interview.find(query)
      .populate({
        path: 'application',
        populate: [
          { path: 'candidate', select: 'name email' },
          { path: 'job', select: 'title company' }
        ]
      })
      .sort({ date: 1 });
    res.json({ success: true, interviews });
  } catch (e) {
    next(e);
  }
};

exports.updateInterview = async (req, res, next) => {
  try {
    const interview = await Interview.findById(req.params.id).populate({
      path: 'application',
      populate: 'job'
    });
    if (!interview) return res.status(404).json({ success: false, message: 'Interview not found' });
    if (
      req.user.role !== 'admin' &&
      String(interview.application.job.recruiter) !== String(req.user._id)
    )
      return res.status(403).json({ success: false, message: 'You cannot update this interview' });
    if (req.body.date) {
      const date = new Date(req.body.date);
      if (Number.isNaN(date.getTime()) || date <= new Date())
        return res
          .status(400)
          .json({ success: false, message: 'New interview date must be in the future' });
      interview.date = date;
    }
    if (req.body.time && !/^([01]\d|2[0-3]):[0-5]\d$/.test(req.body.time))
      return res.status(400).json({ success: false, message: 'Enter the interview time as HH:MM' });
    if (req.body.type && !['Video', 'Phone', 'In-person'].includes(req.body.type))
      return res.status(400).json({ success: false, message: 'Choose a valid interview type' });
    if (req.body.status && !['scheduled', 'completed', 'cancelled'].includes(req.body.status))
      return res.status(400).json({ success: false, message: 'Choose a valid interview status' });
    for (const key of ['time', 'type', 'meetingLink', 'location', 'status'])
      if (req.body[key] !== undefined) interview[key] = req.body[key];
    if (interview.type === 'Video' && !interview.meetingLink)
      return res
        .status(400)
        .json({ success: false, message: 'Add a meeting link for a video interview' });
    if (interview.type === 'In-person' && !interview.location)
      return res
        .status(400)
        .json({ success: false, message: 'Add a location for an in-person interview' });
    await interview.save();
    const message =
      interview.status === 'cancelled'
        ? 'Your interview has been cancelled'
        : 'Your interview has been updated';
    await Notification.create({
      user: interview.application.candidate,
      type: 'interview',
      message
    });
    res.json({ success: true, interview });
  } catch (e) {
    next(e);
  }
};

exports.addFeedback = async (req, res, next) => {
  try {
    const interview = await Interview.findById(req.body.interview).populate({
      path: 'application',
      populate: 'job'
    });
    if (!interview) return res.status(404).json({ success: false, message: 'Interview not found' });
    if (
      req.user.role !== 'admin' &&
      (req.user.role !== 'recruiter' ||
        String(interview.application.job.recruiter) !== String(req.user._id))
    )
      return res
        .status(403)
        .json({ success: false, message: 'You cannot evaluate this interview' });
    const totalScore =
      Number(req.body.technicalKnowledge) +
      Number(req.body.problemSolving) +
      Number(req.body.communication) +
      Number(req.body.practicalSkills) +
      Number(req.body.confidence);
    const feedback = await InterviewFeedback.findOneAndUpdate(
      { interview: interview._id },
      { ...req.body, interviewer: req.user._id, totalScore },
      { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
    );
    res.status(201).json({ success: true, feedback });
  } catch (e) {
    next(e);
  }
};
exports.feedbackForInterview = async (req, res, next) => {
  try {
    const interview = await Interview.findById(req.params.id).populate({
      path: 'application',
      populate: 'job'
    });
    if (!interview) return res.status(404).json({ success: false, message: 'Interview not found' });
    const isCandidate =
      req.user.role === 'candidate' &&
      String(interview.application.candidate) === String(req.user._id);
    const isRecruiter =
      req.user.role === 'recruiter' &&
      String(interview.application.job.recruiter) === String(req.user._id);
    if (!isCandidate && !isRecruiter && req.user.role !== 'admin')
      return res
        .status(403)
        .json({ success: false, message: 'You cannot view this interview feedback' });
    const feedback = await InterviewFeedback.findOne({ interview: interview._id }).populate(
      'interviewer',
      'name'
    );
    res.json({ success: true, feedback });
  } catch (e) {
    next(e);
  }
};
