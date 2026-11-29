import mongoose from "mongoose";
import bcrypt from "bcryptjs";

export const EMPLOYEE_ROLES = [
    "Department Leads",
    "Product Managers",
    "Tech Leads",
    "Developers",
];

const employeeDataSaveSchema = new mongoose.Schema(
    {
        organizationId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Organization",
            required: true,
            index: true,
        },
        departmentId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Department",
            default: null,
            index: true,
        },
        department: {
            type: String,
            required: [true, "Department is required"],
            trim: true,
            maxlength: 80,
        },
        role: {
            type: String,
            enum: EMPLOYEE_ROLES,
            required: [true, "Role is required"],
            index: true,
        },
        name: {
            type: String,
            required: [true, "Employee name is required"],
            trim: true,
            minlength: 2,
            maxlength: 80,
        },
        jobId: {
            type: String,
            required: [true, "Job ID is required"],
            trim: true,
            maxlength: 32,
        },
        personalEmail: {
            type: String,
            required: [true, "Personal email is required"],
            lowercase: true,
            trim: true,
            index: true,
        },
        workEmail: {
            type: String,
            required: [true, "Work email is required"],
            unique: true,
            lowercase: true,
            trim: true,
            index: true,
        },
        password: {
            type: String,
            required: [true, "Password is required"],
            minlength: 8,
            select: false,
        },
        roomPasswordHash: {
            type: String,
            required: [true, "Unique room password is required"],
            unique: true,
            index: true,
            select: false,
        },
        mustChangePassword: {
            type: Boolean,
            default: true,
        },
        inviteStatus: {
            type: String,
            enum: ["QUEUED", "SENT", "FAILED", "ACCEPTED"],
            default: "QUEUED",
            index: true,
        },
        inviteError: {
            type: String,
            default: null,
        },
        lastEmailSentAt: {
            type: Date,
            default: null,
        },
        isActive: {
            type: Boolean,
            default: true,
        },
    },
    {
        timestamps: true,
        toJSON: {
            transform(_doc, ret) {
                delete ret.password;
                delete ret.roomPasswordHash;
                delete ret.__v;
                return ret;
            },
        },
    }
);

employeeDataSaveSchema.index({ organizationId: 1, jobId: 1 }, { unique: true });

employeeDataSaveSchema.pre("save", async function (next) {
    if (!this.isModified("password")) return next();
    const salt = await bcrypt.genSalt(12);
    this.password = await bcrypt.hash(this.password, salt);
    next();
});

employeeDataSaveSchema.methods.comparePassword = async function (candidatePassword) {
    return bcrypt.compare(candidatePassword, this.password);
};

export const EmployeeDataSave = mongoose.model(
    "EmployeeDataSave",
    employeeDataSaveSchema
);
