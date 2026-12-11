const express = require("express");
const router = express.Router();

const adminAuth = require("../middleware/adminAuth");

const {
    getTeams,
    createTeam,
    updateTeam,
    updateTeamStatus,
    deleteTeam
} = require("../controllers/teamController");

// Get all teams - Admin only
router.get("/", adminAuth, getTeams);

// Register a new team - Public (No login required)
router.post("/", createTeam);

// Update team details and members - Admin only
router.put("/:id", adminAuth, updateTeam);

// Update team qualification status - Admin only
router.patch("/:id/status", adminAuth, updateTeamStatus);

// Delete a team - Admin only
router.delete("/:id", adminAuth, deleteTeam);

module.exports = router;