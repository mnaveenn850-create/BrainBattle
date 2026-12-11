
const db = require("../config/db");

// ==========================================
// GET QUESTIONS
// ==========================================

const getQuestions = async (req, res) => {
    try {
        const { round_id } = req.query;

        if (!round_id) {
            return res.status(400).json({
                success: false,
                message: "Round ID is required"
            });
        }

        const [questions] = await db.query(
            `SELECT
                question_id,
                round_id,
                question_number,
                question_text,
                option_a,
                option_b,
                option_c,
                option_d,
                correct_answer,
                marks
             FROM questions
             WHERE round_id = ?
             ORDER BY question_number ASC`,
            [round_id]
        );

        res.json({
            success: true,
            questions
        });

    } catch (error) {
        console.error("Get Questions Error:", error);

        res.status(500).json({
            success: false,
            message: "Failed to retrieve questions"
        });
    }
};


// ==========================================
// CREATE QUESTION
// ==========================================

const createQuestion = async (req, res) => {
    try {
        const {
            round_id,
            question_text,
            option_a,
            option_b,
            option_c,
            option_d,
            correct_answer
        } = req.body;

        if (
            !round_id ||
            !question_text ||
            !option_a ||
            !option_b ||
            !option_c ||
            !option_d ||
            !correct_answer
        ) {
            return res.status(400).json({
                success: false,
                message: "Please fill in all question fields"
            });
        }

        const answer = String(correct_answer).toUpperCase();

        if (!["A", "B", "C", "D"].includes(answer)) {
            return res.status(400).json({
                success: false,
                message: "Correct answer must be A, B, C or D"
            });
        }

        const [rounds] = await db.query(
            "SELECT * FROM rounds WHERE round_id = ?",
            [round_id]
        );

        if (rounds.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Round not found"
            });
        }

        const [countResult] = await db.query(
            "SELECT COUNT(*) AS total FROM questions WHERE round_id = ?",
            [round_id]
        );

        const totalQuestions = Number(countResult[0].total);
        const questionLimit = Number(rounds[0].total_questions);

        if (totalQuestions >= questionLimit) {
            return res.status(400).json({
                success: false,
                message: `This round already has ${questionLimit} questions`
            });
        }

        const questionNumber = totalQuestions + 1;

        await db.query(
            `INSERT INTO questions
            (
                round_id,
                question_number,
                question_text,
                option_a,
                option_b,
                option_c,
                option_d,
                correct_answer,
                marks
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, 5)`,
            [
                round_id,
                questionNumber,
                question_text.trim(),
                option_a.trim(),
                option_b.trim(),
                option_c.trim(),
                option_d.trim(),
                answer
            ]
        );

        res.status(201).json({
            success: true,
            message: "Question added successfully",
            question_number: questionNumber
        });

    } catch (error) {
        console.error("Create Question Error:", error);

        res.status(500).json({
            success: false,
            message: "Failed to create question"
        });
    }
};


// ==========================================
// UPDATE QUESTION
// ==========================================

const updateQuestion = async (req, res) => {
    try {
        const { id } = req.params;

        const {
            question_text,
            option_a,
            option_b,
            option_c,
            option_d,
            correct_answer
        } = req.body;

        if (
            !question_text ||
            !option_a ||
            !option_b ||
            !option_c ||
            !option_d ||
            !correct_answer
        ) {
            return res.status(400).json({
                success: false,
                message: "Please fill in all question fields"
            });
        }

        const answer = String(correct_answer).toUpperCase();

        if (!["A", "B", "C", "D"].includes(answer)) {
            return res.status(400).json({
                success: false,
                message: "Correct answer must be A, B, C or D"
            });
        }

        const [result] = await db.query(
            `UPDATE questions
             SET question_text = ?,
                 option_a = ?,
                 option_b = ?,
                 option_c = ?,
                 option_d = ?,
                 correct_answer = ?
             WHERE question_id = ?`,
            [
                question_text.trim(),
                option_a.trim(),
                option_b.trim(),
                option_c.trim(),
                option_d.trim(),
                answer,
                id
            ]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                success: false,
                message: "Question not found"
            });
        }

        res.json({
            success: true,
            message: "Question updated successfully"
        });

    } catch (error) {
        console.error("Update Question Error:", error);

        res.status(500).json({
            success: false,
            message: "Failed to update question"
        });
    }
};


// ==========================================
// DELETE QUESTION
// ==========================================

const deleteQuestion = async (req, res) => {
    try {
        const { id } = req.params;

        const [questions] = await db.query(
            "SELECT question_id, round_id FROM questions WHERE question_id = ?",
            [id]
        );

        if (questions.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Question not found"
            });
        }

        // Prevent deleting questions with competition activity.
        const [buzzerRecords] = await db.query(
            "SELECT buzzer_id FROM buzzer_records WHERE question_id = ? LIMIT 1",
            [id]
        );

        const [scores] = await db.query(
            "SELECT score_id FROM scores WHERE question_id = ? LIMIT 1",
            [id]
        );

        if (buzzerRecords.length > 0 || scores.length > 0) {
            return res.status(400).json({
                success: false,
                message: "This question has competition activity and cannot be deleted"
            });
        }

        await db.query(
            "DELETE FROM questions WHERE question_id = ?",
            [id]
        );

        res.json({
            success: true,
            message: "Question deleted successfully"
        });

    } catch (error) {
        console.error("Delete Question Error:", error);

        res.status(500).json({
            success: false,
            message: "Failed to delete question"
        });
    }
};


// ==========================================
// EXPORT CONTROLLERS
// ==========================================

module.exports = {
    getQuestions,
    createQuestion,
    updateQuestion,
    deleteQuestion
};
