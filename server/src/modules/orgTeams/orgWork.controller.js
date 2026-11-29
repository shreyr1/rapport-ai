import { asyncHandler } from "../../shared/utils/asyncHandler.js";
import {
    createOrgWorkTask,
    deleteOrgWorkTask,
    getOrgWorkOverview,
    updateOrgWorkTask,
} from "./orgWork.service.js";

export const getWorkOverviewController = asyncHandler(async (req, res) => {
    const result = await getOrgWorkOverview(req.org.orgId, {
        status: req.query.status,
        ticketId: req.query.ticketId,
    });
    return res.status(200).json({
        success: true,
        ...result,
    });
});

export const createWorkTaskController = asyncHandler(async (req, res) => {
    const task = await createOrgWorkTask(req.org.orgId, req.body);
    return res.status(201).json({
        success: true,
        message: `Task ${task.taskKey} assigned to ${task.assigneeId?.name || "member"}.`,
        task,
    });
});

export const updateWorkTaskController = asyncHandler(async (req, res) => {
    const task = await updateOrgWorkTask(
        req.org.orgId,
        req.params.taskId,
        req.body
    );
    return res.status(200).json({
        success: true,
        message: `Task ${task.taskKey} updated.`,
        task,
    });
});

export const deleteWorkTaskController = asyncHandler(async (req, res) => {
    const result = await deleteOrgWorkTask(req.org.orgId, req.params.taskId);
    return res.status(200).json({
        success: true,
        message: "Task deleted.",
        ...result,
    });
});
