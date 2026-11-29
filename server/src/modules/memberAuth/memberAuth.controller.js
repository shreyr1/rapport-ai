import { asyncHandler } from "../../shared/utils/asyncHandler.js";
import {
    changeMemberFirstPassword,
    getMemberProfile,
    loginMember,
    logoutMember,
    refreshMemberSession,
    verifyMemberRoom,
} from "./memberAuth.service.js";

export const verifyRoomController = asyncHandler(async (req, res) => {
    const result = await verifyMemberRoom(req.body);
    return res.status(200).json({
        success: true,
        message: "Room verified. Please enter your password.",
        ...result,
    });
});

export const memberLoginController = asyncHandler(async (req, res) => {
    const result = await loginMember(req.body, res);
    return res.status(200).json({
        success: true,
        ...result,
    });
});

export const memberChangePasswordController = asyncHandler(async (req, res) => {
    const result = await changeMemberFirstPassword(req, res, req.body);
    return res.status(200).json({
        success: true,
        ...result,
    });
});

export const memberRefreshController = asyncHandler(async (req, res) => {
    await refreshMemberSession(req, res);
    return res.status(200).json({ success: true });
});

export const memberMeController = asyncHandler(async (req, res) => {
    const result = await getMemberProfile(req.member);
    return res.status(200).json({
        success: true,
        ...result,
    });
});

export const memberLogoutController = asyncHandler(async (_req, res) => {
    logoutMember(res);
    return res.status(200).json({
        success: true,
        message: "Signed out successfully.",
    });
});
