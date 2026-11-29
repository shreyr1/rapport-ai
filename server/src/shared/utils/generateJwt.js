import crypto from "crypto";
import jwt from "jsonwebtoken";

const ACCESS_COOKIE_NAME = "accessToken";
const REFRESH_COOKIE_NAME = "refreshToken";

const getAccessSecret = () => {
    if (!process.env.JWT_ACCESS_SECRET) {
        throw new Error("JWT_ACCESS_SECRET is missing in server/.env");
    }
    return process.env.JWT_ACCESS_SECRET;
};

const getRefreshSecret = () => {
    if (!process.env.JWT_REFRESH_SECRET) {
        throw new Error("JWT_REFRESH_SECRET is missing in server/.env");
    }
    return process.env.JWT_REFRESH_SECRET;
};

const getAccessExpiresIn = () => process.env.JWT_ACCESS_EXPIRES_IN || "15m";
const getRefreshExpiresIn = () => process.env.JWT_REFRESH_EXPIRES_IN || "7d";

/**
 * Parse shorthand duration strings like "15m", "7d", "1h" into milliseconds.
 */
export const durationToMs = (duration) => {
    const match = /^(\d+)([smhd])$/.exec(String(duration).trim());
    if (!match) return 7 * 24 * 60 * 60 * 1000;
    const value = Number(match[1]);
    const unit = match[2];
    const multipliers = {
        s: 1000,
        m: 60 * 1000,
        h: 60 * 60 * 1000,
        d: 24 * 60 * 60 * 1000,
    };
    return value * multipliers[unit];
};

/**
 * SHA-256 hash a token before saving/querying in the database.
 */
export const hashToken = (token) => {
    return crypto.createHash("sha256").update(token).digest("hex");
};

/**
 * Generate a short-lived JWT Access Token for an Organisation session.
 */
export const generateAccessToken = ({ orgId, sessionId, role = "ORG_ADMIN" }) => {
    return jwt.sign(
        {
            sub: String(orgId),
            orgId: String(orgId),
            sessionId: String(sessionId),
            role,
            type: "access",
        },
        getAccessSecret(),
        {
            expiresIn: getAccessExpiresIn(),
            issuer: "rapport-ai",
            audience: "rapport-ai-org",
        }
    );
};

/**
 * Generate a long-lived JWT Refresh Token tied to a rotation family.
 */
export const generateRefreshToken = ({ orgId, familyId, role = "ORG_ADMIN" }) => {
    const jti = crypto.randomUUID();
    return jwt.sign(
        {
            sub: String(orgId),
            orgId: String(orgId),
            familyId,
            role,
            jti,
            type: "refresh",
        },
        getRefreshSecret(),
        {
            expiresIn: getRefreshExpiresIn(),
            issuer: "rapport-ai",
            audience: "rapport-ai-org",
        }
    );
};

export const verifyAccessToken = (token) => {
    return jwt.verify(token, getAccessSecret(), {
        issuer: "rapport-ai",
        audience: "rapport-ai-org",
    });
};

export const verifyRefreshToken = (token) => {
    return jwt.verify(token, getRefreshSecret(), {
        issuer: "rapport-ai",
        audience: "rapport-ai-org",
    });
};

const getBaseCookieOptions = () => {
    const isProd = process.env.NODE_ENV === "production";
    return {
        httpOnly: true,
        secure: isProd,
        sameSite: isProd ? "none" : "lax",
    };
};

/**
 * Attach both Access & Refresh tokens as HttpOnly cookies.
 */
export const setAuthCookies = (res, { accessToken, refreshToken }) => {
    const base = getBaseCookieOptions();

    res.cookie(ACCESS_COOKIE_NAME, accessToken, {
        ...base,
        path: "/",
        maxAge: durationToMs(getAccessExpiresIn()),
    });

    res.cookie(REFRESH_COOKIE_NAME, refreshToken, {
        ...base,
        path: "/api/auth",
        maxAge: durationToMs(getRefreshExpiresIn()),
    });
};

export const clearAuthCookies = (res) => {
    const base = getBaseCookieOptions();
    res.clearCookie(ACCESS_COOKIE_NAME, { ...base, path: "/" });
    res.clearCookie(REFRESH_COOKIE_NAME, { ...base, path: "/api/auth" });
};

export { ACCESS_COOKIE_NAME, REFRESH_COOKIE_NAME };
