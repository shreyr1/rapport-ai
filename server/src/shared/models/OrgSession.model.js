import mongoose from "mongoose";

const orgSessionSchema = new mongoose.Schema(
    {
        organizationId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Organization",
            required: true,
            index: true,
        },
        refreshTokenHash: {
            type: String,
            required: true,
            unique: true,
            index: true,
        },
        familyId: {
            type: String,
            required: true,
            index: true,
        },
        isUsed: {
            type: Boolean,
            default: false,
        },
        isRevoked: {
            type: Boolean,
            default: false,
        },
        revokedReason: {
            type: String,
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
        expiresAt: {
            type: Date,
            required: true,
            index: { expireAfterSeconds: 0 }, // Auto-delete expired sessions via MongoDB TTL
        },
    },
    {
        timestamps: true,
    }
);

export const OrgSession = mongoose.model("OrgSession", orgSessionSchema);
