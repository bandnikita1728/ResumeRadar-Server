const ChatHistory = require("../models/ChatHistory");
const Resume = require("../models/Resume");
const JobDescription = require("../models/JobDescription");
const { chatWithCopilot } = require("../services/aiService");

const sendMessage = async (req, res, next) => {
  try {
    const { message, sessionId, resumeId, jobDescriptionId } = req.body;

    if (!message || !resumeId) {
      return res.status(400).json({ error: "Message and resumeId are required." });
    }

    const resume = await Resume.findOne({ _id: resumeId, user: req.user._id });
    if (!resume) {
      return res.status(404).json({ error: "Resume not found." });
    }

    let jobDescText = null;
    if (jobDescriptionId) {
      const jd = await JobDescription.findOne({ _id: jobDescriptionId, user: req.user._id });
      if (jd) jobDescText = jd.rawText;
    }

    let session;
    if (sessionId) {
      session = await ChatHistory.findOne({ _id: sessionId, user: req.user._id });
    }

    if (!session) {
      session = await ChatHistory.create({
        user: req.user._id,
        resume: resumeId,
        jobDescription: jobDescriptionId || null,
        messages: [],
        sessionTitle: `Copilot - ${resume.fileName}`,
      });
    }

    session.messages.push({ role: "user", content: message });

    const { reply, updatedResume } = await chatWithCopilot(
      session.messages,
      resume.rawText,
      jobDescText
    );

    const assistantMessage = {
      role: "assistant",
      content: reply,
      ...(updatedResume && {
        resumeChanges: {
          original: resume.rawText,
          updated: updatedResume,
        },
      }),
    };
    session.messages.push(assistantMessage);
    await session.save();

    if (updatedResume) {
      await Resume.findByIdAndUpdate(resumeId, { improvedText: updatedResume });
    }

    res.json({
      success: true,
      sessionId: session._id,
      reply,
      updatedResume,
    });
  } catch (error) {
    next(error);
  }
};

const getSessions = async (req, res, next) => {
  try {
    const sessions = await ChatHistory.find({ user: req.user._id })
      .sort({ updatedAt: -1 })
      .select("-messages")
      .populate("resume", "fileName");

    res.json({ success: true, sessions });
  } catch (error) {
    next(error);
  }
};

const getSessionById = async (req, res, next) => {
  try {
    const session = await ChatHistory.findOne({
      _id: req.params.sessionId,
      user: req.user._id,
    }).populate("resume", "fileName parsedData");

    if (!session) {
      return res.status(404).json({ error: "Session not found." });
    }

    res.json({ success: true, session });
  } catch (error) {
    next(error);
  }
};

const acceptChange = async (req, res, next) => {
  try {
    const { messageIndex } = req.body;
    const session = await ChatHistory.findOne({
      _id: req.params.sessionId,
      user: req.user._id,
    });

    if (!session) return res.status(404).json({ error: "Session not found." });

    const msg = session.messages[messageIndex];
    if (!msg?.resumeChanges?.updated) {
      return res.status(400).json({ error: "No resume change found at this message index." });
    }

    session.messages[messageIndex].resumeChanges.accepted = true;
    session.markModified("messages");
    await session.save();

    await Resume.findByIdAndUpdate(session.resume, {
      rawText: msg.resumeChanges.updated,
      improvedText: null,
    });

    res.json({ success: true, message: "Resume change accepted." });
  } catch (error) {
    next(error);
  }
};

module.exports = { sendMessage, getSessions, getSessionById, acceptChange };
