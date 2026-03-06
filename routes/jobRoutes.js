const express = require("express");
const { getRecommendations } = require("../controllers/jobController");
const { protect } = require("../middleware/authMiddleware");

const router = express.Router();

router.use(protect);

router.get("/recommendations", getRecommendations);

module.exports = router;
