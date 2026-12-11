const express = require("express");
const router = express.Router();

const adminAuth = require("../middleware/adminAuth");

const {
    getCompetitionResults,
    getRoundResults,
    addManualScore,
    removeManualScore,
    getManualLeaderboard
} = require("../controllers/resultsController");

// ==========================================
// PUBLIC PROJECTOR LEADERBOARD
// ==========================================

router.get("/manual/leaderboard", getManualLeaderboard);

// ==========================================
// ADMIN MANUAL SCORE MANAGEMENT
// ==========================================

// Add 5 points
router.post("/manual", adminAuth, addManualScore);

// Remove 5 points (correction)
router.post("/manual/remove", adminAuth, removeManualScore);

// ==========================================
// EXISTING ADMIN RESULTS
// ==========================================

router.get("/", adminAuth, getCompetitionResults);

router.get("/rounds", adminAuth, getRoundResults);

module.exports = router;