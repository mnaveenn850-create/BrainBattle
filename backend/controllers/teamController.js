const db = require("../config/db");
const crypto = require("crypto");

// ==========================================
// VALIDATE TEAM MEMBERS
// ==========================================

const validateMembers = (members) => {

    if (!Array.isArray(members)) {
        return "Team members must be provided as an array.";
    }

    if (members.length < 2 || members.length > 4) {
        return "Each team must have minimum 2 and maximum 4 members.";
    }

    for (const member of members) {

        if (
            !member.member_name ||
            typeof member.member_name !== "string" ||
            !member.member_name.trim()
        ) {
            return "Every team member must have a valid name.";
        }

    }

    return null;
};


// ==========================================
// GENERATE UNIQUE TEAM CODE
// ==========================================

const generateTeamCode = () => {

    return "BB" + crypto.randomBytes(4).toString("hex").toUpperCase();

};


// ==========================================
// GET ALL TEAMS
// ==========================================

const getTeams = async (req, res) => {

    try {

        const { competition_id } = req.query;

        if (!competition_id || !Number.isInteger(Number(competition_id)) || Number(competition_id) <= 0) {

            return res.status(400).json({
                success: false,
                message: "Valid Competition ID is required."
            });

        }

        const [rows] = await db.query(
            `
            SELECT
                t.team_id,
                t.competition_id,
                t.team_name,
                t.team_code,
                t.status,
                t.created_at,

                tm.member_id,
                tm.member_name,
                tm.email,
                tm.phone

            FROM teams t

            LEFT JOIN team_members tm
                ON t.team_id = tm.team_id

            WHERE t.competition_id = ?

            ORDER BY t.team_id DESC, tm.member_id ASC
            `,
            [competition_id]
        );

        const teamsMap = new Map();

        rows.forEach(row => {

            if (!teamsMap.has(row.team_id)) {

                teamsMap.set(row.team_id, {
                    team_id: row.team_id,
                    competition_id: row.competition_id,
                    team_name: row.team_name,
                    team_code: row.team_code,
                    status: row.status,
                    created_at: row.created_at,
                    members: []
                });

            }

            if (row.member_id) {

                teamsMap.get(row.team_id).members.push({
                    member_id: row.member_id,
                    member_name: row.member_name,
                    email: row.email,
                    phone: row.phone
                });

            }

        });

        const teams = Array.from(teamsMap.values());

        res.status(200).json({
            success: true,
            message: "Teams retrieved successfully.",
            total: teams.length,
            teams
        });

    } catch (error) {

        console.error("Get Teams Error:", error);

        res.status(500).json({
            success: false,
            message: "Failed to retrieve teams."
        });

    }

};


// ==========================================
// CREATE TEAM
// ==========================================

const createTeam = async (req, res) => {

    let connection;

    try {

        const {
            competition_id,
            team_name,
            members
        } = req.body;

        if (
            !competition_id ||
            !Number.isInteger(Number(competition_id)) ||
            Number(competition_id) <= 0
        ) {

            return res.status(400).json({
                success: false,
                message: "Valid Competition ID is required."
            });

        }

        if (!team_name || !team_name.trim()) {

            return res.status(400).json({
                success: false,
                message: "Team name is required."
            });

        }

        const memberError = validateMembers(members);

        if (memberError) {

            return res.status(400).json({
                success: false,
                message: memberError
            });

        }

        connection = await db.getConnection();

        await connection.beginTransaction();

        // Check competition
        const [competitions] = await connection.query(
            `
            SELECT competition_id
            FROM competition
            WHERE competition_id = ?
            `,
            [competition_id]
        );

        if (competitions.length === 0) {

            await connection.rollback();

            return res.status(404).json({
                success: false,
                message: "Competition not found."
            });

        }

        // Generate unique team code
        let teamCode;
        let teamCreated = false;

        for (let attempt = 0; attempt < 5; attempt++) {

            teamCode = generateTeamCode();

            try {

                const [teamResult] = await connection.query(
                    `
                    INSERT INTO teams
                    (
                        competition_id,
                        team_name,
                        team_code,
                        status
                    )
                    VALUES (?, ?, ?, 'registered')
                    `,
                    [
                        competition_id,
                        team_name.trim(),
                        teamCode
                    ]
                );

                const teamId = teamResult.insertId;

                // Insert team members
                for (const member of members) {

                    await connection.query(
                        `
                        INSERT INTO team_members
                        (
                            team_id,
                            member_name,
                            email,
                            phone
                        )
                        VALUES (?, ?, ?, ?)
                        `,
                        [
                            teamId,
                            member.member_name.trim(),
                            member.email || null,
                            member.phone || null
                        ]
                    );

                }

                await connection.commit();

                teamCreated = true;

                return res.status(201).json({
                    success: true,
                    message: "Team registered successfully.",
                    team: {
                        team_id: teamId,
                        competition_id,
                        team_name: team_name.trim(),
                        team_code: teamCode,
                        status: "registered",
                        members
                    }
                });

            } catch (error) {

                if (error.code === "ER_DUP_ENTRY") {

                    // Duplicate team name cannot be fixed by changing code
                    const [existingTeams] = await connection.query(
                        `
                        SELECT team_id
                        FROM teams
                        WHERE competition_id = ?
                        AND team_name = ?
                        `,
                        [competition_id, team_name.trim()]
                    );

                    if (existingTeams.length > 0) {
                        throw error;
                    }

                    // Otherwise retry with another team code
                    continue;

                }

                throw error;

            }

        }

        if (!teamCreated) {

            throw new Error("Unable to generate a unique team code.");

        }

    } catch (error) {

        if (connection) {
            await connection.rollback();
        }

        console.error("Create Team Error:", error);

        if (error.code === "ER_DUP_ENTRY") {

            return res.status(409).json({
                success: false,
                message: "Team name already exists in this competition."
            });

        }

        res.status(500).json({
            success: false,
            message: "Failed to register team."
        });

    } finally {

        if (connection) {
            connection.release();
        }

    }

};


// ==========================================
// UPDATE TEAM
// ==========================================

const updateTeam = async (req, res) => {

    let connection;

    try {

        const { id } = req.params;

        const {
            team_name,
            members
        } = req.body;

        if (!Number.isInteger(Number(id)) || Number(id) <= 0) {

            return res.status(400).json({
                success: false,
                message: "Valid Team ID is required."
            });

        }

        if (!team_name || !team_name.trim()) {

            return res.status(400).json({
                success: false,
                message: "Team name is required."
            });

        }

        const memberError = validateMembers(members);

        if (memberError) {

            return res.status(400).json({
                success: false,
                message: memberError
            });

        }

        connection = await db.getConnection();

        await connection.beginTransaction();

        const [teams] = await connection.query(
            `
            SELECT team_id, competition_id
            FROM teams
            WHERE team_id = ?
            FOR UPDATE
            `,
            [id]
        );

        if (teams.length === 0) {

            await connection.rollback();

            return res.status(404).json({
                success: false,
                message: "Team not found."
            });

        }

        // Update team name
        await connection.query(
            `
            UPDATE teams
            SET team_name = ?
            WHERE team_id = ?
            `,
            [
                team_name.trim(),
                id
            ]
        );

        // Remove old members
        await connection.query(
            `
            DELETE FROM team_members
            WHERE team_id = ?
            `,
            [id]
        );

        // Insert updated members
        for (const member of members) {

            await connection.query(
                `
                INSERT INTO team_members
                (
                    team_id,
                    member_name,
                    email,
                    phone
                )
                VALUES (?, ?, ?, ?)
                `,
                [
                    id,
                    member.member_name.trim(),
                    member.email || null,
                    member.phone || null
                ]
            );

        }

        await connection.commit();

        res.status(200).json({
            success: true,
            message: "Team updated successfully."
        });

    } catch (error) {

        if (connection) {
            await connection.rollback();
        }

        console.error("Update Team Error:", error);

        if (error.code === "ER_DUP_ENTRY") {

            return res.status(409).json({
                success: false,
                message: "Team name already exists in this competition."
            });

        }

        res.status(500).json({
            success: false,
            message: "Failed to update team."
        });

    } finally {

        if (connection) {
            connection.release();
        }

    }

};


// ==========================================
// UPDATE TEAM STATUS
// ==========================================

const updateTeamStatus = async (req, res) => {

    try {

        const { id } = req.params;
        const { status } = req.body;

        const allowedStatuses = [
            "registered",
            "qualified",
            "eliminated"
        ];

        if (!Number.isInteger(Number(id)) || Number(id) <= 0) {

            return res.status(400).json({
                success: false,
                message: "Valid Team ID is required."
            });

        }

        if (!allowedStatuses.includes(status)) {

            return res.status(400).json({
                success: false,
                message: "Invalid team status."
            });

        }

        const [result] = await db.query(
            `
            UPDATE teams
            SET status = ?
            WHERE team_id = ?
            `,
            [status, id]
        );

        if (result.affectedRows === 0) {

            return res.status(404).json({
                success: false,
                message: "Team not found."
            });

        }

        res.status(200).json({
            success: true,
            message: "Team status updated successfully.",
            status
        });

    } catch (error) {

        console.error("Update Team Status Error:", error);

        res.status(500).json({
            success: false,
            message: "Failed to update team status."
        });

    }

};


// ==========================================
// DELETE TEAM
// ==========================================

const deleteTeam = async (req, res) => {

    try {

        const { id } = req.params;

        if (!Number.isInteger(Number(id)) || Number(id) <= 0) {

            return res.status(400).json({
                success: false,
                message: "Valid Team ID is required."
            });

        }

        const [teams] = await db.query(
            `
            SELECT team_id
            FROM teams
            WHERE team_id = ?
            `,
            [id]
        );

        if (teams.length === 0) {

            return res.status(404).json({
                success: false,
                message: "Team not found."
            });

        }

        // Prevent deletion if the team has quiz history
        const [buzzerRecords] = await db.query(
            `
            SELECT buzzer_id
            FROM buzzer_records
            WHERE team_id = ?
            LIMIT 1
            `,
            [id]
        );

        const [scoreRecords] = await db.query(
            `
            SELECT score_id
            FROM scores
            WHERE team_id = ?
            LIMIT 1
            `,
            [id]
        );

        if (
            buzzerRecords.length > 0 ||
            scoreRecords.length > 0
        ) {

            return res.status(409).json({
                success: false,
                message: "This team has quiz records and cannot be deleted."
            });

        }

        // team_members are deleted automatically
        // because of ON DELETE CASCADE
        await db.query(
            `
            DELETE FROM teams
            WHERE team_id = ?
            `,
            [id]
        );

        res.status(200).json({
            success: true,
            message: "Team deleted successfully."
        });

    } catch (error) {

        console.error("Delete Team Error:", error);

        res.status(500).json({
            success: false,
            message: "Failed to delete team."
        });

    }

};


// ==========================================
// EXPORT CONTROLLERS
// ==========================================

module.exports = {
    getTeams,
    createTeam,
    updateTeam,
    updateTeamStatus,
    deleteTeam
};