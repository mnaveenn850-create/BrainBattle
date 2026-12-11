const db = require("../config/db");

// ==========================================
// GET PROJECTOR ROUNDS
// ==========================================

const getProjectorRounds = async (req, res) => {
    try {
        const { competition_id } = req.query;

        if (!competition_id) {
            return res.status(400).json({
                success: false,
                message: "Competition ID is required"
            });
        }

        const [rounds] = await db.query(
            `SELECT
                r.round_id,
                r.round_number,
                r.round_name,
                r.total_questions,
                r.status,
                COUNT(q.question_id) AS questions_added
             FROM rounds r
             LEFT JOIN questions q
                ON r.round_id = q.round_id
             WHERE r.competition_id = ?
             GROUP BY
                r.round_id,
                r.round_number,
                r.round_name,
                r.total_questions,
                r.status
             ORDER BY r.round_number ASC`,
            [competition_id]
        );

        res.json({
            success: true,
            rounds
        });

    } catch (error) {
        console.error("Projector Rounds Error:", error);

        res.status(500).json({
            success: false,
            message: "Unable to load projector rounds"
        });
    }
};


// ==========================================
// GET PROJECTOR QUESTIONS
// ==========================================

const getProjectorQuestions = async (req, res) => {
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
        console.error("Projector Questions Error:", error);

        res.status(500).json({
            success: false,
            message: "Unable to load projector questions"
        });
    }
};


// ==========================================
// EXPORT CONTROLLERS
// ==========================================

module.exports = {
    getProjectorRounds,
    getProjectorQuestions
};