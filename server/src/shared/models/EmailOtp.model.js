import mongoose from "mongoose";

const emailOtpSchema = new mongoose.Schema(
    {
        email: {
            type: String,
            required: true,
            lowercase: true,
            trim: true,
            index: true,
        },
        companyName: {
            type: String,
            required: true,
            trim: true,
        },
        purpose: {
            type: String,
            enum: ["SIGNUP", "PASSWORD_RESET"],
            default: "SIGNUP",
            index: true,
        },
        otpHash: {
            type: String,
            required: true,
        },
        attempts: {
            type: Number,
            default: 0,
        },
        expiresAt: {
            type: Date,
            required: true,
            index: { expireAfterSeconds: 0 }, // Auto-delete expired OTPs
        },
    },
    { timestamps: true }
);

export const EmailOtp = mongoose.model("EmailOtp", emailOtpSchema);
