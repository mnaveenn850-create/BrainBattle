const db = require("../config/db");

// =====================================
// ROUND CONFIGURATION
// =====================================

const roundQuestions = {
    1: 20,
    2: 15,
    3: 10
};

const roundNames = {
    1: "Preliminary Round",
    2: "Technical Round",
    3: "Final Round"
};

const allowedStatuses = [
    "upcoming",
    "active",
    "completed"
];


// =====================================
// GET ALL ROUNDS
// =====================================

const getRounds = async (req, res) => {
    try {
        const competitionId = Number(req.query.competition_id);

        if (!Number.isSafeInteger(competitionId) || competitionId <= 0) {
            return res.status(400).json({
                success: false,
                message: "A valid competition ID is required."
            });
        }

        const [rounds] = await db.query(
            `SELECT
                round_id,
                competition_id,
                round_number,
                round_name,
                total_questions,
                status
             FROM rounds
             WHERE competition_id = ?
             ORDER BY round_number ASC`,
            [competitionId]
        );

        res.status(200).json({
            success: true,
            rounds
        });

    } catch (error) {
        console.error("Get Rounds Error:", error.message);

        res.status(500).json({
            success: false,
            message: "Unable to retrieve rounds."
        });
    }
};


// =====================================
// CREATE ROUND
// =====================================

const createRound = async (req, res) => {
    try {
        const competitionId = Number(req.body.competition_id);
        const roundNumber = Number(req.body.round_number);

        if (
            !Number.isSafeInteger(competitionId) ||
            competitionId <= 0
        ) {
            return res.status(400).json({
                success: false,
                message: "A valid competition ID is required."
            });
        }

        if (![1, 2, 3].includes(roundNumber)) {
            return res.status(400).json({
                success: false,
                message: "Only Round 1, Round 2 and Round 3 are allowed."
            });
        }

        const [competition] = await db.query(
            "SELECT competition_id FROM competition WHERE competition_id = ?",
            [competitionId]
        );

        if (competition.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Competition not found."
            });
        }

        const [existingRound] = await db.query(
            `SELECT round_id
             FROM rounds
             WHERE competition_id = ? AND round_number = ?`,
            [competitionId, roundNumber]
        );

        if (existingRound.length > 0) {
            return res.status(409).json({
                success: false,
                message: "This round already exists for this competition."
            });
        }

        const roundName = roundNames[roundNumber];
        const totalQuestions = roundQuestions[roundNumber];

        const [result] = await db.query(
            `INSERT INTO rounds
             (competition_id, round_number, round_name, total_questions, status)
             VALUES (?, ?, ?, ?, 'upcoming')`,
            [
                competitionId,
                roundNumber,
                roundName,
                totalQuestions
            ]
        );

        res.status(201).json({
            success: true,
            message: "Round created successfully!",
            round_id: result.insertId
        });

    } catch (error) {
        console.error("Create Round Error:", error.message);

        res.status(500).json({
            success: false,
            message: "Unable to create round."
        });
    }
};


// =====================================
// UPDATE ROUND
// =====================================

const updateRound = async (req, res) => {
    try {
        const roundId = Number(req.params.id);
        const status = req.body.status;

        if (!Number.isSafeInteger(roundId) || roundId <= 0) {
            return res.status(400).json({
                success: false,
                message: "Invalid round ID."
            });
        }

        if (!allowedStatuses.includes(status)) {
            return res.status(400).json({
                success: false,
                message: "Invalid round status."
            });
        }

        const [existingRound] = await db.query(
            "SELECT round_id FROM rounds WHERE round_id = ?",
            [roundId]
        );

        if (existingRound.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Round not found."
            });
        }

        await db.query(
            "UPDATE rounds SET status = ? WHERE round_id = ?",
            [status, roundId]
        );

        res.status(200).json({
            success: true,
            message: "Round status updated successfully!"
        });

    } catch (error) {
        console.error("Update Round Error:", error.message);

        res.status(500).json({
            success: false,
            message: "Unable to update round."
        });
    }
};


// =====================================
// DELETE ROUND
// =====================================

const deleteRound = async (req, res) => {
    try {
        const roundId = Number(req.params.id);

        if (!Number.isSafeInteger(roundId) || roundId <= 0) {
            return res.status(400).json({
                success: false,
                message: "Invalid round ID."
            });
        }

        const [existingRound] = await db.query(
            "SELECT round_id FROM rounds WHERE round_id = ?",
            [roundId]
        );

        if (existingRound.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Round not found."
            });
        }

        const [questions] = await db.query(
            "SELECT COUNT(*) AS total FROM questions WHERE round_id = ?",
            [roundId]
        );

        if (Number(questions[0].total) > 0) {
            return res.status(409).json({
                success: false,
                message: "This round contains questions. Delete its questions before deleting the round."
            });
        }

        await db.query(
            "DELETE FROM rounds WHERE round_id = ?",
            [roundId]
        );

        res.status(200).json({
            success: true,
            message: "Round deleted successfully!"
        });

    } catch (error) {
        console.error("Delete Round Error:", error.message);

        res.status(500).json({
            success: false,
            message: "Unable to delete round."
        });
    }
};


module.exports = {
    getRounds,
    createRound,
    updateRound,
    deleteRound
};