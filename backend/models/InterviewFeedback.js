const mongoose = require('mongoose');
const feedbackSchema = new mongoose.Schema(
  {
    interview: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Interview',
      required: true,
      unique: true
    },
    interviewer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    technicalKnowledge: { type: Number, min: 0, max: 30, required: true },
    problemSolving: { type: Number, min: 0, max: 25, required: true },
    communication: { type: Number, min: 0, max: 20, required: true },
    practicalSkills: { type: Number, min: 0, max: 15, required: true },
    confidence: { type: Number, min: 0, max: 10, required: true },
    comments: String,
    totalScore: Number
  },
  { timestamps: true }
);
feedbackSchema.pre('save', function () {
  this.totalScore =
    this.technicalKnowledge +
    this.problemSolving +
    this.communication +
    this.practicalSkills +
    this.confidence;
});
module.exports = mongoose.model('InterviewFeedback', feedbackSchema);
