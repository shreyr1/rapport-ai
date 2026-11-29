import mongoose from "mongoose";

const DEPARTMENT_COLORS = [
    "bg-blue-500",
    "bg-emerald-500",
    "bg-amber-500",
    "bg-purple-500",
    "bg-sky-400",
    "bg-rose-500",
];

const departmentSchema = new mongoose.Schema(
    {
        organizationId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Organization",
            required: true,
            index: true,
        },
        name: {
            type: String,
            required: [true, "Department name is required"],
            trim: true,
            minlength: 2,
            maxlength: 80,
        },
        normalizedName: {
            type: String,
            required: true,
            lowercase: true,
            trim: true,
        },
        color: {
            type: String,
            default: () =>
                DEPARTMENT_COLORS[Math.floor(Math.random() * DEPARTMENT_COLORS.length)],
        },
    },
    { timestamps: true }
);

departmentSchema.index({ organizationId: 1, normalizedName: 1 }, { unique: true });

export const Department = mongoose.model("Department", departmentSchema);
