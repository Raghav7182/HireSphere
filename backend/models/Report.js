const mongoose = require('mongoose');
module.exports = mongoose.model(
  'Report',
  new mongoose.Schema(
    {
      reporter: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
      targetType: { type: String, enum: ['job', 'user'], required: true },
      target: { type: mongoose.Schema.Types.ObjectId, required: true },
      reason: { type: String, required: true, trim: true },
      details: { type: String, maxlength: 2000 },
      status: {
        type: String,
        enum: ['open', 'reviewed', 'dismissed'],
        default: 'open',
        index: true
      }
    },
    { timestamps: true }
  )
);
