import { asyncHandler } from "../../shared/utils/asyncHandler.js";
import {
    REFRESH_COOKIE_NAME,
    clearAuthCookies,
    setAuthCookies,
} from "../../shared/utils/generateJwt.js";
import {
    getCurrentOrganisation,
    getOrganisationLoginLogs,
    loginOrganisation,
    logoutAllOrganisationSessions,
    logoutOrganisation,
    refreshOrganisationSession,
    registerOrganisation,
    requestPasswordResetOtp,
    resetOrganisationPassword,
    sendEmailOtp,
    verifyEmailOtp,
    verifyPasswordResetOtp,
} from "./orgAuth.service.js";

const getRequestMeta = (req) => ({
    ipAddress: req.ip || req.socket?.remoteAddress || "",
    userAgent: req.headers["user-agent"] || "",
});

export const sendOtpController = asyncHandler(async (req, res) => {
    const result = await sendEmailOtp(req.body);
    return res.status(200).json({
        success: true,
        message: "Verification code sent! Please check your email.",
        ...result,
    });
});

export const verifyOtpController = asyncHandler(async (req, res) => {
    const result = await verifyEmailOtp(req.body);
    return res.status(200).json({
        success: true,
        message: "Email verified successfully.",
        ...result,
    });
});

export const signupController = asyncHandler(async (req, res) => {
    const { organization, accessToken, refreshToken } = await registerOrganisation(
        req.body,
        getRequestMeta(req)
    );

    setAuthCookies(res, { accessToken, refreshToken });

    return res.status(201).json({
        success: true,
        message: "Organisation registered successfully.",
        organization,
        user: organization,
        accessToken,
    });
});

export const loginController = asyncHandler(async (req, res) => {
    const { organization, accessToken, refreshToken, loginLog } = await loginOrganisation(
        req.body,
        getRequestMeta(req)
    );

    setAuthCookies(res, { accessToken, refreshToken });

    return res.status(200).json({
        success: true,
        message: "Logged in successfully.",
        organization,
        user: organization,
        loginLog,
        accessToken,
    });
});

export const refreshController = asyncHandler(async (req, res) => {
    const rawRefreshToken =
        req.cookies?.[REFRESH_COOKIE_NAME] || req.body?.refreshToken;

    const { organization, accessToken, refreshToken } = await refreshOrganisationSession(
        rawRefreshToken,
        getRequestMeta(req)
    );

    setAuthCookies(res, { accessToken, refreshToken });

    return res.status(200).json({
        success: true,
        message: "Session refreshed successfully.",
        organization,
        accessToken,
    });
});

export const logoutController = asyncHandler(async (req, res) => {
    const rawRefreshToken =
        req.cookies?.[REFRESH_COOKIE_NAME] || req.body?.refreshToken;

    await logoutOrganisation(rawRefreshToken);
    clearAuthCookies(res);

    return res.status(200).json({
        success: true,
        message: "Logged out successfully.",
    });
});

export const logoutAllController = asyncHandler(async (req, res) => {
    await logoutAllOrganisationSessions(req.org.orgId);
    clearAuthCookies(res);

    return res.status(200).json({
        success: true,
        message: "All organisation sessions revoked.",
    });
});

export const meController = asyncHandler(async (req, res) => {
    const data = await getCurrentOrganisation(req.org.orgId);
    return res.status(200).json({
        success: true,
        ...data,
    });
});

export const loginLogsController = asyncHandler(async (req, res) => {
    const logs = await getOrganisationLoginLogs(req.org.orgId);
    return res.status(200).json({
        success: true,
        count: logs.length,
        logs,
    });
});

export const forgotPasswordController = asyncHandler(async (req, res) => {
    const result = await requestPasswordResetOtp(req.body);
    return res.status(200).json({
        success: true,
        message: "If an organisation account exists for this email, a reset code has been sent.",
        ...result,
    });
});

export const verifyResetOtpController = asyncHandler(async (req, res) => {
    const result = await verifyPasswordResetOtp(req.body);
    return res.status(200).json({
        success: true,
        message: "Reset OTP verified. You can now set a new password.",
        ...result,
    });
});

export const resetPasswordController = asyncHandler(async (req, res) => {
    await resetOrganisationPassword(req.body);
    clearAuthCookies(res);
    return res.status(200).json({
        success: true,
        message: "Password reset successfully. Please sign in with your new password.",
    });
});
