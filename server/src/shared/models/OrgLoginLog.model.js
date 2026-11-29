import mongoose from "mongoose";

const orgLoginLogSchema = new mongoose.Schema(
    {
        organizationId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Organization",
            default: null,
            index: true,
        },
        email: {
            type: String,
            required: true,
            lowercase: true,
            trim: true,
            index: true,
        },
        loggedInByName: {
            type: String,
            required: [true, "Name is required for login audit log"],
            trim: true,
        },
        jobId: {
            type: String,
            required: [true, "Job ID is required for login audit log"],
            trim: true,
            index: true,
        },
        status: {
            type: String,
            enum: ["SUCCESS", "FAILED"],
            required: true,
            index: true,
        },
        failureReason: {
            type: String,
            default: null,
        },
        sessionId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "OrgSession",
            default: null,
        },
        ipAddress: {
            type: String,
            default: "",
        },
        userAgent: {
            type: String,
            default: "",
        },
        loggedInAt: {
            type: Date,
            default: Date.now,
            index: true,
        },
    },
    { timestamps: true }
);

export const OrgLoginLog = mongoose.model("OrgLoginLog", orgLoginLogSchema);
