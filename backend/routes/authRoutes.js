const express = require("express");
const router = express.Router();

const {
    signup,
    login,
    logout,
    getMe,
    forgotPassword,
    verifyOTP,
    resetPassword
} = require("../controllers/authController");

const authMiddleware = require("../middleware/authMiddleware");

// Signup
router.post("/register", signup);

// Login
router.post("/login", login);

// Logout
router.post("/logout", logout);

// Get logged-in user
router.get("/me", authMiddleware, getMe);

// Forgot Password - Send OTP
router.post("/forgot-password", forgotPassword);

// Verify OTP
router.post("/verify-otp", verifyOTP);

// Reset Password
router.post("/reset-password", resetPassword);

module.exports = router;