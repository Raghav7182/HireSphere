const jwt = require('jsonwebtoken');
const User = require('../models/User');

async function protect(req, res, next) {
  try {
    const token = req.headers.authorization?.startsWith('Bearer ')
      ? req.headers.authorization.split(' ')[1]
      : null;
    if (!token)
      return res.status(401).json({ success: false, message: 'Please log in to continue' });
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id).select(
      '-password -resetPasswordToken -resetPasswordExpires'
    );
    if (!user || !user.isActive)
      return res.status(401).json({ success: false, message: 'This account is unavailable' });
    req.user = user;
    next();
  } catch (error) {
    return res
      .status(401)
      .json({ success: false, message: 'Your login session is invalid or expired' });
  }
}

function allowRoles(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role))
      return res
        .status(403)
        .json({ success: false, message: 'You do not have permission to perform this action' });
    next();
  };
}

module.exports = { protect, allowRoles };
