const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const db = require("../config/db");

const adminLogin = async (req, res) => {

    try {

        const { username, password } = req.body;

        // Validate input
        if (!username || !password) {

            return res.status(400).json({
                success: false,
                message: "Username and password are required."
            });

        }

        // Check JWT configuration
        if (!process.env.JWT_SECRET) {

            console.error("JWT_SECRET is missing from .env");

            return res.status(500).json({
                success: false,
                message: "Server authentication configuration error."
            });

        }

        // Find administrator
        const [admins] = await db.query(
            "SELECT admin_id, username, email, password_hash FROM admins WHERE username = ? LIMIT 1",
            [username.trim()]
        );

        if (admins.length === 0) {

            return res.status(401).json({
                success: false,
                message: "Invalid username or password."
            });

        }

        const admin = admins[0];

        // Verify password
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

        // Generate JWT token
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

        // Successful login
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

module.exports = {
    adminLogin
};