const mongoose = require('mongoose');
module.exports = mongoose.model(
  'ActivityLog',
  new mongoose.Schema(
    {
      user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
      action: { type: String, required: true },
      entityType: String,
      entityId: mongoose.Schema.Types.ObjectId
    },
    { timestamps: true }
  )
);
