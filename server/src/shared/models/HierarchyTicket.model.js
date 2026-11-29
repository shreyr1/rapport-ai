import mongoose from "mongoose";

export const TICKET_THEMES = ["lime", "sky", "amber", "pink"];
export const ASSIGNABLE_ROLES = ["Product Managers", "Tech Leads", "Developers"];

const hierarchyMemberSchema = new mongoose.Schema(
    {
        employeeId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "EmployeeDataSave",
            required: true,
        },
        role: {
            type: String,
            enum: ASSIGNABLE_ROLES,
            required: true,
        },
        reportsToId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "EmployeeDataSave",
            default: null,
        },
        assignedAt: {
            type: Date,
            default: Date.now,
        },
    },
    { _id: false }
);

const hierarchyTicketSchema = new mongoose.Schema(
    {
        organizationId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Organization",
            required: true,
            index: true,
        },
        departmentLeadId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "EmployeeDataSave",
            required: true,
        },
        title: {
            type: String,
            required: true,
            trim: true,
            minlength: 2,
            maxlength: 100,
        },
        description: {
            type: String,
            trim: true,
            maxlength: 300,
            default: "",
        },
        themeColor: {
            type: String,
            enum: TICKET_THEMES,
            default: "lime",
        },
        members: {
            type: [hierarchyMemberSchema],
            default: [],
        },
    },
    {
        timestamps: true,
        toJSON: {
            transform(_doc, ret) {
                delete ret.__v;
                return ret;
            },
        },
    }
);

// One hierarchy ticket per Department Lead within an organization
hierarchyTicketSchema.index(
    { organizationId: 1, departmentLeadId: 1 },
    { unique: true }
);

// Fast lookup to check if an employee is already assigned to any ticket
hierarchyTicketSchema.index({ organizationId: 1, "members.employeeId": 1 });

export const HierarchyTicket = mongoose.model(
    "HierarchyTicket",
    hierarchyTicketSchema
);
