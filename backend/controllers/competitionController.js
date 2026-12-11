const db = require("../config/db");

// =====================================
// GET ALL COMPETITIONS (ADMIN)
// =====================================

const getCompetitions = async (req, res) => {
    try {
        const [competitions] = await db.query(`
            SELECT
                competition_id,
                competition_name,
                DATE_FORMAT(competition_date, '%Y-%m-%d') AS competition_date,
                status,
                created_at
            FROM competition
            ORDER BY competition_id DESC
        `);

        res.status(200).json({
            success: true,
            competitions
        });

    } catch (error) {
        console.error("Get Competitions Error:", error.message);

        res.status(500).json({
            success: false,
            message: "Unable to retrieve competitions."
        });
    }
};


// =====================================
// GET PUBLIC COMPETITIONS FOR REGISTRATION
// =====================================

const getPublicCompetitions = async (req, res) => {
    try {
        const [competitions] = await db.query(`
            SELECT
                competition_id,
                competition_name,
                DATE_FORMAT(competition_date, '%Y-%m-%d') AS competition_date,
                status
            FROM competition
            WHERE status IN ('upcoming', 'active')
            ORDER BY competition_date ASC
        `);

        res.status(200).json({
            success: true,
            competitions
        });

    } catch (error) {
        console.error("Get Public Competitions Error:", error.message);

        res.status(500).json({
            success: false,
            message: "Unable to retrieve available competitions."
        });
    }
};


// =====================================
// CREATE COMPETITION
// =====================================

const createCompetition = async (req, res) => {
    try {
        const {
            competition_name,
            competition_date,
            status
        } = req.body;

        if (!competition_name || !competition_date || !status) {
            return res.status(400).json({
                success: false,
                message: "All competition fields are required."
            });
        }

        const name = competition_name.trim();

        if (!name || name.length > 150) {
            return res.status(400).json({
                success: false,
                message: "Competition name must contain 1–150 characters."
            });
        }

        if (
            !/^\d{4}-\d{2}-\d{2}$/.test(competition_date) ||
            !Number.isFinite(Date.parse(competition_date)) ||
            new Date(`${competition_date}T00:00:00.000Z`)
                .toISOString()
                .slice(0, 10) !== competition_date
        ) {
            return res.status(400).json({
                success: false,
                message: "Please provide a valid competition date."
            });
        }

        const allowedStatuses = [
            "upcoming",
            "active",
            "completed"
        ];

        if (!allowedStatuses.includes(status)) {
            return res.status(400).json({
                success: false,
                message: "Invalid competition status."
            });
        }

        const [result] = await db.query(
            `INSERT INTO competition
             (competition_name, competition_date, status)
             VALUES (?, ?, ?)`,
            [name, competition_date, status]
        );

        res.status(201).json({
            success: true,
            message: "Competition created successfully!",
            competition_id: result.insertId
        });

    } catch (error) {
        console.error("Create Competition Error:", error.message);

        res.status(500).json({
            success: false,
            message: "Unable to create competition."
        });
    }
};


// =====================================
// UPDATE COMPETITION
// =====================================

const updateCompetition = async (req, res) => {
    try {
        const competitionId = Number(req.params.id);

        const {
            competition_name,
            competition_date,
            status
        } = req.body;

        if (!Number.isSafeInteger(competitionId) || competitionId <= 0) {
            return res.status(400).json({
                success: false,
                message: "Invalid competition ID."
            });
        }

        if (!competition_name || !competition_date || !status) {
            return res.status(400).json({
                success: false,
                message: "All competition fields are required."
            });
        }

        const name = competition_name.trim();

        if (!name || name.length > 150) {
            return res.status(400).json({
                success: false,
                message: "Competition name must contain 1–150 characters."
            });
        }

        if (
            !/^\d{4}-\d{2}-\d{2}$/.test(competition_date) ||
            !Number.isFinite(Date.parse(competition_date)) ||
            new Date(`${competition_date}T00:00:00.000Z`)
                .toISOString()
                .slice(0, 10) !== competition_date
        ) {
            return res.status(400).json({
                success: false,
                message: "Please provide a valid competition date."
            });
        }

        const allowedStatuses = [
            "upcoming",
            "active",
            "completed"
        ];

        if (!allowedStatuses.includes(status)) {
            return res.status(400).json({
                success: false,
                message: "Invalid competition status."
            });
        }

        const [result] = await db.query(
            `UPDATE competition
             SET competition_name = ?,
                 competition_date = ?,
                 status = ?
             WHERE competition_id = ?`,
            [name, competition_date, status, competitionId]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                success: false,
                message: "Competition not found."
            });
        }

        res.status(200).json({
            success: true,
            message: "Competition updated successfully!"
        });

    } catch (error) {
        console.error("Update Competition Error:", error.message);

        res.status(500).json({
            success: false,
            message: "Unable to update competition."
        });
    }
};


// =====================================
// DELETE COMPETITION
// =====================================

const deleteCompetition = async (req, res) => {
    try {
        const competitionId = Number(req.params.id);

        if (!Number.isSafeInteger(competitionId) || competitionId <= 0) {
            return res.status(400).json({
                success: false,
                message: "Invalid competition ID."
            });
        }

        const [existing] = await db.query(
            "SELECT competition_id FROM competition WHERE competition_id = ?",
            [competitionId]
        );

        if (existing.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Competition not found."
            });
        }

        const [teams] = await db.query(
            "SELECT COUNT(*) AS total FROM teams WHERE competition_id = ?",
            [competitionId]
        );

        const [rounds] = await db.query(
            "SELECT COUNT(*) AS total FROM rounds WHERE competition_id = ?",
            [competitionId]
        );

        if (
            Number(teams[0].total) > 0 ||
            Number(rounds[0].total) > 0
        ) {
            return res.status(409).json({
                success: false,
                message: "This competition already has teams or rounds. It cannot be deleted."
            });
        }

        await db.query(
            "DELETE FROM competition WHERE competition_id = ?",
            [competitionId]
        );

        res.status(200).json({
            success: true,
            message: "Competition deleted successfully!"
        });

    } catch (error) {
        console.error("Delete Competition Error:", error.message);

        res.status(500).json({
            success: false,
            message: "Unable to delete competition."
        });
    }
};


// =====================================
// EXPORT CONTROLLERS
// =====================================

module.exports = {
    getCompetitions,
    getPublicCompetitions,
    createCompetition,
    updateCompetition,
    deleteCompetition
};
