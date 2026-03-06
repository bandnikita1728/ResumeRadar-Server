const Resume = require("../models/Resume");
const { getJobRecommendations } = require("../services/jobService");

const getRecommendations = async (req, res, next) => {
  try {
    const { type = "all", resumeId, location } = req.query;

    let skills = [];

    if (resumeId) {
      const resume = await Resume.findOne({ _id: resumeId, user: req.user._id });
      if (resume?.parsedData?.skills) {
        skills = resume.parsedData.skills;
      }
    } else {
      const latestResume = await Resume.findOne({ user: req.user._id }).sort({ createdAt: -1 });
      if (latestResume?.parsedData?.skills) {
        skills = latestResume.parsedData.skills;
      }
    }

    const jobs = await getJobRecommendations(skills, { type, location });

    res.json({ success: true, count: jobs.length, jobs });
  } catch (error) {
    next(error);
  }
};

module.exports = { getRecommendations };
