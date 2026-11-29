import express, { Router } from "express";
import {
    bulkCsvMembersController,
    createMemberController,
    listDepartmentsController,
    listMembersController,
    resendCredentialsController,
} from "./orgTeams.controller.js";
import {
    requireOrgAdmin,
    verifyOrgAuth,
} from "../../shared/middlewares/auth.middleware.js";
import { bulkUploadRateLimiter } from "../../shared/middlewares/rateLimiter.middleware.js";
import { validateBody } from "../../shared/middlewares/validate.middleware.js";
import {
    bulkCsvMembersSchema,
    createSingleMemberSchema,
} from "./orgTeams.validation.js";
import {
    assignMemberToTicketController,
    createHierarchyTicketController,
    deleteHierarchyTicketController,
    getHierarchyOverviewController,
    removeMemberFromTicketController,
    reparentMemberController,
    updateHierarchyTicketController,
} from "./orgHierarchy.controller.js";
import {
    assignHierarchyMemberSchema,
    createHierarchyTicketSchema,
    reparentHierarchyMemberSchema,
    updateHierarchyTicketSchema,
} from "./orgHierarchy.validation.js";
import {
    createWorkTaskController,
    deleteWorkTaskController,
    getWorkOverviewController,
    updateWorkTaskController,
} from "./orgWork.controller.js";
import {
    createWorkTaskSchema,
    updateWorkTaskSchema,
} from "./orgWork.validation.js";

const router = Router();

// All Organisation Team routes require authenticated ORG_ADMIN
router.use(verifyOrgAuth, requireOrgAdmin);

router.post(
    "/member",
    validateBody(createSingleMemberSchema),
    createMemberController
);

router.post(
    "/bulk-csv",
    bulkUploadRateLimiter,
    express.json({ limit: "2mb" }),
    validateBody(bulkCsvMembersSchema),
    bulkCsvMembersController
);

router.get("/departments", listDepartmentsController);
router.get("/members", listMembersController);
router.post("/members/:memberId/resend", resendCredentialsController);

// Hierarchy Management routes
router.get("/hierarchy", getHierarchyOverviewController);
router.post(
    "/hierarchy/tickets",
    validateBody(createHierarchyTicketSchema),
    createHierarchyTicketController
);
router.patch(
    "/hierarchy/tickets/:ticketId",
    validateBody(updateHierarchyTicketSchema),
    updateHierarchyTicketController
);
router.delete("/hierarchy/tickets/:ticketId", deleteHierarchyTicketController);
router.post(
    "/hierarchy/tickets/:ticketId/assign",
    validateBody(assignHierarchyMemberSchema),
    assignMemberToTicketController
);
router.patch(
    "/hierarchy/tickets/:ticketId/reparent",
    validateBody(reparentHierarchyMemberSchema),
    reparentMemberController
);
router.delete(
    "/hierarchy/tickets/:ticketId/members/:employeeId",
    removeMemberFromTicketController
);

// Work Management (Jira-style) routes
router.get("/work", getWorkOverviewController);
router.post("/work", validateBody(createWorkTaskSchema), createWorkTaskController);
router.patch(
    "/work/:taskId",
    validateBody(updateWorkTaskSchema),
    updateWorkTaskController
);
router.delete("/work/:taskId", deleteWorkTaskController);

export default router;
