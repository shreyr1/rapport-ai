import mongoose from "mongoose";

const csvImportAuditSchema = new mongoose.Schema(
    {
        organizationId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Organization",
            required: true,
            index: true,
        },
        fileName: {
            type: String,
            trim: true,
            default: "upload.csv",
            maxlength: 180,
        },
        fileChecksum: {
            type: String,
            trim: true,
            default: "",
            index: true,
        },
        role: {
            type: String,
            required: true,
        },
        totalRows: {
            type: Number,
            default: 0,
        },
        createdCount: {
            type: Number,
            default: 0,
        },
        skippedCount: {
            type: Number,
            default: 0,
        },
        ipAddress: {
            type: String,
            default: "",
        },
        status: {
            type: String,
            enum: ["COMPLETED", "PARTIAL", "EMPTY"],
            default: "COMPLETED",
        },
    },
    { timestamps: true }
);

csvImportAuditSchema.index({ organizationId: 1, fileChecksum: 1, createdAt: -1 });

export const CsvImportAudit = mongoose.model("CsvImportAudit", csvImportAuditSchema);
