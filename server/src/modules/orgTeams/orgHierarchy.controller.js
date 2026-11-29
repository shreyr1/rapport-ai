import { asyncHandler } from "../../shared/utils/asyncHandler.js";
import {
    assignMemberToTicket,
    createHierarchyTicket,
    deleteHierarchyTicket,
    getOrgHierarchyOverview,
    removeMemberFromTicket,
    reparentMemberInTicket,
    updateHierarchyTicket,
} from "./orgHierarchy.service.js";

export const getHierarchyOverviewController = asyncHandler(async (req, res) => {
    const data = await getOrgHierarchyOverview(req.org.orgId);
    return res.status(200).json({
        success: true,
        ...data,
    });
});

export const createHierarchyTicketController = asyncHandler(async (req, res) => {
    const ticket = await createHierarchyTicket(req.org.orgId, req.body);
    return res.status(201).json({
        success: true,
        message: `Team ticket "${ticket.title}" created.`,
        ticket,
    });
});

export const assignMemberToTicketController = asyncHandler(async (req, res) => {
    const { ticket, movedFromTicketTitle } = await assignMemberToTicket(
        req.org.orgId,
        req.params.ticketId,
        req.body
    );
    return res.status(200).json({
        success: true,
        message: movedFromTicketTitle
            ? `Member moved from "${movedFromTicketTitle}" to "${ticket.title}".`
            : `Member assigned to "${ticket.title}".`,
        ticket,
    });
});

export const reparentMemberController = asyncHandler(async (req, res) => {
    const ticket = await reparentMemberInTicket(
        req.org.orgId,
        req.params.ticketId,
        req.body
    );
    return res.status(200).json({
        success: true,
        message: "Hierarchy reporting updated.",
        ticket,
    });
});

export const removeMemberFromTicketController = asyncHandler(async (req, res) => {
    const ticket = await removeMemberFromTicket(
        req.org.orgId,
        req.params.ticketId,
        req.params.employeeId
    );
    return res.status(200).json({
        success: true,
        message: "Member removed from ticket.",
        ticket,
    });
});

export const updateHierarchyTicketController = asyncHandler(async (req, res) => {
    const ticket = await updateHierarchyTicket(
        req.org.orgId,
        req.params.ticketId,
        req.body
    );
    return res.status(200).json({
        success: true,
        message: "Team ticket updated.",
        ticket,
    });
});

export const deleteHierarchyTicketController = asyncHandler(async (req, res) => {
    const result = await deleteHierarchyTicket(
        req.org.orgId,
        req.params.ticketId
    );
    return res.status(200).json({
        success: true,
        message: "Team ticket deleted.",
        ...result,
    });
});
