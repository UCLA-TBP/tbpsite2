const mongoose = require('mongoose');

// A downloadable/viewable material for a review session. Either uploaded to
// Cloudinary (public_id + resourceType set) or an external link (url only).
const MaterialSchema = new mongoose.Schema(
  {
    url: { type: String, trim: true, required: true },
    public_id: { type: String },
    resourceType: { type: String },
    filename: { type: String, trim: true },
  },
  { _id: false }
);

const ReviewSessionSchema = new mongoose.Schema(
  {
    course: { type: String, trim: true, required: true }, // e.g. "Math 32A"
    title: { type: String, trim: true, required: true }, // e.g. "Midterm 1 Review"
    startTime: { type: Date, required: true },
    endTime: { type: Date, required: true },
    status: {
      type: String,
      enum: ['upcoming', 'live', 'past'],
      default: 'upcoming',
      required: true,
    },
    host: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    attendanceFormUrl: { type: String, trim: true },
    feedbackFormUrl: { type: String, trim: true },
    zoomUrl: { type: String, trim: true }, // optional; only shown before/during the session
    materials: {
      slides: { type: MaterialSchema },
      solutions: { type: MaterialSchema },
      recording: { type: MaterialSchema },
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('ReviewSession', ReviewSessionSchema);
