const User = require("../models/User");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { OAuth2Client } = require("google-auth-library");
const googleClient = new OAuth2Client();
const {
    generateOTP,
    sendOTP,
    hashOTP
} = require("../services/otpService");

// Generate JWT
const createToken = (userId) => {
    return jwt.sign(
        { id: userId },
        process.env.JWT_SECRET,
        { expiresIn: process.env.JWT_EXPIRES_IN || "7d" }
    );
};

// Cookie options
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
            name, email, phone, dob,
            password, confirmPassword, role, terms
        } = req.body;

        if (!name || !email || !phone || !dob ||
            !password || !confirmPassword || !role) {
            return res.status(400).json({
                message: "All fields are required"
            });
        }

        if (!["patient", "doctor"].includes(role)) {
            return res.status(400).json({ message: "Invalid role" });
        }

        if (terms !== true) {
            return res.status(400).json({
                message: "Please accept terms and conditions"
            });
        }

        const cleanName = name.trim();
        const cleanEmail = email.trim().toLowerCase();
        const cleanPhone = phone.trim();

        if (cleanName.length < 2 || cleanName.length > 80) {
            return res.status(400).json({
                message: "Name must be between 2 and 80 characters"
            });
        }

        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        if (!emailRegex.test(cleanEmail)) {
            return res.status(400).json({
                message: "Invalid email address"
            });
        }

        if (!/^[6-9]\d{9}$/.test(cleanPhone)) {
            return res.status(400).json({
                message: "Enter a valid 10-digit phone number"
            });
        }

        const birthDate = new Date(dob);

        if (isNaN(birthDate.getTime()) || birthDate > new Date()) {
            return res.status(400).json({
                message: "Enter a valid date of birth"
            });
        }

        if (password !== confirmPassword) {
            return res.status(400).json({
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
                message: "Password must contain 8 characters, a letter, a number and a special character"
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
                message: "Email or phone number already registered"
            });
        }

        const hashedPassword = await bcrypt.hash(password, 12);
        const otp = generateOTP();
        const user = await User.create({
            name: cleanName,
            email: cleanEmail,
            phone: cleanPhone,
            dob: birthDate,
            password: hashedPassword,
            role,
            termsAccepted: true,
            doctorVerificationStatus:
                role === "doctor" ? "pending" : "not_applicable",
             emailVerified: false,
            signupOTP: hashOTP(otp),
            signupOTPExpiry: new Date(Date.now() + 5 * 60 * 1000)
        });

        try {
            await sendOTP(user.email, otp, "signup");
        } catch (emailError) {
            await User.findByIdAndDelete(user._id);

            console.error("Signup OTP Error:", emailError);

            return res.status(500).json({
                success: false,
                message: "Unable to send verification OTP"
            });
        }

        return res.status(201).json({
            success: true,
            message: "OTP sent. Please verify your email.",
            email: user.email
        });

    //     const token = createToken(user._id);

    //     res.cookie("token", token, cookieOptions);

    //     return res.status(201).json({
    //         success: true,
    //         message: "Registration successful",
    //         token,
    //         user: {
    //             id: user._id,
    //             name: user.name,
    //             email: user.email,
    //             phone: user.phone,
    //             role: user.role
    //         }
    //     });

    } catch (error) {
        console.error("Signup Error:", error);

        return res.status(500).json({
            message: "Server error during registration"
        });
    }
};


// VERIFY SIGNUP OTP
exports.verifySignupOTP = async (req, res) => {
    try {
        const { email, otp } = req.body;

        const cleanEmail = typeof email === "string"
            ? email.trim().toLowerCase()
            : "";

        const cleanOTP = String(otp || "").trim();

        if (!cleanEmail || !cleanOTP) {
            return res.status(400).json({
                message: "Email and OTP are required"
            });
        }

        const user = await User.findOne({
            email: cleanEmail
        });

        if (!user) {
            return res.status(404).json({
                message: "User not found"
            });
        }

        if (user.emailVerified === true) {
            return res.status(400).json({
                message: "Email already verified"
            });
        }

        if (!user.signupOTP || !user.signupOTPExpiry) {
            return res.status(400).json({
                message: "Invalid or expired OTP"
            });
        }

        if (user.signupOTPExpiry < new Date()) {
            user.signupOTP = null;
            user.signupOTPExpiry = null;

            await user.save();

            return res.status(400).json({
                message: "OTP has expired"
            });
        }

        if (hashOTP(cleanOTP) !== user.signupOTP) {
            return res.status(400).json({
                message: "Invalid OTP"
            });
        }

        // Verify email
        user.emailVerified = true;
        user.signupOTP = null;
        user.signupOTPExpiry = null;

        await user.save();

        // Generate login token only after verification
        const token = createToken(user._id);

        res.cookie("token", token, cookieOptions);

        return res.status(200).json({
            success: true,
            message: "Email verified. Registration successful",

            token,

            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                phone: user.phone,
                role: user.role
            }
        });

    } catch (error) {
        console.error("Signup OTP Verification Error:", error);

        return res.status(500).json({
            message: "Server error while verifying signup OTP"
        });
    }
};

// LOGIN
exports.login = async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({
                message: "Email and password are required"
            });
        }

        const user = await User.findOne({
            email: email.trim().toLowerCase()
        }).select("+password");

        if (!user) {
            return res.status(401).json({
                message: "Invalid email or password"
            });
        }

        const isMatch = await bcrypt.compare(password, user.password);

        if (!isMatch) {
            return res.status(401).json({
                message: "Invalid email or password"
            });
        }

        const token = createToken(user._id);

        res.cookie("token", token, cookieOptions);

        return res.status(200).json({
            success: true,
            message: "Login successful",
            token,
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                phone: user.phone,
                role: user.role
            }
        });

    } catch (error) {
        console.error("Login Error:", error);

        return res.status(500).json({
            message: "Server error during login"
        });
    }
};
// GOOGLE LOGIN
exports.googleLogin = async (req, res) => {
    try {
        const { credential } = req.body;

        if (!credential) {
            return res.status(400).json({
                success: false,
                message: "Google credential is required"
            });
        }

        if (!process.env.GOOGLE_CLIENT_ID) {
            return res.status(500).json({
                success: false,
                message: "Google login is not configured"
            });
        }

        // Verify Google ID token
        const ticket = await googleClient.verifyIdToken({
            idToken: credential,
            audience: process.env.GOOGLE_CLIENT_ID
        });

        const payload = ticket.getPayload();

        if (
            !payload ||
            !payload.email ||
            payload.email_verified !== true
        ) {
            return res.status(401).json({
                success: false,
                message: "Google email verification failed"
            });
        }

        const email = payload.email.toLowerCase();

        // Allow verified Gmail or Google Workspace accounts
        const trustedGoogleEmail =
            email.endsWith("@gmail.com") ||
            email.endsWith("@googlemail.com") ||
            Boolean(payload.hd);

        if (!trustedGoogleEmail) {
            return res.status(403).json({
                success: false,
                message: "Please use a verified Gmail or Google Workspace account"
            });
        }

        // Find existing HealthMate user
        const user = await User.findOne({ email });

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "No HealthMate account found. Please sign up first."
            });
        }

        // Google has verified the user's email
        if (user.emailVerified !== true) {
            user.emailVerified = true;
            user.signupOTP = null;
            user.signupOTPExpiry = null;

            await user.save();
        }

        // Generate HealthMate JWT
        const token = createToken(user._id);

        res.cookie("token", token, cookieOptions);

        return res.status(200).json({
            success: true,
            message: "Google login successful",
            token,
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                phone: user.phone,
                role: user.role
            }
        });

    } catch (error) {
        console.error("Google Login Error:", error);

        return res.status(401).json({
            success: false,
            message: "Google authentication failed"
        });
    }
};
// LOGOUT
exports.logout = (req, res) => {
    res.clearCookie("token", cookieOptions);

    return res.status(200).json({
        success: true,
        message: "Logged out successfully"
    });
};

// GET LOGGED-IN USER
exports.getMe = async (req, res) => {
    try {
        const user = await User.findById(req.user.id);

        if (!user) {
            return res.status(404).json({
                message: "User not found"
            });
        }

        return res.status(200).json({
            success: true,
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                phone: user.phone,
                role: user.role,
                doctorVerificationStatus: user.doctorVerificationStatus
            }
        });

    } catch (error) {
        console.error("Get User Error:", error);

        return res.status(500).json({
            message: "Server error"
        });
    }
};

// FORGOT PASSWORD
exports.forgotPassword = async (req, res) => {
    try {
        const { email } = req.body;

        if (!email) {
            return res.status(400).json({
                message: "Email is required"
            });
        }

        const user = await User.findOne({
            email: email.trim().toLowerCase()
        });

        if (!user) {
            return res.status(200).json({
                message: "If this email is registered, an OTP will be sent"
            });
        }

        const otp = generateOTP();

        user.resetOTP = hashOTP(otp);
        user.otpExpiry = new Date(Date.now() + 5 * 60 * 1000);

        await user.save();

        try {
            await sendOTP(user.email, otp);
        } catch (emailError) {
            user.resetOTP = null;
            user.otpExpiry = null;
            await user.save();
            throw emailError;
        }

        return res.status(200).json({
            success: true,
            message: "OTP sent to your email"
        });

    } catch (error) {
        console.error("Forgot Password Error:", error);

        return res.status(500).json({
            message: "Unable to send OTP"
        });
    }
};

// VERIFY OTP
exports.verifyOTP = async (req, res) => {
    try {
        const { email, otp } = req.body;

        if (!email || !otp) {
            return res.status(400).json({
                message: "Email and OTP are required"
            });
        }

        const user = await User.findOne({
            email: email.trim().toLowerCase()
        });

        if (!user || !user.resetOTP || !user.otpExpiry) {
            return res.status(400).json({
                message: "Invalid or expired OTP"
            });
        }

        if (user.otpExpiry < new Date()) {
            user.resetOTP = null;
            user.otpExpiry = null;
            await user.save();

            return res.status(400).json({
                message: "OTP has expired"
            });
        }

        if (hashOTP(otp) !== user.resetOTP) {
            return res.status(400).json({
                message: "Invalid OTP"
            });
        }

        user.resetOTP = null;
        user.otpExpiry = null;
        await user.save();

        const resetToken = jwt.sign(
            {
                id: user._id,
                purpose: "password-reset"
            },
            process.env.JWT_SECRET,
            { expiresIn: "10m" }
        );

        return res.status(200).json({
            success: true,
            message: "OTP verified successfully",
            resetToken
        });

    } catch (error) {
        console.error("Verify OTP Error:", error);

        return res.status(500).json({
            message: "Server error while verifying OTP"
        });
    }
};

// RESET PASSWORD
exports.resetPassword = async (req, res) => {
    try {
        const {
            resetToken,
            newPassword,
            confirmPassword
        } = req.body;

        if (!resetToken || !newPassword || !confirmPassword) {
            return res.status(400).json({
                message: "All fields are required"
            });
        }

        if (newPassword !== confirmPassword) {
            return res.status(400).json({
                message: "Passwords do not match"
            });
        }

        if (
            newPassword.length < 8 ||
            !/[A-Za-z]/.test(newPassword) ||
            !/[0-9]/.test(newPassword) ||
            !/[^A-Za-z0-9]/.test(newPassword)
        ) {
            return res.status(400).json({
                message: "Password must contain 8 characters, a letter, a number and a special character"
            });
        }

        const decoded = jwt.verify(
            resetToken,
            process.env.JWT_SECRET
        );

        if (decoded.purpose !== "password-reset") {
            return res.status(401).json({
                message: "Invalid reset token"
            });
        }

        const user = await User.findById(decoded.id);

        if (!user) {
            return res.status(404).json({
                message: "User not found"
            });
        }

        user.password = await bcrypt.hash(newPassword, 12);

        await user.save();

        return res.status(200).json({
            success: true,
            message: "Password reset successful"
        });

    } catch (error) {
        console.error("Reset Password Error:", error);

        return res.status(400).json({
            message: "Invalid or expired reset token"
        });
    }
};

// Backward compatibility
exports.registerUser = exports.signup;
exports.loginUser = exports.login;