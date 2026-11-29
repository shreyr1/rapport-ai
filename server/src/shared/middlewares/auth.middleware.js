import { AppError } from "../utils/AppError.js";
import { ACCESS_COOKIE_NAME, verifyAccessToken } from "../utils/generateJwt.js";
import { OrgSession } from "../models/OrgSession.model.js";
import { Organization } from "../models/Organization.model.js";

/**
 * Extracts JWT access token from HttpOnly cookie or Authorization Bearer header.
 */
const extractAccessToken = (req) => {
    if (req.cookies && req.cookies[ACCESS_COOKIE_NAME]) {
        return req.cookies[ACCESS_COOKIE_NAME];
    }
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith("Bearer ")) {
        return authHeader.slice(7).trim();
    }
    return null;
};

/**
 * Verifies the Organisation JWT Access Token and ensures the backing session is active.
 */
export const verifyOrgAuth = async (req, _res, next) => {
    try {
        const token = extractAccessToken(req);
        if (!token) {
            return next(
                new AppError("Authentication required. Please log in.", 401, {
                    code: "TOKEN_MISSING",
                })
            );
        }

        let decoded;
        try {
            decoded = verifyAccessToken(token);
        } catch (err) {
            if (err.name === "TokenExpiredError") {
                return next(
                    new AppError("Access token expired. Please refresh your session.", 401, {
                        code: "TOKEN_EXPIRED",
                    })
                );
            }
            return next(
                new AppError("Invalid authentication token.", 401, {
                    code: "TOKEN_INVALID",
                })
            );
        }

        if (decoded.type !== "access" || decoded.role !== "ORG_ADMIN") {
            return next(
                new AppError("Forbidden: Organisation credentials required.", 403, {
                    code: "INVALID_TOKEN_SCOPE",
                })
            );
        }

        const session = await OrgSession.findById(decoded.sessionId).lean();
        if (!session || session.isRevoked || session.expiresAt < new Date()) {
            return next(
                new AppError("Session has been revoked or expired. Please log in again.", 401, {
                    code: "SESSION_REVOKED",
                })
            );
        }

        const org = await Organization.findById(decoded.orgId).select("_id role isActive workspaceSlug companyName email").lean();
        if (!org || !org.isActive) {
            return next(
                new AppError("Organisation account is inactive or no longer exists.", 401, {
                    code: "ORG_INACTIVE",
                })
            );
        }

        req.org = {
            orgId: String(org._id),
            sessionId: String(session._id),
            familyId: session.familyId,
            role: org.role,
            workspaceSlug: org.workspaceSlug,
            companyName: org.companyName,
            email: org.email,
        };

        return next();
    } catch (error) {
        return next(error);
    }
};

/**
 * Explicit RBAC guard for Organisation-only routes.
 */
export const requireOrgAdmin = (req, _res, next) => {
    if (!req.org || req.org.role !== "ORG_ADMIN") {
        return next(
            new AppError("Access denied. Organisation administrator privileges required.", 403, {
                code: "FORBIDDEN_ROLE",
            })
        );
    }
    return next();
};
