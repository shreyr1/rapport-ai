import mongoose from "mongoose";
import { EMPLOYEE_ROLES } from "./EmployeeDataSave.js";

export const WORK_STATUSES = [
    "PENDING",
    "IN_PROGRESS",
    "COMPLETED",
    "DUE",
    "PROBLEM",
];

export const WORK_PRIORITIES = ["LOW", "MEDIUM", "HIGH", "CRITICAL"];

const workTaskSchema = new mongoose.Schema(
    {
        organizationId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Organization",
            required: true,
            index: true,
        },
        taskKey: {
            type: String,
            required: true,
            trim: true,
            uppercase: true,
        },
        ticketId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "HierarchyTicket",
            default: null,
            index: true,
        },
        department: {
            type: String,
            required: true,
            trim: true,
            maxlength: 100,
        },
        title: {
            type: String,
            required: [true, "Task title is required"],
            trim: true,
            minlength: 2,
            maxlength: 140,
        },
        description: {
            type: String,
            trim: true,
            maxlength: 1000,
            default: "",
        },
        assigneeId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "EmployeeDataSave",
            required: true,
            index: true,
        },
        assigneeRole: {
            type: String,
            enum: EMPLOYEE_ROLES,
            required: true,
        },
        // Automatically resolved from HierarchyTicket:
        // Developer -> Tech Lead, Tech Lead -> PM, PM -> Dept Head, Dept Head -> null (Org Admin)
        accountableHeadId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "EmployeeDataSave",
            default: null,
            index: true,
        },
        status: {
            type: String,
            enum: WORK_STATUSES,
            default: "PENDING",
            index: true,
        },
        priority: {
            type: String,
            enum: WORK_PRIORITIES,
            default: "MEDIUM",
        },
        dueDate: {
            type: Date,
            required: [true, "Due date is required"],
            index: true,
        },
        blockerNote: {
            type: String,
            trim: true,
            maxlength: 300,
            default: "",
        },
        completedAt: {
            type: Date,
            default: null,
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

workTaskSchema.index({ organizationId: 1, taskKey: 1 }, { unique: true });
workTaskSchema.index({ organizationId: 1, status: 1, dueDate: 1 });

export const WorkTask = mongoose.model("WorkTask", workTaskSchema);
