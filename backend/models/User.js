
const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: true,
            trim: true,
            minlength: 2,
            maxlength: 80
        },

        email: {
            type: String,
            required: true,
            unique: true,
            lowercase: true,
            trim: true
        },

        phone: {
            type: String,
            required: true,
            unique: true,
            trim: true
        },

        dob: {
            type: Date,
            required: true
        },

        password: {
            type: String,
            required: true,
            select: false
        },

        role: {
            type: String,
            enum: ["patient", "doctor"],
            required: true
        },

        doctorVerificationStatus: {
            type: String,
            enum: ["not_applicable", "pending", "verified", "rejected"],
            default: "not_applicable"
        },

        termsAccepted: {
            type: Boolean,
            required: true,
            validate: {
                validator: value => value === true,
                message: "Terms must be accepted"
            }
        },

        resetOTP: {
            type: String,
            default: null
        },

        otpExpiry: {
            type: Date,
            default: null
        }, 
        emailVerified: {
            type: Boolean
        },

        signupOTP: {
            type: String,
            default: null
        },

        signupOTPExpiry: {
            type: Date,
            default: null
        },
    },
    {
        timestamps: true
    }
);

module.exports = mongoose.model("User", userSchema);
