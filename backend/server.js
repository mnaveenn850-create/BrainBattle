const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");
const http = require("http");
const { Server } = require("socket.io");

dotenv.config();

const db = require("./config/db");

const app = express();
const server = http.createServer(app);

// Middleware
app.use(cors());
app.use(express.json());

// Authentication Routes
const authRoutes = require("./routes/authRoutes");
app.use("/api/auth", authRoutes);

// Competition Routes
const competitionRoutes = require("./routes/competitionRoutes");
app.use("/api/competitions", competitionRoutes);

// Round Routes
const roundRoutes = require("./routes/roundRoutes");
app.use("/api/rounds", roundRoutes);

// Question Routes
const questionRoutes = require("./routes/questionRoutes");
app.use("/api/questions", questionRoutes);

// Results Routes
const resultsRoutes = require("./routes/resultsRoutes");
app.use("/api/results", resultsRoutes);

// Team Routes
const teamRoutes = require("./routes/teamRoutes");
app.use("/api/teams", teamRoutes);

// Projector Routes
const projectorRoutes = require("./routes/projectorRoutes");
app.use("/api/projector", projectorRoutes);

// Socket.IO
const io = new Server(server, {
    cors: {
        origin: "*",
        methods: ["GET", "POST"]
    }
});

// Home Route
app.get("/", (req, res) => {
    res.send("BRAIN BATTLE Backend is Running Successfully!");
});

// Database Test
app.get("/api/db-test", async (req, res) => {
    try {
        const [rows] = await db.query(
            "SELECT DATABASE() AS database_name"
        );

        res.json({
            success: true,
            message: "MySQL Database Connected Successfully!",
            database: rows[0].database_name
        });

    } catch (error) {
        console.error("Database Error:", error.message);

        res.status(500).json({
            success: false,
            message: "Database Connection Failed"
        });
    }
});

// Socket Connection
io.on("connection", (socket) => {
    console.log("A user connected:", socket.id);

    socket.on("disconnect", () => {
        console.log("A user disconnected:", socket.id);
    });
});

// Start Server
const PORT = process.env.PORT || 5000;

server.listen(PORT, () => {
    console.log(`BRAIN BATTLE Server running on port ${PORT}`);
});