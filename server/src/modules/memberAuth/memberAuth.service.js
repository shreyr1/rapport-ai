import jwt from "jsonwebtoken";
import { EmployeeDataSave } from "../../shared/models/EmployeeDataSave.js";
import { Organization } from "../../shared/models/Organization.model.js";
import { AppError } from "../../shared/utils/AppError.js";
import { hashToken } from "../../shared/utils/generateJwt.js";

export const ROLE_DASHBOARD_PREFIX = {
    "Department Leads": "/dept-dashboard",
    "Product Managers": "/pm-dashboard",
    "Tech Leads": "/tech-lead-dashboard",
    Developers: "/dev-dashboard",
};

export const getDashboardPathForMember = (role, memberId) => {
    const prefix = ROLE_DASHBOARD_PREFIX[role] || "/dev-dashboard";
    return `${prefix}/${memberId}`;
};

const getCookieOptions = (maxAgeMs) => ({
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
    path: "/",
    maxAge: maxAgeMs,
});

const findMemberByRoomCredentials = async ({ role, email, roomCode }, includePassword = false) => {
    const normalizedEmail = email.trim().toLowerCase();
    const roomPasswordHash = hashToken(roomCode.trim());

    let query = EmployeeDataSave.findOne({
        role,
        roomPasswordHash,
        isActive: true,
        $or: [{ workEmail: normalizedEmail }, { personalEmail: normalizedEmail }],
    });

    if (includePassword) {
        query = query.select("+password +roomPasswordHash");
    }

    return query;
};

export const verifyMemberRoom = async ({ role, email, roomCode }) => {
    const member = await findMemberByRoomCredentials({ role, email, roomCode }, false);
    if (!member) {
        throw new AppError(
            "Invalid role, email, or room code. Check the room code sent to your email.",
            401
        );
    }

    const org = await Organization.findById(member.organizationId)
        .select("companyName")
        .lean();

    return {
        member: {
            _id: member._id,
            name: member.name,
            role: member.role,
            department: member.department,
            workEmail: member.workEmail,
            jobId: member.jobId,
            mustChangePassword: member.mustChangePassword,
        },
        companyName: org?.companyName || "Rapport-AI",
    };
};

export const loginMember = async ({ role, email, roomCode, password }, res) => {
    const member = await findMemberByRoomCredentials({ role, email, roomCode }, true);
    if (!member) {
        throw new AppError("Invalid role, email, or room code.", 401);
    }

    const isMatch = await member.comparePassword(password);
    if (!isMatch) {
        throw new AppError("Incorrect password. Please try again.", 401);
    }

    // First-time login: require mandatory password change before granting dashboard access
    if (member.mustChangePassword) {
        const changePwToken = jwt.sign(
            {
                memberId: String(member._id),
                orgId: String(member.organizationId),
                purpose: "MEMBER_PASSWORD_CHANGE",
            },
            process.env.JWT_ACCESS_SECRET,
            { expiresIn: "15m" }
        );

        res.cookie(
            "member_pw_reset_token",
            changePwToken,
            getCookieOptions(15 * 60 * 1000)
        );

        return {
            requiresPasswordChange: true,
            message:
                "Password verified! Please set a new password, then sign in again to enter your dashboard.",
            member: member.toJSON(),
        };
    }

    // Password already changed -> issue member session cookies
    if (member.inviteStatus !== "ACCEPTED") {
        member.inviteStatus = "ACCEPTED";
        await member.save();
    }

    const accessToken = jwt.sign(
        {
            memberId: String(member._id),
            orgId: String(member.organizationId),
            role: member.role,
            type: "MEMBER_ACCESS",
        },
        process.env.JWT_ACCESS_SECRET,
        { expiresIn: "30m" }
    );

    const refreshToken = jwt.sign(
        {
            memberId: String(member._id),
            orgId: String(member.organizationId),
            role: member.role,
            type: "MEMBER_REFRESH",
        },
        process.env.JWT_REFRESH_SECRET,
        { expiresIn: "7d" }
    );

    res.cookie(
        "member_access_token",
        accessToken,
        getCookieOptions(30 * 60 * 1000)
    );
    res.cookie(
        "member_refresh_token",
        refreshToken,
        getCookieOptions(7 * 24 * 60 * 60 * 1000)
    );
    res.clearCookie("member_pw_reset_token", { path: "/" });

    const org = await Organization.findById(member.organizationId)
        .select("companyName")
        .lean();

    return {
        requiresPasswordChange: false,
        message: "Signed in successfully.",
        member: member.toJSON(),
        organization: {
            _id: member.organizationId,
            companyName: org?.companyName || "Rapport-AI",
        },
        dashboardPath: getDashboardPathForMember(member.role, member._id),
    };
};

export const changeMemberFirstPassword = async (req, res, { newPassword }) => {
    const token = req.cookies?.member_pw_reset_token;
    if (!token) {
        throw new AppError(
            "Password change session expired. Please verify your room code and password again.",
            401
        );
    }

    let decoded;
    try {
        decoded = jwt.verify(token, process.env.JWT_ACCESS_SECRET);
    } catch {
        throw new AppError(
            "Password change session expired. Please verify your credentials again.",
            401
        );
    }

    if (decoded.purpose !== "MEMBER_PASSWORD_CHANGE" || !decoded.memberId) {
        throw new AppError("Invalid password change session.", 401);
    }

    const member = await EmployeeDataSave.findOne({
        _id: decoded.memberId,
        isActive: true,
    }).select("+password");

    if (!member) {
        throw new AppError("Member account not found.", 404);
    }

    const isSameAsOld = await member.comparePassword(newPassword);
    if (isSameAsOld) {
        throw new AppError(
            "New password must be different from your temporary password.",
            400
        );
    }

    member.password = newPassword; // Hashed by bcrypt pre-save hook
    member.mustChangePassword = false;
    await member.save();

    res.clearCookie("member_pw_reset_token", { path: "/" });

    return {
        message:
            "Password updated! Now sign in again with your new password to access your dashboard.",
    };
};

export const refreshMemberSession = async (req, res) => {
    const token = req.cookies?.member_refresh_token;
    if (!token) {
        throw new AppError("Session expired. Please sign in again.", 401);
    }

    let decoded;
    try {
        decoded = jwt.verify(token, process.env.JWT_REFRESH_SECRET);
    } catch {
        throw new AppError("Session expired. Please sign in again.", 401);
    }

    if (decoded.type !== "MEMBER_REFRESH" || !decoded.memberId) {
        throw new AppError("Invalid refresh token.", 401);
    }

    const member = await EmployeeDataSave.findOne({
        _id: decoded.memberId,
        isActive: true,
    }).lean();

    if (!member) {
        throw new AppError("Member account not found.", 401);
    }

    const accessToken = jwt.sign(
        {
            memberId: String(member._id),
            orgId: String(member.organizationId),
            role: member.role,
            type: "MEMBER_ACCESS",
        },
        process.env.JWT_ACCESS_SECRET,
        { expiresIn: "30m" }
    );

    res.cookie(
        "member_access_token",
        accessToken,
        getCookieOptions(30 * 60 * 1000)
    );

    return { success: true };
};

export const getMemberProfile = async (memberReq) => {
    const org = await Organization.findById(memberReq.orgId)
        .select("_id companyName")
        .lean();

    return {
        member: memberReq.doc,
        organization: org || { _id: memberReq.orgId, companyName: "Rapport-AI" },
        dashboardPath: getDashboardPathForMember(
            memberReq.role,
            memberReq.memberId
        ),
    };
};

export const logoutMember = (res) => {
    res.clearCookie("member_access_token", { path: "/" });
    res.clearCookie("member_refresh_token", { path: "/" });
    res.clearCookie("member_pw_reset_token", { path: "/" });
};
