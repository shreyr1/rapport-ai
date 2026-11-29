// Client-side security input validators (mirrored on the Express/Zod backend)

const EMAIL_REGEX = /^[^\s@<>]{1,64}@[^\s@<>]{1,189}\.[^\s@<>]{2,}$/;
const SAFE_COMPANY_REGEX = /^[A-Za-z0-9][A-Za-z0-9\s&.,'()\-/]{1,99}$/;
const SAFE_NAME_REGEX = /^[A-Za-z][A-Za-z\s.'-]{1,79}$/;
const SAFE_JOB_ID_REGEX = /^[A-Za-z0-9][A-Za-z0-9/_-]{1,31}$/;
const SAFE_PHONE_REGEX = /^[0-9\s-]{7,15}$/;
const SAFE_LOCATION_REGEX = /^[\p{L}\p{N}\s,.'()-]{1,80}$/u;
const NO_XSS_OR_INJECTION = /^[^<>{}$`\\;\r\n]+$/;

export const hasDangerousPayload = (value = "") => {
    const str = String(value);
    return (
        /<script|javascript:|on\w+\s*=|<\/?[a-z][\s\S]*>/i.test(str) ||
        /[\0\r\n]/.test(str)
    );
};

export const validateCompanyName = (value) => {
    const v = String(value || "").trim();
    if (v.length < 2 || v.length > 100) return "Company name must be 2–100 characters.";
    if (hasDangerousPayload(v) || !SAFE_COMPANY_REGEX.test(v)) {
        return "Company name contains invalid or unsafe characters.";
    }
    return null;
};

export const validatePersonName = (value) => {
    const v = String(value || "").trim();
    if (v.length < 2 || v.length > 80) return "Name must be 2–80 characters.";
    if (hasDangerousPayload(v) || !SAFE_NAME_REGEX.test(v)) {
        return "Name can only contain letters, spaces, dots, hyphens, or apostrophes.";
    }
    return null;
};

export const validateJobId = (value) => {
    const v = String(value || "").trim();
    if (v.length < 2 || v.length > 32) return "Job ID must be 2–32 characters.";
    if (hasDangerousPayload(v) || !SAFE_JOB_ID_REGEX.test(v)) {
        return "Job ID can only contain letters, numbers, '-', '_', or '/'.";
    }
    return null;
};

export const validateEmail = (value) => {
    const v = String(value || "").trim().toLowerCase();
    if (!v || v.length > 254 || hasDangerousPayload(v) || !EMAIL_REGEX.test(v)) {
        return "Enter a valid official company email address.";
    }
    return null;
};

export const validateStrongPassword = (value) => {
    const v = String(value || "");
    if (v.length < 8 || v.length > 128) return "Password must be 8–128 characters.";
    if (!/[a-z]/.test(v) || !/[A-Z]/.test(v)) {
        return "Password must include both uppercase and lowercase letters.";
    }
    if (!/\d/.test(v)) return "Password must include at least one number.";
    return null;
};

export const validatePhone = (value) => {
    const v = String(value || "").trim();
    if (!SAFE_PHONE_REGEX.test(v)) return "Phone number must be 7–15 digits.";
    return null;
};

export const validateLocationField = (value, label = "Location") => {
    const v = String(value || "").trim();
    if (!v || v.length > 80 || hasDangerousPayload(v) || !SAFE_LOCATION_REGEX.test(v)) {
        return `Enter a valid ${label.toLowerCase()}.`;
    }
    return null;
};

export const validateAddress = (value) => {
    const v = String(value || "").trim();
    if (v.length < 5 || v.length > 240) return "Address must be 5–240 characters.";
    if (hasDangerousPayload(v) || !NO_XSS_OR_INJECTION.test(v)) {
        return "Address contains invalid or unsafe characters.";
    }
    return null;
};
