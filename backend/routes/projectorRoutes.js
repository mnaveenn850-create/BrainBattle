const express = require("express");
const router = express.Router();

const {
    getProjectorRounds,
    getProjectorQuestions
} = require("../controllers/projectorController");

// Public read-only projector endpoints
router.get("/rounds", getProjectorRounds);
router.get("/questions", getProjectorQuestions);

module.exports = router;