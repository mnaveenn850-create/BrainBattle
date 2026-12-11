const db = require("../config/db");

// ==========================================
// GET COMPETITION RESULTS
// ==========================================

const getCompetitionResults = async (req, res) => {
    try {
        const { competition_id, round_id } = req.query;

        if (!competition_id) {
            return res.status(400).json({
                success: false,
                message: "Competition ID is required"
            });
        }

        let query = `
            SELECT
                t.team_id,
                t.team_name,
                t.team_code,
                COALESCE(SUM(s.marks_awarded), 0) +
                COALESCE(ms.manual_total, 0) AS total_marks
            FROM teams t

            LEFT JOIN scores s
                ON t.team_id = s.team_id
                AND s.competition_id = ?
                ${round_id ? "AND s.round_id = ?" : ""}

            LEFT JOIN (
                SELECT
                    team_id,
                    SUM(marks_awarded) AS manual_total
                FROM manual_scores
                WHERE competition_id = ?
                ${round_id ? "AND round_id = ?" : ""}
                GROUP BY team_id
            ) ms ON t.team_id = ms.team_id

            WHERE t.competition_id = ?

            GROUP BY t.team_id, t.team_name, t.team_code, ms.manual_total
            ORDER BY total_marks DESC
        `;

        const params = round_id
            ? [competition_id, round_id, competition_id, round_id, competition_id]
            : [competition_id, competition_id, competition_id];

        const [results] = await db.query(query, params);

        res.json({
            success: true,
            results
        });

    } catch (error) {
        console.error("Get Competition Results Error:", error);

        res.status(500).json({
            success: false,
            message: "Failed to get competition results"
        });
    }
};


// ==========================================
// GET ROUND RESULTS
// ==========================================

const getRoundResults = async (req, res) => {
    try {
        const { competition_id } = req.query;

        if (!competition_id) {
            return res.status(400).json({
                success: false,
                message: "Competition ID is required"
            });
        }

        const [results] = await db.query(
            `
            SELECT
                t.team_id,
                t.team_name,
                t.team_code,
                r.round_id,
                r.round_name,

                COALESCE(s.score_total, 0) +
                COALESCE(ms.manual_total, 0) AS total_marks

            FROM teams t

            CROSS JOIN rounds r

            LEFT JOIN (
                SELECT
                    team_id,
                    round_id,
                    SUM(marks_awarded) AS score_total
                FROM scores
                WHERE competition_id = ?
                GROUP BY team_id, round_id
            ) s
                ON s.team_id = t.team_id
                AND s.round_id = r.round_id

            LEFT JOIN (
                SELECT
                    team_id,
                    round_id,
                    SUM(marks_awarded) AS manual_total
                FROM manual_scores
                WHERE competition_id = ?
                GROUP BY team_id, round_id
            ) ms
                ON ms.team_id = t.team_id
                AND ms.round_id = r.round_id

            WHERE t.competition_id = ?
            AND r.competition_id = ?

            ORDER BY r.round_number ASC, total_marks DESC
            `,
            [competition_id, competition_id, competition_id, competition_id]
        );

        res.json({
            success: true,
            results
        });

    } catch (error) {
        console.error("Get Round Results Error:", error);

        res.status(500).json({
            success: false,
            message: "Failed to get round results"
        });
    }
};


// ==========================================
// ADD MANUAL SCORE (+5)
// ==========================================

const addManualScore = async (req, res) => {
    try {
        const {
            competition_id,
            round_id,
            team_id
        } = req.body;

        if (!competition_id || !round_id || !team_id) {
            return res.status(400).json({
                success: false,
                message: "Competition, round and team are required"
            });
        }

        const [teams] = await db.query(
            `SELECT team_id FROM teams
             WHERE team_id = ? AND competition_id = ?`,
            [team_id, competition_id]
        );

        if (teams.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Team not found in this competition"
            });
        }

        const [rounds] = await db.query(
            `SELECT round_id FROM rounds
             WHERE round_id = ? AND competition_id = ?`,
            [round_id, competition_id]
        );

        if (rounds.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Round not found in this competition"
            });
        }

        await db.query(
            `INSERT INTO manual_scores
             (competition_id, round_id, team_id, marks_awarded)
             VALUES (?, ?, ?, 5)`,
            [competition_id, round_id, team_id]
        );

        const [total] = await db.query(
            `SELECT COALESCE(SUM(marks_awarded), 0) AS round_total
             FROM manual_scores
             WHERE competition_id = ?
             AND round_id = ?
             AND team_id = ?`,
            [competition_id, round_id, team_id]
        );

        res.json({
            success: true,
            message: "5 points added successfully",
            round_total: total[0].round_total
        });

    } catch (error) {
        console.error("Add Manual Score Error:", error);

        res.status(500).json({
            success: false,
            message: "Failed to add points"
        });
    }
};


// ==========================================
// REMOVE MANUAL SCORE (-5 CORRECTION)
// ==========================================

const removeManualScore = async (req, res) => {
    let connection;

    try {
        const {
            competition_id,
            round_id,
            team_id
        } = req.body;

        if (!competition_id || !round_id || !team_id) {
            return res.status(400).json({
                success: false,
                message: "Competition, round and team are required"
            });
        }

        connection = await db.getConnection();

        await connection.beginTransaction();

        // Lock the team row to prevent simultaneous deductions.
        const [teams] = await connection.query(
            `SELECT team_id
             FROM teams
             WHERE team_id = ? AND competition_id = ?
             FOR UPDATE`,
            [team_id, competition_id]
        );

        if (teams.length === 0) {
            await connection.rollback();

            return res.status(404).json({
                success: false,
                message: "Team not found in this competition"
            });
        }

        const [rounds] = await connection.query(
            `SELECT round_id
             FROM rounds
             WHERE round_id = ? AND competition_id = ?`,
            [round_id, competition_id]
        );

        if (rounds.length === 0) {
            await connection.rollback();

            return res.status(404).json({
                success: false,
                message: "Round not found in this competition"
            });
        }

        // Check the team's current manual score in this round.
        const [total] = await connection.query(
            `SELECT COALESCE(SUM(marks_awarded), 0) AS manual_total
             FROM manual_scores
             WHERE competition_id = ?
             AND round_id = ?
             AND team_id = ?`,
            [competition_id, round_id, team_id]
        );

        const currentScore = Number(total[0].manual_total);

        if (currentScore < 5) {
            await connection.rollback();

            return res.status(400).json({
                success: false,
                message: "This team does not have 5 manual points to remove."
            });
        }

        // Save a -5 correction record.
        await connection.query(
            `INSERT INTO manual_scores
             (competition_id, round_id, team_id, marks_awarded)
             VALUES (?, ?, ?, -5)`,
            [competition_id, round_id, team_id]
        );

        await connection.commit();

        res.json({
            success: true,
            message: "5 points removed successfully",
            round_total: currentScore - 5
        });

    } catch (error) {
        if (connection) {
            await connection.rollback();
        }

        console.error("Remove Manual Score Error:", error);

        res.status(500).json({
            success: false,
            message: "Failed to remove points"
        });

    } finally {
        if (connection) {
            connection.release();
        }
    }
};


// ==========================================
// GET MANUAL LEADERBOARD
// ==========================================

const getManualLeaderboard = async (req, res) => {
    try {
        const {
            competition_id,
            round_id
        } = req.query;

        if (!competition_id) {
            return res.status(400).json({
                success: false,
                message: "Competition ID is required"
            });
        }

        let query = `
            SELECT
                t.team_id,
                t.team_name,
                t.team_code,

                COALESCE(s.score_total, 0) +
                COALESCE(ms.manual_total, 0) AS total_marks

            FROM teams t

            LEFT JOIN (
                SELECT
                    team_id,
                    SUM(marks_awarded) AS score_total
                FROM scores
                WHERE competition_id = ?
                ${round_id ? "AND round_id = ?" : ""}
                GROUP BY team_id
            ) s ON s.team_id = t.team_id

            LEFT JOIN (
                SELECT
                    team_id,
                    SUM(marks_awarded) AS manual_total
                FROM manual_scores
                WHERE competition_id = ?
                ${round_id ? "AND round_id = ?" : ""}
                GROUP BY team_id
            ) ms ON ms.team_id = t.team_id

            WHERE t.competition_id = ?

            ORDER BY total_marks DESC, t.team_name ASC
        `;

        const params = round_id
            ? [competition_id, round_id, competition_id, round_id, competition_id]
            : [competition_id, competition_id, competition_id];

        const [results] = await db.query(query, params);

        res.json({
            success: true,
            results
        });

    } catch (error) {
        console.error("Get Manual Leaderboard Error:", error);

        res.status(500).json({
            success: false,
            message: "Failed to load leaderboard"
        });
    }
};


// ==========================================
// EXPORT CONTROLLERS
// ==========================================

module.exports = {
    getCompetitionResults,
    getRoundResults,
    addManualScore,
    removeManualScore,
    getManualLeaderboard
};