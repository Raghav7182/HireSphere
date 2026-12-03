const User = require('../models/User');
const Company = require('../models/Company');
const Job = require('../models/Job');
const Application = require('../models/Application');
const ActivityLog = require('../models/ActivityLog');

exports.dashboard = async (req, res, next) => {
  try {
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 5);
    sixMonthsAgo.setDate(1);
    sixMonthsAgo.setHours(0, 0, 0, 0);

    const [
      users,
      companies,
      pendingCompanies,
      jobs,
      pendingJobs,
      applications,
      selectedApplications,
      applicationsByStatus,
      applicationsByMonth,
      applicationsByJob,
      recentActivity
    ] = await Promise.all([
      User.countDocuments(),
      Company.countDocuments(),
      Company.countDocuments({ verificationStatus: 'pending' }),
      Job.countDocuments(),
      Job.countDocuments({ status: 'pending' }),
      Application.countDocuments(),
      Application.countDocuments({ status: 'Selected' }),
      Application.aggregate([
        { $group: { _id: '$status', count: { $sum: 1 } } },
        { $sort: { _id: 1 } }
      ]),
      Application.aggregate([
        { $match: { createdAt: { $gte: sixMonthsAgo } } },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m', date: '$createdAt' } },
            count: { $sum: 1 }
          }
        },
        { $sort: { _id: 1 } }
      ]),
      Application.aggregate([
        { $group: { _id: '$job', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 5 },
        {
          $lookup: {
            from: 'jobs',
            localField: '_id',
            foreignField: '_id',
            as: 'job'
          }
        },
        { $unwind: '$job' },
        { $project: { _id: 0, jobId: '$job._id', title: '$job.title', count: 1 } }
      ]),
      ActivityLog.find().populate('user', 'name role').sort({ createdAt: -1 }).limit(20)
    ]);
    res.json({
      success: true,
      stats: {
        users,
        companies,
        pendingCompanies,
        jobs,
        pendingJobs,
        applications,
        selectedApplications,
        selectionRate: applications ? Math.round((selectedApplications / applications) * 100) : 0,
        applicationsByStatus,
        applicationsByMonth,
        applicationsByJob
      },
      recentActivity
    });
  } catch (e) {
    next(e);
  }
};
exports.users = async (req, res, next) => {
  try {
    const query = {};
    if (req.query.role) query.role = req.query.role;
    if (req.query.search) {
      const search = String(req.query.search).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      query.$or = [{ name: new RegExp(search, 'i') }, { email: new RegExp(search, 'i') }];
    }
    const users = await User.find(query)
      .select('name email role isActive avatar createdAt')
      .sort({ createdAt: -1 })
      .limit(200);
    res.json({ success: true, users });
  } catch (e) {
    next(e);
  }
};
exports.setUserStatus = async (req, res, next) => {
  try {
    if (typeof req.body.isActive !== 'boolean')
      return res.status(400).json({ success: false, message: 'isActive must be a boolean' });
    if (String(req.params.id) === String(req.user._id))
      return res
        .status(400)
        .json({ success: false, message: 'You cannot deactivate your own admin account' });
    const user = await User.findByIdAndUpdate(
      req.params.id,
      { isActive: req.body.isActive },
      { new: true, runValidators: true }
    ).select('name email role isActive');
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });
    res.json({ success: true, user });
  } catch (e) {
    next(e);
  }
};
exports.companies = async (req, res, next) => {
  try {
    res.json({
      success: true,
      companies: await Company.find().populate('recruiter', 'name email').sort({ createdAt: -1 })
    });
  } catch (e) {
    next(e);
  }
};
exports.jobs = async (req, res, next) => {
  try {
    res.json({
      success: true,
      jobs: await Job.find()
        .populate('company', 'name')
        .populate('recruiter', 'name email')
        .sort({ createdAt: -1 })
        .limit(200)
    });
  } catch (e) {
    next(e);
  }
};
exports.activity = async (req, res, next) => {
  try {
    res.json({
      success: true,
      logs: await ActivityLog.find()
        .populate('user', 'name email role')
        .sort({ createdAt: -1 })
        .limit(200)
    });
  } catch (e) {
    next(e);
  }
};
