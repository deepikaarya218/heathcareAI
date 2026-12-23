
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

// Send OTP through email
const sendOTP = async (email, otp) => {
    await transporter.sendMail({
        from: `"HealthMate" <${process.env.EMAIL_USER}>`,
        to: email,
        subject: "HealthMate - Password Reset OTP",
        html: `
            <h2>Password Reset Request</h2>
            <p>Your OTP for resetting your HealthMate password is:</p>
            <h1>${otp}</h1>
            <p>This OTP is valid for 5 minutes.</p>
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
