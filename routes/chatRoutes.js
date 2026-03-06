const express = require("express");
const { sendMessage, getSessions, getSessionById, acceptChange } = require("../controllers/chatController");
const { protect } = require("../middleware/authMiddleware");

const router = express.Router();

router.use(protect);

router.post("/message", sendMessage);
router.get("/sessions", getSessions);
router.get("/sessions/:sessionId", getSessionById);
router.patch("/sessions/:sessionId/accept", acceptChange);

module.exports = router;
