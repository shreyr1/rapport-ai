import jwt from "jsonwebtoken";
import { EmployeeDataSave } from "../models/EmployeeDataSave.js";
import { AppError } from "../utils/AppError.js";
import { asyncHandler } from "../utils/asyncHandler.js";

export const verifyMemberAuth = asyncHandler(async (req, _res, next) => {
    const token = req.cookies?.member_access_token;
    if (!token) {
        throw new AppError("Please sign in to access your dashboard.", 401);
    }

    let decoded;
    try {
        decoded = jwt.verify(token, process.env.JWT_ACCESS_SECRET);
    } catch {
        throw new AppError("Session expired. Please sign in again.", 401);
    }

    if (decoded.type !== "MEMBER_ACCESS" || !decoded.memberId) {
        throw new AppError("Invalid member session.", 401);
    }

    const member = await EmployeeDataSave.findOne({
        _id: decoded.memberId,
        isActive: true,
    })
        .select("-password -roomPasswordHash -__v")
        .lean();

    if (!member) {
        throw new AppError("Member account not found or deactivated.", 401);
    }

    req.member = {
        memberId: String(member._id),
        orgId: String(member.organizationId),
        role: member.role,
        department: member.department,
        doc: member,
    };

    next();
});
