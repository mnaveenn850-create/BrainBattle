const express = require("express");

const router = express.Router();

const adminAuth = require("../middleware/adminAuth");

const {
    adminLogin,
    updateAdminCredentials
} = require("../controllers/authController");

// Admin Login API
router.post("/login", adminLogin);

// Update Admin Username and Password
router.put(
    "/update-credentials",
    adminAuth,
    updateAdminCredentials
);

module.exports = router;