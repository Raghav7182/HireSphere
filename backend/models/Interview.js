const mongoose = require('mongoose');
module.exports = mongoose.model(
  'Interview',
  new mongoose.Schema(
    {
      application: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Application',
        required: true,
        index: true
      },
      interviewer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
      date: { type: Date, required: true },
      time: { type: String, required: true },
      type: { type: String, enum: ['Video', 'Phone', 'In-person'], required: true },
      meetingLink: String,
      location: String,
      round: { type: Number, default: 1, min: 1 },
      status: { type: String, enum: ['scheduled', 'completed', 'cancelled'], default: 'scheduled' }
    },
    { timestamps: true }
  )
);
