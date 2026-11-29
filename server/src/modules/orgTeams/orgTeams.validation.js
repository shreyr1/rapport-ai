import { z } from "zod";
import { EMPLOYEE_ROLES } from "../../shared/models/EmployeeDataSave.js";
import { isFormulaInjectionRisk } from "../../shared/utils/csvSecurity.js";

const SAFE_NAME_REGEX = /^[A-Za-z][A-Za-z\s.'-]{1,79}$/;
const SAFE_JOB_ID_REGEX = /^[A-Za-z0-9][A-Za-z0-9/_-]{1,31}$/;
const SAFE_DEPT_REGEX = /^[A-Za-z0-9][A-Za-z0-9\s&.,'()\-/]{1,79}$/;

const noFormula = (label) => (val) => {
    if (isFormulaInjectionRisk(val)) return false;
    return Boolean(label);
};

const safeEmailField = z
    .string()
    .trim()
    .toLowerCase()
    .max(254, "Email address is too long")
    .refine((v) => !/[\r\n<>]/.test(v), "Invalid characters in email")
    .refine(noFormula("email"), "Email cannot start with a formula character")
    .pipe(z.string().email("Enter a valid email address"));

const memberRowSchema = z
    .object({
        name: z
            .string()
            .trim()
            .min(2, "Name must be at least 2 characters")
            .max(80, "Name is too long")
            .regex(SAFE_NAME_REGEX, "Name contains invalid characters"),
        personalEmail: safeEmailField,
        workEmail: safeEmailField.optional().or(z.literal("")),
        jobId: z
            .string()
            .trim()
            .min(2, "Job ID must be at least 2 characters")
            .max(32, "Job ID is too long")
            .regex(SAFE_JOB_ID_REGEX, "Job ID can only contain letters, numbers, '-', '_', or '/'"),
        department: z
            .string()
            .trim()
            .min(2, "Department must be at least 2 characters")
            .max(80, "Department name is too long")
            .regex(SAFE_DEPT_REGEX, "Department contains invalid characters"),
    })
    .strict();

export const createSingleMemberSchema = memberRowSchema
    .extend({
        role: z.enum(EMPLOYEE_ROLES, {
            message: "Select a valid role",
        }),
        password: z
            .string()
            .min(8, "Password must be at least 8 characters")
            .max(128, "Password is too long")
            .optional()
            .or(z.literal("")),
    })
    .strict();

const csvMemberRowSchema = z
    .object({
        name: z
            .string()
            .trim()
            .min(2, "Name must be at least 2 characters")
            .max(80, "Name is too long")
            .refine(noFormula("name"), "Formula characters (=, +, -, @) are not allowed in Name")
            .regex(SAFE_NAME_REGEX, "Name contains invalid characters"),
        personalEmail: safeEmailField,
        workEmail: safeEmailField,
        password: z
            .string()
            .min(8, "Password must be at least 8 characters")
            .max(128, "Password is too long")
            .refine(noFormula("password"), "Password cannot start with a spreadsheet formula character"),
        jobId: z
            .string()
            .trim()
            .min(2, "Job ID must be at least 2 characters")
            .max(32, "Job ID is too long")
            .refine(noFormula("jobId"), "Formula characters (=, +, -, @) are not allowed in Job ID")
            .regex(SAFE_JOB_ID_REGEX, "Job ID can only contain letters, numbers, '-', '_', or '/'"),
        department: z
            .string()
            .trim()
            .min(2, "Department must be at least 2 characters")
            .max(80, "Department name is too long")
            .refine(noFormula("department"), "Formula characters (=, +, -, @) are not allowed in Department")
            .regex(SAFE_DEPT_REGEX, "Department contains invalid characters"),
    })
    .strict();

export const bulkCsvMembersSchema = z
    .object({
        role: z.enum(EMPLOYEE_ROLES, {
            message: "Select a valid role",
        }),
        fileName: z.string().trim().max(180).optional().default("upload.csv"),
        fileChecksum: z
            .string()
            .trim()
            .regex(/^[a-f0-9]{64}$/i, "Invalid SHA-256 file checksum")
            .optional(),
        rows: z
            .array(csvMemberRowSchema)
            .min(1, "CSV must contain at least 1 valid member row")
            .max(500, "Maximum 500 rows per CSV upload"),
    })
    .strict();
