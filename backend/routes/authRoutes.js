const express = require("express");
const router = express.Router();

const {
    signup,
    verifySignupOTP,
    login,
    logout,
    getMe,
    forgotPassword,
    verifyOTP,
    resetPassword
} = require("../controllers/authController");

const authMiddleware = require("../middleware/authMiddleware");

// Signup
router.post("/signup", signup);
router.post("/verify-signup-otp", verifySignupOTP);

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