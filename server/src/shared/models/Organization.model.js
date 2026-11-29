import mongoose from "mongoose";
import bcrypt from "bcryptjs";

const organizationSchema = new mongoose.Schema(
    {
        companyName: {
            type: String,
            required: [true, "Company name is required"],
            trim: true,
            minlength: 2,
            maxlength: 120,
        },
        workspaceSlug: {
            type: String,
            required: [true, "Workspace slug is required"],
            unique: true,
            lowercase: true,
            trim: true,
            index: true,
        },
        email: {
            type: String,
            required: [true, "Official company email is required"],
            unique: true,
            lowercase: true,
            trim: true,
            index: true,
        },
        isEmailVerified: {
            type: Boolean,
            default: false,
        },
        password: {
            type: String,
            required: [true, "Password is required"],
            minlength: 8,
            select: false,
        },
        phoneCode: {
            type: String,
            trim: true,
            default: "",
        },
        phone: {
            type: String,
            trim: true,
            default: "",
        },
        contactNumber: {
            type: String,
            trim: true,
            default: "",
        },
        dashboardType: {
            type: String,
            enum: ["M1", "M2"],
            default: "M1",
        },
        occupation: {
            type: String,
            enum: [
                "Organisation",
                "Department Teams",
                "Project Manager",
                "Team Head",
                "Developer",
            ],
            default: "Organisation",
        },
        country: {
            type: String,
            trim: true,
            default: "",
        },
        state: {
            type: String,
            trim: true,
            default: "",
        },
        city: {
            type: String,
            trim: true,
            default: "",
        },
        address: {
            type: String,
            trim: true,
            default: "",
        },
        role: {
            type: String,
            enum: ["ORG_ADMIN"],
            default: "ORG_ADMIN",
            immutable: true,
        },
        isActive: {
            type: Boolean,
            default: true,
        },
        lastLoginAt: {
            type: Date,
            default: null,
        },
    },
    {
        timestamps: true,
        toJSON: {
            transform(_doc, ret) {
                delete ret.password;
                delete ret.__v;
                return ret;
            },
        },
    }
);

organizationSchema.pre("save", async function (next) {
    if (!this.isModified("password")) return next();
    const salt = await bcrypt.genSalt(12);
    this.password = await bcrypt.hash(this.password, salt);
    next();
});

organizationSchema.methods.comparePassword = async function (candidatePassword) {
    return bcrypt.compare(candidatePassword, this.password);
};

export const Organization = mongoose.model("Organization", organizationSchema);
