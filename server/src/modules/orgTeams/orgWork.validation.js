import { z } from "zod";
import {
    WORK_PRIORITIES,
    WORK_STATUSES,
} from "../../shared/models/WorkTask.model.js";

const objectIdRegex = /^[a-fA-F0-9]{24}$/;

export const createWorkTaskSchema = z.object({
    ticketId: z
        .string()
        .regex(objectIdRegex, "Invalid team ticket ID.")
        .nullable()
        .optional(),
    assigneeId: z.string().regex(objectIdRegex, "Invalid assignee ID."),
    title: z
        .string()
        .trim()
        .min(2, "Task title must be at least 2 characters.")
        .max(140, "Task title is too long."),
    description: z.string().trim().max(1000).optional().default(""),
    priority: z.enum(WORK_PRIORITIES).optional().default("MEDIUM"),
    status: z.enum(WORK_STATUSES).optional().default("PENDING"),
    dueDate: z.string().min(4, "Please choose a due date."),
    blockerNote: z.string().trim().max(300).optional().default(""),
});

export const updateWorkTaskSchema = z.object({
    title: z.string().trim().min(2).max(140).optional(),
    description: z.string().trim().max(1000).optional(),
    status: z.enum(WORK_STATUSES).optional(),
    priority: z.enum(WORK_PRIORITIES).optional(),
    dueDate: z.string().min(4).optional(),
    blockerNote: z.string().trim().max(300).optional(),
    assigneeId: z.string().regex(objectIdRegex, "Invalid assignee ID.").optional(),
});
