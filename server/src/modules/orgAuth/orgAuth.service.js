import crypto from "crypto";
import jwt from "jsonwebtoken";
import { Organization } from "../../shared/models/Organization.model.js";
import { OrgSession } from "../../shared/models/OrgSession.model.js";
import { OrgLoginLog } from "../../shared/models/OrgLoginLog.model.js";
import { EmailOtp } from "../../shared/models/EmailOtp.model.js";
import { AppError } from "../../shared/utils/AppError.js";
import { sendOtpEmail, sendPasswordResetOtpEmail } from "../../shared/utils/sendEmail.js";
import {
    durationToMs,
    generateAccessToken,
    generateRefreshToken,
    hashToken,
    verifyRefreshToken,
} from "../../shared/utils/generateJwt.js";

const OTP_TTL_MS = 10 * 60 * 1000; // 10 minutes
const MAX_OTP_ATTEMPTS = 5;

const signEmailVerificationToken = (email) =>
    jwt.sign({ email, type: "email_verified" }, process.env.JWT_ACCESS_SECRET, {
        expiresIn: "20m",
        issuer: "rapport-ai",
    });

const verifyEmailVerificationToken = (token, expectedEmail) => {
    try {
        const decoded = jwt.verify(token, process.env.JWT_ACCESS_SECRET, {
            issuer: "rapport-ai",
        });
        if (decoded.type !== "email_verified" || decoded.email !== expectedEmail) {
            throw new Error("Mismatch");
        }
        return true;
    } catch {
        throw new AppError(
            "Email verification expired or invalid. Please verify your email again.",
            401,
            { field: "email", code: "EMAIL_VERIFICATION_INVALID" }
        );
    }
};

/**
 * Step 1: Generate a 6-digit OTP, store its SHA-256 hash, and send via Nodemailer.
 */
export const sendEmailOtp = async ({ companyName, email }) => {
    const existingOrg = await Organization.findOne({ email }).lean();
    if (existingOrg) {
        throw new AppError("An organisation with this email already exists.", 409, {
            field: "email",
            code: "EMAIL_EXISTS",
        });
    }

    const otp = String(crypto.randomInt(100000, 999999));

    await EmailOtp.deleteMany({ email, purpose: "SIGNUP" });
    await EmailOtp.create({
        email,
        companyName,
        purpose: "SIGNUP",
        otpHash: hashToken(otp),
        expiresAt: new Date(Date.now() + OTP_TTL_MS),
    });

    const mailStatus = await sendOtpEmail({ to: email, companyName, otp });

    return {
        email,
        expiresInSeconds: OTP_TTL_MS / 1000,
        devFallback: mailStatus.devFallback,
    };
};

/**
 * Step 2: Verify the 6-digit OTP and issue a short-lived signed verificationToken.
 */
export const verifyEmailOtp = async ({ email, otp }) => {
    const record = await EmailOtp.findOne({ email, purpose: "SIGNUP" }).sort({ createdAt: -1 });
    if (!record || record.expiresAt < new Date()) {
        throw new AppError("OTP has expired or was not found. Please request a new code.", 400, {
            field: "otp",
            code: "OTP_EXPIRED",
        });
    }

    if (record.attempts >= MAX_OTP_ATTEMPTS) {
        await EmailOtp.deleteMany({ email, purpose: "SIGNUP" });
        throw new AppError("Too many incorrect attempts. Please request a new OTP.", 429, {
            field: "otp",
            code: "OTP_MAX_ATTEMPTS",
        });
    }

    if (record.otpHash !== hashToken(otp)) {
        record.attempts += 1;
        await record.save();
        throw new AppError("Invalid OTP code. Please check your email and try again.", 400, {
            field: "otp",
            code: "OTP_INVALID",
        });
    }

    await EmailOtp.deleteMany({ email, purpose: "SIGNUP" });
    const verificationToken = signEmailVerificationToken(email);

    return {
        email,
        isEmailVerified: true,
        verificationToken,
    };
};

const signPasswordResetToken = (email) =>
    jwt.sign({ email, type: "password_reset" }, process.env.JWT_ACCESS_SECRET, {
        expiresIn: "15m",
        issuer: "rapport-ai",
    });

const verifyPasswordResetToken = (token, expectedEmail) => {
    try {
        const decoded = jwt.verify(token, process.env.JWT_ACCESS_SECRET, {
            issuer: "rapport-ai",
        });
        if (decoded.type !== "password_reset" || decoded.email !== expectedEmail) {
            throw new Error("Mismatch");
        }
        return true;
    } catch {
        throw new AppError(
            "Password reset session expired or invalid. Please request a new OTP.",
            401,
            { code: "RESET_TOKEN_INVALID" }
        );
    }
};

/**
 * Forgot Password Step 1: Send 6-digit reset OTP via Nodemailer (with anti-enumeration).
 */
export const requestPasswordResetOtp = async ({ email }) => {
    const org = await Organization.findOne({ email }).select("companyName email isActive").lean();

    // Anti-enumeration: return success even if email isn't registered
    if (!org || !org.isActive) {
        return { email, devFallback: false };
    }

    const otp = String(crypto.randomInt(100000, 999999));

    await EmailOtp.deleteMany({ email, purpose: "PASSWORD_RESET" });
    await EmailOtp.create({
        email,
        companyName: org.companyName,
        purpose: "PASSWORD_RESET",
        otpHash: hashToken(otp),
        expiresAt: new Date(Date.now() + OTP_TTL_MS),
    });

    const mailStatus = await sendPasswordResetOtpEmail({
        to: email,
        companyName: org.companyName,
        otp,
    });

    return {
        email,
        expiresInSeconds: OTP_TTL_MS / 1000,
        devFallback: mailStatus.devFallback,
    };
};

/**
 * Forgot Password Step 2: Verify reset OTP and return short-lived signed resetToken.
 */
export const verifyPasswordResetOtp = async ({ email, otp }) => {
    const record = await EmailOtp.findOne({ email, purpose: "PASSWORD_RESET" }).sort({
        createdAt: -1,
    });

    if (!record || record.expiresAt < new Date()) {
        throw new AppError("Reset OTP has expired or was not found. Please request a new code.", 400, {
            field: "otp",
            code: "OTP_EXPIRED",
        });
    }

    if (record.attempts >= MAX_OTP_ATTEMPTS) {
        await EmailOtp.deleteMany({ email, purpose: "PASSWORD_RESET" });
        throw new AppError("Too many incorrect attempts. Please request a new OTP.", 429, {
            field: "otp",
            code: "OTP_MAX_ATTEMPTS",
        });
    }

    if (record.otpHash !== hashToken(otp)) {
        record.attempts += 1;
        await record.save();
        throw new AppError("Invalid OTP code. Please try again.", 400, {
            field: "otp",
            code: "OTP_INVALID",
        });
    }

    await EmailOtp.deleteMany({ email, purpose: "PASSWORD_RESET" });
    const resetToken = signPasswordResetToken(email);

    return {
        email,
        resetToken,
    };
};

/**
 * Forgot Password Step 3: Update password & revoke ALL existing organisation sessions.
 */
export const resetOrganisationPassword = async ({ email, resetToken, newPassword }) => {
    verifyPasswordResetToken(resetToken, email);

    const org = await Organization.findOne({ email }).select("+password");
    if (!org) {
        throw new AppError("Organisation account not found.", 404, {
            code: "ORG_NOT_FOUND",
        });
    }

    org.password = newPassword; // Hashed automatically by bcrypt pre-save hook
    await org.save();

    // Enterprise security: revoke every active refresh session across all devices
    await OrgSession.updateMany(
        { organizationId: org._id, isRevoked: false },
        { $set: { isRevoked: true, revokedReason: "PASSWORD_RESET" } }
    );

    return { email: org.email };
};

/**
 * Helper: Creates a new Refresh Session in DB + signs Access & Refresh JWT pair.
 */
const issueSessionTokens = async (
    org,
    { familyId = crypto.randomUUID(), ipAddress = "", userAgent = "" } = {}
) => {
    const refreshToken = generateRefreshToken({
        orgId: org._id,
        familyId,
        role: org.role,
    });

    const session = await OrgSession.create({
        organizationId: org._id,
        refreshTokenHash: hashToken(refreshToken),
        familyId,
        ipAddress,
        userAgent,
        expiresAt: new Date(
            Date.now() + durationToMs(process.env.JWT_REFRESH_EXPIRES_IN || "7d")
        ),
    });

    const accessToken = generateAccessToken({
        orgId: org._id,
        sessionId: session._id,
        role: org.role,
    });

    return { accessToken, refreshToken, session };
};

/**
 * Step 4 (Final Submit): Verify signed email token, create Organisation, issue JWT cookies.
 */
export const registerOrganisation = async (data, meta = {}) => {
    const { verificationToken, ...orgData } = data;

    verifyEmailVerificationToken(verificationToken, orgData.email);

    const existingEmail = await Organization.findOne({ email: orgData.email }).lean();
    if (existingEmail) {
        throw new AppError("An organisation with this email already exists.", 409, {
            field: "email",
            code: "EMAIL_EXISTS",
        });
    }

    let workspaceSlug = orgData.workspaceSlug;
    const existingSlug = await Organization.findOne({ workspaceSlug }).lean();
    if (existingSlug) {
        workspaceSlug = `${workspaceSlug}-${crypto.randomInt(100, 999)}`;
    }

    const org = await Organization.create({
        ...orgData,
        workspaceSlug,
        isEmailVerified: true,
    });

    const { accessToken, refreshToken } = await issueSessionTokens(org, meta);

    return {
        organization: org.toJSON(),
        accessToken,
        refreshToken,
    };
};

export const loginOrganisation = async ({ name, jobId, email, password }, meta = {}) => {
    const org = await Organization.findOne({ email }).select("+password");

    if (!org || !(await org.comparePassword(password))) {
        await OrgLoginLog.create({
            organizationId: org?._id || null,
            email,
            loggedInByName: name,
            jobId,
            status: "FAILED",
            failureReason: "INVALID_CREDENTIALS",
            ipAddress: meta.ipAddress || "",
            userAgent: meta.userAgent || "",
            loggedInAt: new Date(),
        });

        throw new AppError("Invalid email or password.", 401, {
            code: "INVALID_CREDENTIALS",
        });
    }

    if (!org.isActive) {
        await OrgLoginLog.create({
            organizationId: org._id,
            email,
            loggedInByName: name,
            jobId,
            status: "FAILED",
            failureReason: "ORG_INACTIVE",
            ipAddress: meta.ipAddress || "",
            userAgent: meta.userAgent || "",
            loggedInAt: new Date(),
        });

        throw new AppError("This organisation account has been suspended.", 403, {
            code: "ORG_INACTIVE",
        });
    }

    org.lastLoginAt = new Date();
    await org.save({ validateBeforeSave: false });

    const { accessToken, refreshToken, session } = await issueSessionTokens(org, meta);

    const loginLog = await OrgLoginLog.create({
        organizationId: org._id,
        email: org.email,
        loggedInByName: name,
        jobId,
        status: "SUCCESS",
        sessionId: session._id,
        ipAddress: meta.ipAddress || "",
        userAgent: meta.userAgent || "",
        loggedInAt: new Date(),
    });

    return {
        organization: org.toJSON(),
        accessToken,
        refreshToken,
        loginLog: {
            id: loginLog._id,
            name: loginLog.loggedInByName,
            jobId: loginLog.jobId,
            loggedInAt: loginLog.loggedInAt,
        },
    };
};

export const getOrganisationLoginLogs = async (orgId, limit = 50) => {
    const logs = await OrgLoginLog.find({ organizationId: orgId })
        .sort({ loggedInAt: -1 })
        .limit(limit)
        .select("loggedInByName jobId email status failureReason ipAddress userAgent loggedInAt")
        .lean();

    return logs;
};

export const refreshOrganisationSession = async (rawRefreshToken, meta = {}) => {
    if (!rawRefreshToken) {
        throw new AppError("Refresh token missing. Please log in again.", 401, {
            code: "REFRESH_TOKEN_MISSING",
        });
    }

    let decoded;
    try {
        decoded = verifyRefreshToken(rawRefreshToken);
    } catch {
        throw new AppError("Invalid or expired refresh token. Please log in again.", 401, {
            code: "REFRESH_TOKEN_INVALID",
        });
    }

    if (decoded.type !== "refresh" || decoded.role !== "ORG_ADMIN") {
        throw new AppError("Invalid refresh token scope.", 401, {
            code: "INVALID_TOKEN_SCOPE",
        });
    }

    const tokenHash = hashToken(rawRefreshToken);
    const existingSession = await OrgSession.findOne({ refreshTokenHash: tokenHash });

    if (!existingSession || existingSession.isUsed || existingSession.isRevoked) {
        if (decoded.familyId) {
            await OrgSession.updateMany(
                { familyId: decoded.familyId },
                { $set: { isRevoked: true, revokedReason: "TOKEN_REUSE_DETECTED" } }
            );
        }
        throw new AppError(
            "Security alert: refresh token reuse detected. All sessions in this login family were revoked.",
            401,
            { code: "TOKEN_REUSE_DETECTED" }
        );
    }

    if (existingSession.expiresAt < new Date()) {
        existingSession.isRevoked = true;
        existingSession.revokedReason = "EXPIRED";
        await existingSession.save();
        throw new AppError("Session expired. Please log in again.", 401, {
            code: "SESSION_EXPIRED",
        });
    }

    const org = await Organization.findById(existingSession.organizationId);
    if (!org || !org.isActive) {
        throw new AppError("Organisation account not found or inactive.", 401, {
            code: "ORG_INACTIVE",
        });
    }

    existingSession.isUsed = true;
    await existingSession.save();

    const { accessToken, refreshToken } = await issueSessionTokens(org, {
        familyId: existingSession.familyId,
        ipAddress: meta.ipAddress,
        userAgent: meta.userAgent,
    });

    return {
        organization: org.toJSON(),
        accessToken,
        refreshToken,
    };
};

export const logoutOrganisation = async (rawRefreshToken) => {
    if (!rawRefreshToken) return;
    const tokenHash = hashToken(rawRefreshToken);
    await OrgSession.findOneAndUpdate(
        { refreshTokenHash: tokenHash },
        { $set: { isRevoked: true, revokedReason: "USER_LOGOUT" } }
    );
};

export const logoutAllOrganisationSessions = async (orgId) => {
    await OrgSession.updateMany(
        { organizationId: orgId, isRevoked: false },
        { $set: { isRevoked: true, revokedReason: "LOGOUT_ALL_DEVICES" } }
    );
};

export const getCurrentOrganisation = async (orgId) => {
    const org = await Organization.findById(orgId);
    if (!org) {
        throw new AppError("Organisation not found.", 404, { code: "ORG_NOT_FOUND" });
    }

    const activeSessionsCount = await OrgSession.countDocuments({
        organizationId: orgId,
        isRevoked: false,
        isUsed: false,
        expiresAt: { $gt: new Date() },
    });

    return {
        organization: org.toJSON(),
        activeSessionsCount,
    };
};
