// ==========================================
// BRAIN BATTLE - DATABASE CONFIGURATION
// ==========================================

const mysql = require("mysql2/promise");
require("dotenv").config();

// ==========================================
// DETECT DATABASE ENVIRONMENT
// ==========================================

const isCloudDatabase =
    process.env.DB_HOST &&
    !["localhost", "127.0.0.1"].includes(process.env.DB_HOST);

// ==========================================
// MYSQL CONNECTION POOL
// ==========================================

const db = mysql.createPool({

    // Database connection details
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,

    // TiDB Cloud requires a secure TLS connection
    ssl: isCloudDatabase
        ? {
              minVersion: "TLSv1.2"
          }
        : undefined,

    // Connection pool settings
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0

});

// ==========================================
// EXPORT DATABASE CONNECTION
// ==========================================

module.exports = db;