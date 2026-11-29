const DANGEROUS_KEYS = new Set(["__proto__", "constructor", "prototype"]);

/**
 * Strips null bytes and non-printable control characters from strings
 * (keeps standard tabs/spaces; blocks CRLF injection in single-line fields).
 */
const cleanString = (value) => {
    if (typeof value !== "string") return value;
    return value
        .replace(/\0/g, "") // Null-byte injection
        .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "");
};

/**
 * Recursively sanitizes objects/arrays against:
 * - MongoDB NoSQL Injection (keys starting with '$' or containing '.')
 * - Prototype Pollution ('__proto__', 'constructor', 'prototype')
 * - Null bytes & control characters
 */
const sanitizeValue = (input, depth = 0) => {
    if (depth > 10) return null; // Prevent deeply nested DoS payloads

    if (typeof input === "string") {
        return cleanString(input);
    }

    if (Array.isArray(input)) {
        return input.map((item) => sanitizeValue(item, depth + 1));
    }

    if (input !== null && typeof input === "object") {
        const cleanObj = {};
        for (const [key, val] of Object.entries(input)) {
            if (
                DANGEROUS_KEYS.has(key) ||
                key.startsWith("$") ||
                key.includes(".")
            ) {
                continue;
            }
            cleanObj[key] = sanitizeValue(val, depth + 1);
        }
        return cleanObj;
    }

    return input;
};

export const sanitizeInputs = (req, _res, next) => {
    if (req.body && typeof req.body === "object") {
        req.body = sanitizeValue(req.body);
    }
    if (req.params && typeof req.params === "object") {
        for (const key of Object.keys(req.params)) {
            req.params[key] = sanitizeValue(req.params[key]);
        }
    }
    // Express 5 req.query is a getter; sanitize values in place if present
    if (req.query && typeof req.query === "object") {
        for (const key of Object.keys(req.query)) {
            if (DANGEROUS_KEYS.has(key) || key.startsWith("$") || key.includes(".")) {
                delete req.query[key];
            } else {
                req.query[key] = sanitizeValue(req.query[key]);
            }
        }
    }
    next();
};
