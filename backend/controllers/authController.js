const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const CandidateProfile = require('../models/CandidateProfile');
const ActivityLog = require('../models/ActivityLog');
const config = require('../config');

function publicUser(user) {
  return {
    id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    avatar: user.avatar,
    isActive: user.isActive
  };
}
function issueToken(user) {
  return jwt.sign({ id: user._id, role: user.role }, config.jwtSecret, {
    expiresIn: config.jwtExpiresIn
  });
}

exports.register = async (req, res, next) => {
  try {
    const { name, email, password, role } = req.body;
    if (!name || !email || !password)
      return res
        .status(400)
        .json({ success: false, message: 'Name, email and password are required' });
    if (password.length < 8)
      return res
        .status(400)
        .json({ success: false, message: 'Password must have at least 8 characters' });
    if (role && !['candidate', 'recruiter'].includes(role))
      return res
        .status(400)
        .json({ success: false, message: 'Choose Candidate or Recruiter as your account type' });
    if (await User.exists({ email: email.toLowerCase().trim() }))
      return res
        .status(409)
        .json({ success: false, message: 'An account with this email already exists' });
    const user = await User.create({
      name: name.trim(),
      email: email.toLowerCase().trim(),
      password: await bcrypt.hash(password, 10),
      role: role || 'candidate'
    });
    if (user.role === 'candidate') await CandidateProfile.create({ user: user._id });
    res.status(201).json({ success: true, token: issueToken(user), user: publicUser(user) });
  } catch (error) {
    next(error);
  }
};

exports.login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({
      email: String(email || '')
        .toLowerCase()
        .trim()
    }).select('+password');
    if (!user || !(await bcrypt.compare(password || '', user.password)))
      return res.status(401).json({ success: false, message: 'Email or password is incorrect' });
    if (!user.isActive)
      return res.status(403).json({ success: false, message: 'This account has been deactivated' });
    await ActivityLog.create({
      user: user._id,
      action: 'Logged in',
      entityType: 'User',
      entityId: user._id
    });
    res.json({ success: true, token: issueToken(user), user: publicUser(user) });
  } catch (error) {
    next(error);
  }
};

exports.me = (req, res) => res.json({ success: true, user: publicUser(req.user) });

exports.forgotPassword = async (req, res, next) => {
  try {
    const user = await User.findOne({
      email: String(req.body.email || '')
        .toLowerCase()
        .trim()
    });
    const response = {
      success: true,
      message: 'If that email belongs to an account, reset instructions have been prepared.'
    };
    if (!user) return res.json(response);
    const token = crypto.randomBytes(32).toString('hex');
    user.resetPasswordToken = crypto.createHash('sha256').update(token).digest('hex');
    user.resetPasswordExpires = Date.now() + config.passwordResetMinutes * 60 * 1000;
    await user.save();
    if (config.nodeEnv !== 'production') response.resetToken = token;
    res.json(response);
  } catch (error) {
    next(error);
  }
};

exports.resetPassword = async (req, res, next) => {
  try {
    const hashed = crypto.createHash('sha256').update(req.params.token).digest('hex');
    const user = await User.findOne({
      resetPasswordToken: hashed,
      resetPasswordExpires: { $gt: Date.now() }
    }).select('+password');
    if (!user)
      return res.status(400).json({ success: false, message: 'Reset link is invalid or expired' });
    if (!req.body.password || req.body.password.length < 8)
      return res
        .status(400)
        .json({ success: false, message: 'Password must have at least 8 characters' });
    user.password = await bcrypt.hash(req.body.password, 10);
    user.resetPasswordToken = undefined;
    user.resetPasswordExpires = undefined;
    await user.save();
    res.json({ success: true, message: 'Password updated. You can now log in.' });
  } catch (error) {
    next(error);
  }
};
