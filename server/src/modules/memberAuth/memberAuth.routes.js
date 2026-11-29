import { Router } from "express";
import {
    memberChangePasswordController,
    memberLoginController,
    memberLogoutController,
    memberMeController,
    memberRefreshController,
    verifyRoomController,
} from "./memberAuth.controller.js";
import {
    memberChangePasswordSchema,
    memberLoginSchema,
    verifyRoomSchema,
} from "./memberAuth.validation.js";
import { validateBody } from "../../shared/middlewares/validate.middleware.js";
import { verifyMemberAuth } from "../../shared/middlewares/memberAuth.middleware.js";
import {
    authRateLimiter,
    refreshRateLimiter,
} from "../../shared/middlewares/rateLimiter.middleware.js";

const router = Router();

router.post(
    "/verify-room",
    authRateLimiter,
    validateBody(verifyRoomSchema),
    verifyRoomController
);

router.post(
    "/login",
    authRateLimiter,
    validateBody(memberLoginSchema),
    memberLoginController
);

router.post(
    "/change-password",
    authRateLimiter,
    validateBody(memberChangePasswordSchema),
    memberChangePasswordController
);

router.post("/refresh", refreshRateLimiter, memberRefreshController);
router.post("/logout", memberLogoutController);
router.get("/me", verifyMemberAuth, memberMeController);

export default router;
