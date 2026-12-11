const express = require("express");
const router = express.Router();

const adminAuth = require("../middleware/adminAuth");

const {
    getRounds,
    createRound,
    updateRound,
    deleteRound
} = require("../controllers/roundController");

// GET all rounds for a competition
router.get("/", adminAuth, getRounds);

// CREATE a new round
router.post("/", adminAuth, createRound);

// UPDATE round status
router.put("/:id", adminAuth, updateRound);

// DELETE a round
router.delete("/:id", adminAuth, deleteRound);

module.exports = router;