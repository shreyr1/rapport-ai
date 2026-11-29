import { z } from "zod";
import { EMPLOYEE_ROLES } from "../../shared/models/EmployeeDataSave.js";

const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,64}$/;

export const verifyRoomSchema = z.object({
    role: z.enum(EMPLOYEE_ROLES, { message: "Please select a valid role." }),
    email: z.string().trim().email("Please enter a valid email address.").toLowerCase(),
    roomCode: z
        .string()
        .trim()
        .regex(/^\d{6,8}$/, "Room code must be a 6-digit number from your email."),
});

export const memberLoginSchema = z.object({
    role: z.enum(EMPLOYEE_ROLES, { message: "Please select a valid role." }),
    email: z.string().trim().email("Please enter a valid email address.").toLowerCase(),
    roomCode: z
        .string()
        .trim()
        .regex(/^\d{6,8}$/, "Room code must be a 6-digit number from your email."),
    password: z.string().min(1, "Password is required."),
});

export const memberChangePasswordSchema = z
    .object({
        newPassword: z
            .string()
            .regex(
                passwordRegex,
                "Password must be 8+ chars with uppercase, lowercase, number, and symbol."
            ),
        confirmPassword: z.string().min(1, "Please confirm your new password."),
    })
    .refine((data) => data.newPassword === data.confirmPassword, {
        message: "Passwords do not match.",
        path: ["confirmPassword"],
    });
