const mongoose = require('mongoose');
module.exports = mongoose.model(
  'Company',
  new mongoose.Schema(
    {
      name: { type: String, required: true, trim: true, index: true },
      description: { type: String, required: true },
      logo: String,
      website: String,
      industry: String,
      location: String,
      recruiter: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
      verificationStatus: {
        type: String,
        enum: ['pending', 'approved', 'rejected'],
        default: 'pending'
      }
    },
    { timestamps: true }
  )
);
