const mongoose = require("mongoose");

const messageSchema = new mongoose.Schema({
  role: { type: String, enum: ["user", "assistant"], required: true },
  content: { type: String, required: true },
  resumeChanges: {
    original: String,
    updated: String,
    accepted: { type: Boolean, default: false },
  },
});

const chatHistorySchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    resume: { type: mongoose.Schema.Types.ObjectId, ref: "Resume", required: true },
    jobDescription: { type: mongoose.Schema.Types.ObjectId, ref: "JobDescription", default: null },
    sessionTitle: { type: String, default: "Resume Copilot Session" },
    messages: [messageSchema],
  },
  { timestamps: true }
);

module.exports = mongoose.model("ChatHistory", chatHistorySchema);
