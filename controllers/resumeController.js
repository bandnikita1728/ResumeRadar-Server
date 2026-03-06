const multer = require("multer");
const Resume = require("../models/Resume");
const JobDescription = require("../models/JobDescription");
const { parseResume, getFileType } = require("../utils/resumeParser");
const { calculateATSScore } = require("../services/atsService");
const {
  parseResumeWithAI,
  parseJobDescriptionWithAI,
  improveResumeWithAI,
  tailorResumeForJob,
} = require("../services/aiService");

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowed = [
      "application/pdf",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      "application/msword",
    ];
    allowed.includes(file.mimetype)
      ? cb(null, true)
      : cb(new Error("Only PDF and DOCX files are supported"), false);
  },
});

const uploadResume = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: "No file uploaded." });
    }

    const { buffer, mimetype, originalname } = req.file;

    const rawText = await parseResume(buffer, mimetype);
    if (!rawText || rawText.trim().length < 50) {
      return res.status(422).json({ error: "Could not extract text from the uploaded file." });
    }

    let parsedData = {};
    try {
      parsedData = await parseResumeWithAI(rawText);
    } catch (aiErr) {
      console.warn("AI parsing failed, storing raw text only:", aiErr.message);
    }

    const resume = await Resume.create({
      user: req.user._id,
      fileName: originalname,
      fileType: getFileType(mimetype),
      rawText,
      parsedData,
    });

    res.status(201).json({
      success: true,
      resume: {
        _id: resume._id,
        fileName: resume.fileName,
        fileType: resume.fileType,
        parsedData: resume.parsedData,
        createdAt: resume.createdAt,
      },
    });
  } catch (error) {
    next(error);
  }
};

const getResumes = async (req, res, next) => {
  try {
    const resumes = await Resume.find({ user: req.user._id })
      .sort({ createdAt: -1 })
      .select("-rawText -improvedText");

    res.json({ success: true, resumes });
  } catch (error) {
    next(error);
  }
};

const getResumeById = async (req, res, next) => {
  try {
    const resume = await Resume.findOne({ _id: req.params.id, user: req.user._id });
    if (!resume) {
      return res.status(404).json({ error: "Resume not found." });
    }
    res.json({ success: true, resume });
  } catch (error) {
    next(error);
  }
};

const analyzeResume = async (req, res, next) => {
  try {
    const { jobDescriptionText, jobTitle = "Position", company = "Company" } = req.body;

    if (!jobDescriptionText) {
      return res.status(400).json({ error: "Job description text is required." });
    }

    const resume = await Resume.findOne({ _id: req.params.id, user: req.user._id });
    if (!resume) {
      return res.status(404).json({ error: "Resume not found." });
    }

    let jobExtractedData = {};
    try {
      jobExtractedData = await parseJobDescriptionWithAI(jobDescriptionText);
    } catch (aiErr) {
      console.warn("JD AI parsing failed:", aiErr.message);
    }

    const atsAnalysis = await calculateATSScore(
      resume.rawText,
      jobDescriptionText,
      resume.parsedData,
      jobExtractedData
    );

    const jobDesc = await JobDescription.create({
      user: req.user._id,
      title: jobTitle,
      company,
      rawText: jobDescriptionText,
      extractedData: jobExtractedData,
      atsAnalysis: {
        resume: resume._id,
        ...atsAnalysis,
      },
    });

    await Resume.findByIdAndUpdate(resume._id, { lastAtsScore: atsAnalysis.overallScore });

    res.json({
      success: true,
      jobDescriptionId: jobDesc._id,
      atsAnalysis,
    });
  } catch (error) {
    next(error);
  }
};

const improveResume = async (req, res, next) => {
  try {
    const { missingKeywords = [], jobTitle = "" } = req.body;

    const resume = await Resume.findOne({ _id: req.params.id, user: req.user._id });
    if (!resume) {
      return res.status(404).json({ error: "Resume not found." });
    }

    const improvedText = await improveResumeWithAI(resume.rawText, missingKeywords, jobTitle);

    await Resume.findByIdAndUpdate(resume._id, { improvedText });

    res.json({ success: true, improvedText });
  } catch (error) {
    next(error);
  }
};

const tailorResume = async (req, res, next) => {
  try {
    const { jobDescriptionText } = req.body;

    if (!jobDescriptionText) {
      return res.status(400).json({ error: "Job description text is required." });
    }

    const resume = await Resume.findOne({ _id: req.params.id, user: req.user._id });
    if (!resume) {
      return res.status(404).json({ error: "Resume not found." });
    }

    const tailoredText = await tailorResumeForJob(resume.rawText, jobDescriptionText);

    await Resume.findByIdAndUpdate(resume._id, { improvedText: tailoredText });

    res.json({ success: true, tailoredText });
  } catch (error) {
    next(error);
  }
};

const deleteResume = async (req, res, next) => {
  try {
    const resume = await Resume.findOneAndDelete({ _id: req.params.id, user: req.user._id });
    if (!resume) {
      return res.status(404).json({ error: "Resume not found." });
    }
    res.json({ success: true, message: "Resume deleted successfully." });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  upload,
  uploadResume,
  getResumes,
  getResumeById,
  analyzeResume,
  improveResume,
  tailorResume,
  deleteResume,
};
