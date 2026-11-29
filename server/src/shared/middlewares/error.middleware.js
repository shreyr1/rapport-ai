import { AppError } from "../utils/AppError.js";

export const notFoundHandler = (_req, _res, next) => {
    next(new AppError("The requested action could not be found.", 404, { code: "NOT_FOUND" }));
};

export const globalErrorHandler = (err, _req, res, _next) => {
    let statusCode = err.statusCode || 500;
    let message = err.message || "Something went wrong on our end. Please try again in a moment.";
    let field = err.field || null;
    let code = err.code || "INTERNAL_ERROR";

    // MongoDB Duplicate Key Error
    if (err.code === 11000) {
        statusCode = 409;
        code = "DUPLICATE_ENTRY";
        const dupField = Object.keys(err.keyValue || {})[0];
        field = dupField || null;
        message =
            dupField === "email"
                ? "An organisation with this email already exists."
                : dupField === "workspaceSlug"
                ? "This company name is already registered. Please try another."
                : "This information is already in use. Please try a different value.";
    }

    // Invalid database ID
    if (err.name === "CastError") {
        statusCode = 400;
        code = "INVALID_ID";
        message = "The information provided appears to be invalid. Please try again.";
    }

    // JWT token errors
    if (err.name === "JsonWebTokenError" || err.name === "TokenExpiredError") {
        statusCode = 401;
        code = err.name === "TokenExpiredError" ? "TOKEN_EXPIRED" : "TOKEN_INVALID";
        message = "Your session has expired. Please sign in again.";
    }

    // Never expose raw technical / 500 errors (e.g. secretOrPrivateKey, ECONNREFUSED, stack traces) to end users
    const isUnexpectedServerError = statusCode >= 500 || (!err.isOperational && err.code !== 11000 && err.name !== "CastError" && err.name !== "JsonWebTokenError" && err.name !== "TokenExpiredError");

    if (isUnexpectedServerError) {
        console.error("[SERVER ERROR]", err);
        statusCode = 500;
        code = "INTERNAL_ERROR";
        field = null;
        message = "Something went wrong on our end. Please try again in a moment.";
    }

    return res.status(statusCode).json({
        success: false,
        code,
        ...(field ? { field } : {}),
        message,
    });
};
