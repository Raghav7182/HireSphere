const mongoose = require('mongoose');
module.exports = mongoose.model(
  'CandidateProfile',
  new mongoose.Schema(
    {
      user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
      phone: String,
      location: String,
      headline: String,
      summary: String,
      education: [
        { school: String, degree: String, field: String, startYear: Number, endYear: Number }
      ],
      skills: [String],
      experience: [
        { title: String, company: String, description: String, startDate: Date, endDate: Date }
      ],
      certifications: [{ name: String, issuer: String, year: Number }],
      projects: [{ name: String, description: String, link: String }],
      achievements: [String],
      linkedin: String,
      github: String,
      resume: String
    },
    { timestamps: true }
  )
);
