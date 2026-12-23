const nodemailer = require("nodemailer");
const crypto = require("crypto");

const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS
    }
});

// Generate 6-digit OTP
const generateOTP = () => {
    return crypto.randomInt(100000, 1000000).toString();
};

// Send OTP for signup or password reset
const sendOTP = async (email, otp, purpose = "password-reset") => {
    const isSignup = purpose === "signup";

    await transporter.sendMail({
        from: `"HealthMate" <${process.env.EMAIL_USER}>`,
        to: email,

        subject: isSignup
            ? "HealthMate - Verify Your Email"
            : "HealthMate - Password Reset OTP",

        html: `
            <h2>
                ${isSignup ? "Email Verification" : "Password Reset Request"}
            </h2>

            <p>
                ${isSignup
                    ? "Your signup verification OTP is:"
                    : "Your password reset OTP is:"}
            </p>

            <h1>${otp}</h1>

            <p>This OTP is valid for 5 minutes.</p>
            <p>Please do not share this OTP with anyone.</p>
            <p>If you did not request this, please ignore this email.</p>
        `
    });
};

// Hash OTP before saving in database
const hashOTP = (otp) => {
    return crypto.createHash("sha256").update(otp).digest("hex");
};

module.exports = {
    generateOTP,
    sendOTP,
    hashOTP
};