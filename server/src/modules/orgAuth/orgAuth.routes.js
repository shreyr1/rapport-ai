import { Router } from "express";
import {
    forgotPasswordController,
    loginController,
    loginLogsController,
    logoutAllController,
    logoutController,
    meController,
    refreshController,
    resetPasswordController,
    sendOtpController,
    signupController,
    verifyOtpController,
    verifyResetOtpController,
} from "./orgAuth.controller.js";
import { validateBody } from "../../shared/middlewares/validate.middleware.js";
import {
    forgotPasswordSchema,
    orgLoginSchema,
    orgSignupSchema,
    resetPasswordSchema,
    sendOtpSchema,
    verifyOtpSchema,
    verifyResetOtpSchema,
} from "./orgAuth.validation.js";
import {
    requireOrgAdmin,
    verifyOrgAuth,
} from "../../shared/middlewares/auth.middleware.js";
import {
    authRateLimiter,
    refreshRateLimiter,
} from "../../shared/middlewares/rateLimiter.middleware.js";

const router = Router();

// Multi-Step Organisation OTP & Auth Routes
router.post("/send-otp", authRateLimiter, validateBody(sendOtpSchema), sendOtpController);
router.post("/verify-otp", authRateLimiter, validateBody(verifyOtpSchema), verifyOtpController);
router.post("/signup", authRateLimiter, validateBody(orgSignupSchema), signupController);
router.post("/login", authRateLimiter, validateBody(orgLoginSchema), loginController);
router.post("/refresh", refreshRateLimiter, refreshController);
router.post("/logout", logoutController);

// Forgot Password OTP Flow
router.post("/forgot-password", authRateLimiter, validateBody(forgotPasswordSchema), forgotPasswordController);
router.post("/verify-reset-otp", authRateLimiter, validateBody(verifyResetOtpSchema), verifyResetOtpController);
router.post("/reset-password", authRateLimiter, validateBody(resetPasswordSchema), resetPasswordController);

// Protected Organisation Routes
router.get("/me", verifyOrgAuth, requireOrgAdmin, meController);
router.get("/login-logs", verifyOrgAuth, requireOrgAdmin, loginLogsController);
router.post("/logout-all", verifyOrgAuth, requireOrgAdmin, logoutAllController);

export default router;
