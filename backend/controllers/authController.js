const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const db = require("../config/db");

// ==========================================
// ADMIN LOGIN
// ==========================================

const adminLogin = async (req, res) => {

    try {

        const { username, password } = req.body;

        if (!username || !password) {
            return res.status(400).json({
                success: false,
                message: "Username and password are required."
            });
        }

        if (!process.env.JWT_SECRET) {
            return res.status(500).json({
                success: false,
                message: "Server authentication configuration error."
            });
        }

        const [admins] = await db.query(
            `SELECT admin_id, username, email, password_hash
             FROM admins
             WHERE username = ?
             LIMIT 1`,
            [username.trim()]
        );

        if (admins.length === 0) {
            return res.status(401).json({
                success: false,
                message: "Invalid username or password."
            });
        }

        const admin = admins[0];

        const passwordMatch = await bcrypt.compare(
            password,
            admin.password_hash
        );

        if (!passwordMatch) {
            return res.status(401).json({
                success: false,
                message: "Invalid username or password."
            });
        }

        const token = jwt.sign(
            {
                admin_id: admin.admin_id,
                username: admin.username,
                role: "admin"
            },
            process.env.JWT_SECRET,
            {
                expiresIn: "8h"
            }
        );

        return res.status(200).json({
            success: true,
            message: "Admin login successful!",
            token: token,
            admin: {
                admin_id: admin.admin_id,
                username: admin.username,
                email: admin.email
            }
        });

    } catch (error) {

        console.error("Admin Login Error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Internal server error."
        });

    }

};


// ==========================================
// UPDATE ADMIN USERNAME AND PASSWORD
// ==========================================

const updateAdminCredentials = async (req, res) => {

    try {

        const {
            currentPassword,
            newUsername,
            newPassword
        } = req.body;

        const adminId = req.admin.admin_id;

        // Validate input
        if (!currentPassword || !newUsername || !newPassword) {
            return res.status(400).json({
                success: false,
                message: "All fields are required."
            });
        }

        const username = newUsername.trim();

        if (username.length < 3 || username.length > 50) {
            return res.status(400).json({
                success: false,
                message: "Username must contain 3 to 50 characters."
            });
        }

        if (newPassword.length < 8) {
            return res.status(400).json({
                success: false,
                message: "New password must contain at least 8 characters."
            });
        }

        // Find logged-in admin
        const [admins] = await db.query(
            `SELECT admin_id, username, email, password_hash
             FROM admins
             WHERE admin_id = ?
             LIMIT 1`,
            [adminId]
        );

        if (admins.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Admin account not found."
            });
        }

        const admin = admins[0];

        // Verify current password
        const passwordMatch = await bcrypt.compare(
            currentPassword,
            admin.password_hash
        );

        if (!passwordMatch) {
            return res.status(401).json({
                success: false,
                message: "Current password is incorrect."
            });
        }

        // Check username availability
        const [existingAdmins] = await db.query(
            `SELECT admin_id
             FROM admins
             WHERE username = ?
             AND admin_id != ?
             LIMIT 1`,
            [username, adminId]
        );

        if (existingAdmins.length > 0) {
            return res.status(409).json({
                success: false,
                message: "This username is already taken."
            });
        }

        // Generate secure password hash
        const passwordHash = await bcrypt.hash(
            newPassword,
            12
        );

        // Update database
        await db.query(
            `UPDATE admins
             SET username = ?, password_hash = ?
             WHERE admin_id = ?`,
            [username, passwordHash, adminId]
        );

        // Generate a fresh token
        const token = jwt.sign(
            {
                admin_id: adminId,
                username: username,
                role: "admin"
            },
            process.env.JWT_SECRET,
            {
                expiresIn: "8h"
            }
        );

        return res.status(200).json({
            success: true,
            message: "Admin credentials updated successfully.",
            token: token,
            admin: {
                admin_id: adminId,
                username: username,
                email: admin.email
            }
        });

    } catch (error) {

        console.error(
            "Update Admin Credentials Error:",
            error.message
        );

        return res.status(500).json({
            success: false,
            message: "Unable to update admin credentials."
        });

    }

};


// ==========================================
// EXPORT FUNCTIONS
// ==========================================

module.exports = {
    adminLogin,
    updateAdminCredentials
};