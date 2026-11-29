import { z } from "zod";
import { TICKET_THEMES } from "../../shared/models/HierarchyTicket.model.js";

const objectIdRegex = /^[a-fA-F0-9]{24}$/;

export const createHierarchyTicketSchema = z.object({
    departmentLeadId: z
        .string()
        .regex(objectIdRegex, "Invalid Department Lead ID."),
    title: z.string().trim().min(2).max(100).optional(),
    description: z.string().trim().max(300).optional(),
    themeColor: z.enum(TICKET_THEMES).optional(),
});

export const updateHierarchyTicketSchema = z.object({
    title: z.string().trim().min(2).max(100).optional(),
    description: z.string().trim().max(300).optional(),
    themeColor: z.enum(TICKET_THEMES).optional(),
});

export const assignHierarchyMemberSchema = z.object({
    employeeId: z.string().regex(objectIdRegex, "Invalid employee ID."),
    reportsToId: z
        .string()
        .regex(objectIdRegex, "Invalid manager ID.")
        .nullable()
        .optional(),
});

export const reparentHierarchyMemberSchema = z.object({
    employeeId: z.string().regex(objectIdRegex, "Invalid employee ID."),
    reportsToId: z.string().regex(objectIdRegex, "Invalid manager ID."),
});
