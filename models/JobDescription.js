const mongoose = require("mongoose");

const jobDescriptionSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    title: { type: String, default: "Position" },
    company: { type: String, default: "Company" },
    rawText: { type: String, required: true },
    extractedData: { type: mongoose.Schema.Types.Mixed, default: {} },
    atsAnalysis: { type: mongoose.Schema.Types.Mixed, default: {} },
  },
  { timestamps: true }
);

module.exports = mongoose.model("JobDescription", jobDescriptionSchema);
