import { asyncHandler } from "../../shared/utils/asyncHandler.js";
import {
    bulkCreateMembersFromCsv,
    createSingleMember,
    listOrgDepartments,
    listOrgMembers,
    resendMemberCredentials,
} from "./orgTeams.service.js";

export const createMemberController = asyncHandler(async (req, res) => {
    const result = await createSingleMember(req.org.orgId, req.body);
    return res.status(201).json({
        success: true,
        message: "Member created! Credentials are being sent to their personal email.",
        ...result,
    });
});

export const bulkCsvMembersController = asyncHandler(async (req, res) => {
    const result = await bulkCreateMembersFromCsv(req.org.orgId, req.body, {
        ipAddress: req.ip || req.socket?.remoteAddress || "",
    });
    return res.status(202).json({
        success: true,
        message: `${result.createdCount} member(s) queued for credential emails${
            result.skippedCount > 0 ? ` (${result.skippedCount} skipped)` : ""
        }.`,
        ...result,
    });
});

export const listDepartmentsController = asyncHandler(async (req, res) => {
    const departments = await listOrgDepartments(req.org.orgId);
    return res.status(200).json({
        success: true,
        count: departments.length,
        departments,
    });
});

export const listMembersController = asyncHandler(async (req, res) => {
    const members = await listOrgMembers(req.org.orgId, {
        role: req.query.role,
        department: req.query.department,
    });
    return res.status(200).json({
        success: true,
        count: members.length,
        members,
    });
});

export const resendCredentialsController = asyncHandler(async (req, res) => {
    const member = await resendMemberCredentials(req.org.orgId, req.params.memberId);
    return res.status(200).json({
        success: true,
        message: "New credentials queued and will be emailed shortly.",
        member,
    });
});
