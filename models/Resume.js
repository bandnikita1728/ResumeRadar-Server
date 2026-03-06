const mongoose = require("mongoose");

const resumeSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    fileName: { type: String, required: true },
    fileType: { type: String, enum: ["pdf", "docx", "doc", "unknown"], default: "unknown" },
    rawText: { type: String, required: true },
    improvedText: { type: String, default: null },
    parsedData: {
      name: String,
      email: String,
      phone: String,
      summary: String,
      skills: [String],
      experience: [mongoose.Schema.Types.Mixed],
      education: [mongoose.Schema.Types.Mixed],
      projects: [mongoose.Schema.Types.Mixed],
    },
    lastAtsScore: { type: Number, default: null },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Resume", resumeSchema);
