import { z } from "zod";

const slugify = (text = "") =>
    text
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "");

// Blocks HTML/script tags, JS URIs, SQL/NoSQL special chars, and CRLF header injection
const NO_XSS_OR_INJECTION = /^[^<>{}$`\\;\r\n]+$/;
const SAFE_NAME_REGEX = /^[A-Za-z][A-Za-z\s.'-]{1,79}$/;
const SAFE_COMPANY_REGEX = /^[A-Za-z0-9][A-Za-z0-9\s&.,'()\-/]{1,99}$/;
const SAFE_JOB_ID_REGEX = /^[A-Za-z0-9][A-Za-z0-9/_-]{1,31}$/;
const SAFE_PHONE_CODE_REGEX = /^\+[0-9-]{1,10}$/;
const SAFE_PHONE_REGEX = /^[0-9\s-]{7,15}$/;
const SAFE_LOCATION_REGEX = /^[\p{L}\p{N}\s,.'()-]{1,80}$/u;

const safeEmailField = z
    .string()
    .trim()
    .toLowerCase()
    .max(254, "Email address is too long")
    .refine((v) => !/[\r\n<>]/.test(v), "Invalid characters in email")
    .pipe(z.string().email("Enter a valid company email"));

const strongPasswordField = z
    .string()
    .min(8, "Password must be at least 8 characters long")
    .max(128, "Password must not exceed 128 characters")
    .refine((v) => /[a-z]/.test(v) && /[A-Z]/.test(v), {
        message: "Password must include both uppercase and lowercase letters",
    })
    .refine((v) => /\d/.test(v), {
        message: "Password must include at least one number",
    });

export const sendOtpSchema = z
    .object({
        companyName: z
            .string()
            .trim()
            .min(2, "Company name must be at least 2 characters")
            .max(100, "Company name must not exceed 100 characters")
            .regex(SAFE_COMPANY_REGEX, "Company name contains invalid or unsafe characters"),
        email: safeEmailField,
    })
    .strict();

export const verifyOtpSchema = z
    .object({
        email: safeEmailField,
        otp: z
            .string()
            .trim()
            .regex(/^\d{6}$/, "OTP must be a 6-digit code"),
    })
    .strict();

export const orgSignupSchema = z
    .object({
        companyName: z
            .string()
            .trim()
            .min(2, "Company name must be at least 2 characters")
            .max(100, "Company name must not exceed 100 characters")
            .regex(SAFE_COMPANY_REGEX, "Company name contains invalid or unsafe characters"),
        workspaceSlug: z
            .string()
            .trim()
            .toLowerCase()
            .max(80)
            .regex(/^[a-z0-9-]+$/, "Invalid workspace slug")
            .optional(),
        email: safeEmailField,
        verificationToken: z.string().min(10, "Email verification is required").max(1000),
        password: strongPasswordField,
        phoneCode: z
            .string()
            .trim()
            .regex(SAFE_PHONE_CODE_REGEX, "Invalid country dial code")
            .optional()
            .default("+91"),
        phone: z
            .string()
            .trim()
            .regex(SAFE_PHONE_REGEX, "Phone number must be 7 to 15 digits"),
        dashboardType: z.enum(["M1", "M2"], {
            message: "Dashboard Type must be M1 or M2",
        }),
        occupation: z.enum(
            [
                "Organisation",
                "Department Teams",
                "Project Manager",
                "Team Head",
                "Developer",
            ],
            { message: "Select a valid occupation" }
        ),
        country: z
            .string()
            .trim()
            .min(1, "Country is required")
            .max(80)
            .regex(SAFE_LOCATION_REGEX, "Invalid country name"),
        state: z
            .string()
            .trim()
            .min(1, "State is required")
            .max(80)
            .regex(SAFE_LOCATION_REGEX, "Invalid state name"),
        city: z
            .string()
            .trim()
            .min(1, "City is required")
            .max(80)
            .regex(SAFE_LOCATION_REGEX, "Invalid city name"),
        address: z
            .string()
            .trim()
            .min(5, "Company address must be at least 5 characters")
            .max(240, "Company address is too long")
            .regex(NO_XSS_OR_INJECTION, "Address contains invalid or unsafe characters"),
    })
    .strict() // Blocks Mass Assignment (rejects injected fields like role, isActive, etc.)
    .transform((data) => ({
        ...data,
        workspaceSlug: slugify(data.workspaceSlug || data.companyName),
        contactNumber: [data.phoneCode, data.phone].filter(Boolean).join(" ").trim(),
    }));

export const orgLoginSchema = z
    .object({
        name: z
            .string()
            .trim()
            .min(2, "Your full name must be at least 2 characters")
            .max(80, "Name is too long")
            .regex(SAFE_NAME_REGEX, "Name can only contain letters, spaces, dots, hyphens, or apostrophes"),
        jobId: z
            .string()
            .trim()
            .min(2, "Your Job ID must be at least 2 characters")
            .max(32, "Job ID is too long")
            .regex(SAFE_JOB_ID_REGEX, "Job ID can only contain letters, numbers, '-', '_', or '/'"),
        email: safeEmailField,
        password: z.string().min(1, "Password is required").max(128, "Password is too long"),
    })
    .strict();

export const forgotPasswordSchema = z
    .object({
        email: safeEmailField,
    })
    .strict();

export const verifyResetOtpSchema = z
    .object({
        email: safeEmailField,
        otp: z
            .string()
            .trim()
            .regex(/^\d{6}$/, "OTP must be a 6-digit code"),
    })
    .strict();

export const resetPasswordSchema = z
    .object({
        email: safeEmailField,
        resetToken: z.string().min(10, "Reset verification token is required").max(1000),
        newPassword: strongPasswordField,
    })
    .strict();
