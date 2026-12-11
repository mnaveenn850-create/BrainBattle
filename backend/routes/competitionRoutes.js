const express = require("express");
const router = express.Router();

const adminAuth = require("../middleware/adminAuth");

const {
    getCompetitions,
    getPublicCompetitions,
    createCompetition,
    updateCompetition,
    deleteCompetition
} = require("../controllers/competitionController");

// =====================================
// PUBLIC ROUTE
// =====================================

// Get upcoming and active competitions
// No admin login required
router.get("/public", getPublicCompetitions);


// =====================================
// ADMIN-ONLY ROUTES
// =====================================

// Get all competitions
router.get("/", adminAuth, getCompetitions);

// Create competition
router.post("/", adminAuth, createCompetition);

// Update competition
router.put("/:id", adminAuth, updateCompetition);

// Delete competition
router.delete("/:id", adminAuth, deleteCompetition);


module.exports = router;
