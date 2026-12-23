require("dotenv").config();

const express = require("express");
const cors = require("cors");
const cookieParser = require("cookie-parser");

const connectDB = require("./config/db");
const authRoutes = require("./routes/authRoutes");

const app = express();

// CORS Configuration
app.use(cors({
    origin: [
        "http://127.0.0.1:5500",
        "http://localhost:5500"
    ],
    credentials: true
}));

// Middleware
app.use(express.json());
app.use(cookieParser());

// Authentication Routes
app.use("/api/auth", authRoutes);

// Start Server
const startServer = async () => {
    try {
        await connectDB();

        app.listen(process.env.PORT || 5000, () => {
            console.log(`Server running on port ${process.env.PORT || 5000}`);
        });

    } catch (error) {
        console.error("Server startup failed:", error.message);
    }
};

startServer();