const Report = require('../models/Report');
const Job = require('../models/Job');
const User = require('../models/User');
const ActivityLog = require('../models/ActivityLog');

exports.create = async (req, res, next) => {
  try {
    const { targetType, target, reason, details } = req.body;
    if (!['job', 'user'].includes(targetType) || !target || !reason?.trim())
      return res
        .status(400)
        .json({ success: false, message: 'Choose a target and provide a reason' });
    const exists =
      targetType === 'job' ? await Job.exists({ _id: target }) : await User.exists({ _id: target });
    if (!exists)
      return res
        .status(404)
        .json({ success: false, message: 'The item you are reporting could not be found' });
    const report = await Report.create({
      reporter: req.user._id,
      targetType,
      target,
      reason: reason.trim(),
      details
    });
    await ActivityLog.create({
      user: req.user._id,
      action: `Reported ${targetType}`,
      entityType: 'Report',
      entityId: report._id
    });
    res.status(201).json({ success: true, report, message: 'Report sent to the admin team' });
  } catch (error) {
    next(error);
  }
};
exports.list = async (req, res, next) => {
  try {
    const reports = await Report.find()
      .populate('reporter', 'name email')
      .sort({ createdAt: -1 })
      .limit(200);
    res.json({ success: true, reports });
  } catch (error) {
    next(error);
  }
};
exports.update = async (req, res, next) => {
  try {
    if (!['reviewed', 'dismissed'].includes(req.body.status))
      return res.status(400).json({ success: false, message: 'Choose reviewed or dismissed' });
    const report = await Report.findByIdAndUpdate(
      req.params.id,
      { status: req.body.status },
      { new: true }
    );
    if (!report) return res.status(404).json({ success: false, message: 'Report not found' });
    res.json({ success: true, report });
  } catch (error) {
    next(error);
  }
};
