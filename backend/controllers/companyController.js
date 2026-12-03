const Company = require('../models/Company');
const ActivityLog = require('../models/ActivityLog');
const Notification = require('../models/Notification');
const { uploadFile, removeFile, getPublicFilePath } = require('../utils/fileStorage');

exports.createCompany = async (req, res, next) => {
  let uploadedLogo;
  try {
    const existing = await Company.findOne({ recruiter: req.user._id });
    if (existing)
      return res
        .status(409)
        .json({ success: false, message: 'Your account already has a company profile' });
    if (req.file) uploadedLogo = await uploadFile('company-logos', req.file);
    let company;
    try {
      company = await Company.create({
        name: req.body.name,
        description: req.body.description,
        website: req.body.website,
        industry: req.body.industry,
        location: req.body.location,
        recruiter: req.user._id,
        verificationStatus: 'pending',
        logo: uploadedLogo?.publicUrl
      });
    } catch (error) {
      if (uploadedLogo?.path)
        await removeFile('company-logos', uploadedLogo.path).catch((cleanupError) =>
          console.error('Could not clean up the new company logo:', cleanupError.message)
        );
      throw error;
    }
    await ActivityLog.create({
      user: req.user._id,
      action: 'Registered company',
      entityType: 'Company',
      entityId: company._id
    });
    res.status(201).json({ success: true, company });
  } catch (error) {
    next(error);
  }
};
exports.myCompany = async (req, res, next) => {
  try {
    res.json({ success: true, company: await Company.findOne({ recruiter: req.user._id }) });
  } catch (e) {
    next(e);
  }
};
exports.listCompanies = async (req, res, next) => {
  try {
    res.json({
      success: true,
      companies: await Company.find({ verificationStatus: 'approved' }).sort({ name: 1 })
    });
  } catch (e) {
    next(e);
  }
};
exports.updateCompany = async (req, res, next) => {
  let uploadedLogo;
  try {
    const company = await Company.findOne({ recruiter: req.user._id });
    if (!company)
      return res.status(404).json({ success: false, message: 'Create your company profile first' });
    if (req.file) uploadedLogo = await uploadFile('company-logos', req.file);
    const previousLogo = company.logo;
    try {
      for (const field of ['name', 'description', 'website', 'industry', 'location']) {
        if (req.body[field] !== undefined) company[field] = req.body[field];
      }
      if (uploadedLogo) company.logo = uploadedLogo.publicUrl;
      company.verificationStatus = 'pending';
      await company.save();
    } catch (error) {
      if (uploadedLogo?.path)
        await removeFile('company-logos', uploadedLogo.path).catch((cleanupError) =>
          console.error('Could not clean up the new company logo:', cleanupError.message)
        );
      throw error;
    }

    const previousPath = getPublicFilePath('company-logos', previousLogo);
    if (uploadedLogo && previousPath)
      await removeFile('company-logos', previousPath).catch((error) =>
        console.error('Could not remove the previous company logo:', error.message)
      );
    res.json({ success: true, company });
  } catch (e) {
    next(e);
  }
};
exports.reviewCompany = async (req, res, next) => {
  try {
    if (!['approved', 'rejected'].includes(req.body.status))
      return res.status(400).json({ success: false, message: 'Choose approved or rejected' });
    const company = await Company.findByIdAndUpdate(
      req.params.id,
      { verificationStatus: req.body.status },
      { new: true, runValidators: true }
    );
    if (!company) return res.status(404).json({ success: false, message: 'Company not found' });
    await Notification.create({
      user: company.recruiter,
      type: 'company',
      message: `Company verification ${company.verificationStatus}`
    });
    res.json({ success: true, company });
  } catch (e) {
    next(e);
  }
};
