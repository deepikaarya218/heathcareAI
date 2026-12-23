const mongoose = require("mongoose");
const dns = require("dns");

// Fix Node.js DNS resolver
dns.setServers(["8.8.8.8", "1.1.1.1"]);

const connectDB = async () => {
    try {
        await mongoose.connect(process.env.MONGODB_URI);

        console.log("MongoDB Connected Successfully");

    } catch (error) {
        console.log("MongoDB Error:", error.message);
        process.exit(1);
    }
};

module.exports = connectDB;