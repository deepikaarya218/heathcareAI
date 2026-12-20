const User = require("../models/User");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const createToken = (userId) => {
    return jwt.sign(
        { id: userId },
        process.env.JWT_SECRET,
        { expiresIn: process.env.JWT_EXPIRES_IN || "7d" }
    );
};

const cookieOptions = {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 7 * 24 * 60 * 60 * 1000
};

// SIGNUP
exports.signup = async (req, res) => {
    try {
        const {
            name,
            email,
            phone,
            dob,
            password,
            confirmPassword,
            role,
            terms
        } = req.body;

        if (
            !name || !email || !phone || !dob ||
            !password || !confirmPassword || !role
        ) {
            return res.status(400).json({
                success: false,
                message: "All fields are required"
            });
        }

        if (!["patient", "doctor"].includes(role)) {
            return res.status(400).json({
                success: false,
                message: "Invalid account type"
            });
        }

        if (terms !== true) {
            return res.status(400).json({
                success: false,
                message: "Please accept the Terms and Privacy Policy"
            });
        }

        const cleanName = name.trim();
        const cleanEmail = email.trim().toLowerCase();
        const cleanPhone = phone.replace(/\D/g, "");

        if (cleanName.length < 2 || cleanName.length > 80) {
            return res.status(400).json({
                success: false,
                message: "Enter a valid full name"
            });
        }

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
            return res.status(400).json({
                success: false,
                message: "Enter a valid email address"
            });
        }

        if (!/^[6-9]\d{9}$/.test(cleanPhone)) {
            return res.status(400).json({
                success: false,
                message: "Enter a valid 10-digit Indian mobile number"
            });
        }

        const birthDate = new Date(dob);

        if (
            Number.isNaN(birthDate.getTime()) ||
            birthDate.toISOString().slice(0, 10) !== dob ||
            birthDate > new Date()
        ) {
            return res.status(400).json({
                success: false,
                message: "Enter a valid date of birth"
            });
        }

        if (password !== confirmPassword) {
            return res.status(400).json({
                success: false,
                message: "Passwords do not match"
            });
        }

        if (
            password.length < 8 ||
            !/[A-Za-z]/.test(password) ||
            !/[0-9]/.test(password) ||
            !/[^A-Za-z0-9]/.test(password)
        ) {
            return res.status(400).json({
                success: false,
                message: "Password must contain 8+ characters, letters, numbers and symbols"
            });
        }

        const existingUser = await User.findOne({
            $or: [
                { email: cleanEmail },
                { phone: cleanPhone }
            ]
        });

        if (existingUser) {
            return res.status(409).json({
                success: false,
                message: existingUser.email === cleanEmail
                    ? "Email already registered"
                    : "Mobile number already registered"
            });
        }

        const hashedPassword = await bcrypt.hash(password, 12);

        const user = await User.create({
            name: cleanName,
            email: cleanEmail,
            phone: cleanPhone,
            dob: birthDate,
            password: hashedPassword,
            role,
            termsAccepted: true,
            doctorVerificationStatus:
                role === "doctor" ? "pending" : "not_applicable"
        });

        const token = createToken(user._id);

        res.cookie("token", token, cookieOptions);

        return res.status(201).json({
            success: true,
            message: role === "doctor"
                ? "Account created. Doctor verification is pending."
                : "Patient account created successfully",
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role,
                doctorVerificationStatus: user.doctorVerificationStatus
            }
        });

    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: "Email or mobile number already registered"
            });
        }

        console.error("Signup error:", error);

        return res.status(500).json({
            success: false,
            message: "Server error during signup"
        });
    }
};


// LOGIN
exports.login = async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({
                success: false,
                message: "Email and password are required"
            });
        }

        const user = await User.findOne({
            email: email.trim().toLowerCase()
        }).select("+password");

        if (!user) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password"
            });
        }

        const isMatch = await bcrypt.compare(password, user.password);

        if (!isMatch) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password"
            });
        }

        const token = createToken(user._id);

        res.cookie("token", token, cookieOptions);

        return res.status(200).json({
            success: true,
            message: "Login successful",
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role,
                doctorVerificationStatus: user.doctorVerificationStatus
            }
        });

    } catch (error) {
        console.error("Login error:", error);

        return res.status(500).json({
            success: false,
            message: "Server error during login"
        });
    }
};


// LOGOUT
exports.logout = (req, res) => {
    res.clearCookie("token", {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax"
    });

    return res.status(200).json({
        success: true,
        message: "Logged out successfully"
    });
};


// GET LOGGED-IN USER
exports.getMe = async (req, res) => {
    return res.status(200).json({
        success: true,
        user: {
            id: req.user._id,
            name: req.user.name,
            email: req.user.email,
            phone: req.user.phone,
            role: req.user.role,
            doctorVerificationStatus: req.user.doctorVerificationStatus
        }
    });
};