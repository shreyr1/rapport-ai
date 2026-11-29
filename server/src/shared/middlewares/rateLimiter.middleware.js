import rateLimit from "express-rate-limit";

export const authRateLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 15, // Max 15 login/signup attempts per IP per 15 mins
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        success: false,
        code: "RATE_LIMITED",
        message: "Too many authentication attempts. Please try again in 15 minutes.",
    },
});

export const refreshRateLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 60,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        success: false,
        code: "RATE_LIMITED",
        message: "Too many token refresh requests. Please try again shortly.",
    },
});

export const bulkUploadRateLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 10, // Max 10 bulk CSV uploads per IP per 15 mins
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        success: false,
        code: "UPLOAD_RATE_LIMITED",
        message: "Too many bulk CSV uploads. Please wait a few minutes before uploading again.",
    },
});
