const express = require("express");
const {
  upload,
  uploadResume,
  getResumes,
  getResumeById,
  analyzeResume,
  improveResume,
  tailorResume,
  deleteResume,
} = require("../controllers/resumeController");
const { protect } = require("../middleware/authMiddleware");

const router = express.Router();

router.use(protect);

router.post("/upload", upload.single("resume"), uploadResume);
router.get("/", getResumes);
router.get("/:id", getResumeById);
router.post("/:id/analyze", analyzeResume);
router.post("/:id/improve", improveResume);
router.post("/:id/tailor", tailorResume);
router.delete("/:id", deleteResume);

module.exports = router;
