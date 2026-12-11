const express = require("express");
const router = express.Router();

const adminAuth = require("../middleware/adminAuth");

const {
    getQuestions,
    createQuestion,
    updateQuestion,
    deleteQuestion
} = require("../controllers/questionController");

// Get all questions for a round
router.get("/", adminAuth, getQuestions);

// Add a question
router.post("/", adminAuth, createQuestion);

// Update a question
router.put("/:id", adminAuth, updateQuestion);

// Delete a question
router.delete("/:id", adminAuth, deleteQuestion);

module.exports = router;