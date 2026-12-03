const mongoose = require('mongoose');
const jobSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, index: true },
    description: { type: String, required: true },
    skills: [String],
    qualifications: String,
    salaryMin: Number,
    salaryMax: Number,
    location: { type: String, index: true },
    company: { type: mongoose.Schema.Types.ObjectId, ref: 'Company', required: true, index: true },
    recruiter: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    jobType: {
      type: String,
      enum: ['Full-time', 'Part-time', 'Contract', 'Internship', 'Remote'],
      default: 'Full-time'
    },
    experienceLevel: { type: String, enum: ['Entry', 'Mid', 'Senior', 'Any'], default: 'Any' },
    deadline: Date,
    vacancies: { type: Number, default: 1, min: 1 },
    status: {
      type: String,
      enum: ['pending', 'active', 'closed', 'rejected'],
      default: 'pending',
      index: true
    },
    views: { type: Number, default: 0 }
  },
  { timestamps: true }
);
jobSchema.index({ skills: 1 });
module.exports = mongoose.model('Job', jobSchema);
