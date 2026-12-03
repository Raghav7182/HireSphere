const Job = require('../models/Job');
const Company = require('../models/Company');
const Application = require('../models/Application');
const ActivityLog = require('../models/ActivityLog');
const mongoose = require('mongoose');

exports.listJobs = async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 10));
    const query = { status: 'active' };
    const approvedCompanyIds = await Company.find({ verificationStatus: 'approved' }).distinct(
      '_id'
    );
    query.company = { $in: approvedCompanyIds };
    if (req.query.company) {
      if (!mongoose.Types.ObjectId.isValid(req.query.company))
        return res.status(400).json({ success: false, message: 'Choose a valid company' });
      const companyId = new mongoose.Types.ObjectId(req.query.company);
      query.company = approvedCompanyIds.some((id) => String(id) === String(companyId))
        ? companyId
        : { $in: [] };
    }
    if (req.query.location) {
      const location = String(req.query.location).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      query.location = { $regex: location, $options: 'i' };
    }
    if (req.query.type) query.jobType = req.query.type;
    if (req.query.experience) query.experienceLevel = req.query.experience;
    if (req.query.salaryMin || req.query.salaryMax) {
      const minimum = req.query.salaryMin === undefined ? undefined : Number(req.query.salaryMin);
      const maximum = req.query.salaryMax === undefined ? undefined : Number(req.query.salaryMax);
      if (
        (minimum !== undefined && (!Number.isFinite(minimum) || minimum < 0)) ||
        (maximum !== undefined && (!Number.isFinite(maximum) || maximum < 0)) ||
        (minimum !== undefined && maximum !== undefined && minimum > maximum)
      )
        return res.status(400).json({ success: false, message: 'Enter a valid salary range' });
      if (maximum !== undefined) query.salaryMin = { $lte: maximum };
      if (minimum !== undefined) query.salaryMax = { $gte: minimum };
    }
    if (req.query.search) {
      const searchText = String(req.query.search).trim();
      const safeText = searchText.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const matchingCompanies = await Company.find({
        name: { $regex: safeText, $options: 'i' }
      }).distinct('_id');
      const terms = safeText
        .split(/\s+/)
        .filter(Boolean)
        .map((term) => new RegExp(term, 'i'));
      query.$and = terms.map((term) => ({
        $or: [
          { title: term },
          { description: term },
          { skills: term },
          ...(matchingCompanies.length ? [{ company: { $in: matchingCompanies } }] : [])
        ]
      }));
    }
    const [jobs, total] = await Promise.all([
      Job.find(query)
        .populate('company', 'name logo location industry')
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit),
      Job.countDocuments(query)
    ]);
    res.json({
      success: true,
      jobs,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) }
    });
  } catch (error) {
    next(error);
  }
};

exports.getJob = async (req, res, next) => {
  try {
    const job = await Job.findById(req.params.id).populate(
      'company',
      'name logo description website industry location'
    );
    if (!job || (job.status !== 'active' && req.user?.role !== 'admin'))
      return res.status(404).json({ success: false, message: 'Job not found' });
    res.json({ success: true, job });
  } catch (error) {
    next(error);
  }
};

exports.createJob = async (req, res, next) => {
  try {
    const company = await Company.findOne({ recruiter: req.user._id });
    if (!company)
      return res
        .status(400)
        .json({ success: false, message: 'Create a company profile before posting a job' });
    if (company.verificationStatus !== 'approved')
      return res
        .status(403)
        .json({ success: false, message: 'Your company must be approved before posting jobs' });
    const jobFields = [
      'title',
      'description',
      'skills',
      'qualifications',
      'salaryMin',
      'salaryMax',
      'location',
      'jobType',
      'experienceLevel',
      'deadline',
      'vacancies'
    ];
    const jobData = Object.fromEntries(
      jobFields
        .filter((field) => req.body[field] !== undefined)
        .map((field) => [field, req.body[field]])
    );
    const job = await Job.create({
      ...jobData,
      recruiter: req.user._id,
      company: company._id,
      status: 'pending'
    });
    await ActivityLog.create({
      user: req.user._id,
      action: 'Created job posting',
      entityType: 'Job',
      entityId: job._id
    });
    res.status(201).json({ success: true, job, message: 'Job submitted for admin review' });
  } catch (error) {
    next(error);
  }
};

exports.updateJob = async (req, res, next) => {
  try {
    const job = await Job.findOne({ _id: req.params.id, recruiter: req.user._id });
    if (!job) return res.status(404).json({ success: false, message: 'Job not found' });
    for (const field of [
      'title',
      'description',
      'skills',
      'qualifications',
      'salaryMin',
      'salaryMax',
      'location',
      'jobType',
      'experienceLevel',
      'deadline',
      'vacancies'
    ]) {
      if (req.body[field] !== undefined) job[field] = req.body[field];
    }
    if (job.status === 'active') job.status = 'pending';
    await job.save();
    res.json({ success: true, job });
  } catch (error) {
    next(error);
  }
};
exports.deleteJob = async (req, res, next) => {
  try {
    const job = await Job.findOneAndUpdate(
      { _id: req.params.id, recruiter: req.user._id },
      { status: 'closed' },
      { new: true }
    );
    if (!job) return res.status(404).json({ success: false, message: 'Job not found' });
    res.json({ success: true, message: 'Job closed', job });
  } catch (error) {
    next(error);
  }
};

exports.myJobs = async (req, res, next) => {
  try {
    const jobs = await Job.find({ recruiter: req.user._id })
      .populate('company', 'name logo')
      .sort({ createdAt: -1 });
    const applicationCounts = await Application.aggregate([
      { $match: { job: { $in: jobs.map((job) => job._id) } } },
      { $group: { _id: '$job', count: { $sum: 1 } } }
    ]);
    const countsByJob = new Map(applicationCounts.map((entry) => [String(entry._id), entry.count]));

    res.json({
      success: true,
      jobs: jobs.map((job) => ({
        ...job.toObject(),
        applicantCount: countsByJob.get(String(job._id)) || 0
      }))
    });
  } catch (e) {
    next(e);
  }
};
exports.reviewJob = async (req, res, next) => {
  try {
    const status = req.body.status;
    if (!['active', 'rejected', 'closed'].includes(status))
      return res.status(400).json({ success: false, message: 'Invalid job moderation status' });
    const job = await Job.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true, runValidators: true }
    );
    if (!job) return res.status(404).json({ success: false, message: 'Job not found' });
    res.json({ success: true, job });
  } catch (e) {
    next(e);
  }
};
exports.jobStats = async (req, res, next) => {
  try {
    const jobs = await Job.find({ recruiter: req.user._id }).select('_id title status');
    const ids = jobs.map((j) => j._id);
    const [applications, byStatus] = await Promise.all([
      Application.countDocuments({ job: { $in: ids } }),
      Application.aggregate([
        { $match: { job: { $in: ids } } },
        { $group: { _id: '$status', count: { $sum: 1 } } }
      ])
    ]);
    res.json({
      success: true,
      stats: {
        activeJobs: jobs.filter((j) => j.status === 'active').length,
        totalJobs: jobs.length,
        applications,
        byStatus
      }
    });
  } catch (e) {
    next(e);
  }
};
