export const validateBody = (schema) => (req, res, next) => {
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
        const firstIssue = parsed.error.issues[0];
        return res.status(400).json({
            success: false,
            code: "VALIDATION_ERROR",
            field: firstIssue?.path?.join(".") || null,
            message: firstIssue?.message || "Invalid request payload",
            errors: parsed.error.issues.map((issue) => ({
                field: issue.path.join("."),
                message: issue.message,
            })),
        });
    }

    req.body = parsed.data;
    return next();
};
