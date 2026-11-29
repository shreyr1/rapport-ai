import { EmployeeDataSave } from "../../shared/models/EmployeeDataSave.js";
import { HierarchyTicket } from "../../shared/models/HierarchyTicket.model.js";
import { WorkTask } from "../../shared/models/WorkTask.model.js";
import { AppError } from "../../shared/utils/AppError.js";

const POPULATE_USER = "name role department jobId workEmail";

const populateTask = (query) =>
    query
        .populate("assigneeId", POPULATE_USER)
        .populate("accountableHeadId", POPULATE_USER)
        .populate("ticketId", "title themeColor departmentLeadId");

/**
 * Generates a clean Jira-style task key like FRN-101, BCK-102, ENG-103.
 */
const generateTaskKey = async (orgId, departmentName) => {
    const prefix =
        (departmentName || "WRK")
            .replace(/[^a-zA-Z]/g, "")
            .slice(0, 3)
            .toUpperCase() || "WRK";

    const count = await WorkTask.countDocuments({ organizationId: orgId });
    let seq = 101 + count;

    for (let attempt = 0; attempt < 25; attempt += 1) {
        const candidate = `${prefix}-${seq + attempt}`;
        const exists = await WorkTask.exists({
            organizationId: orgId,
            taskKey: candidate,
        });
        if (!exists) return candidate;
    }

    return `${prefix}-${Date.now().toString().slice(-4)}`;
};

/**
 * Automatically resolves who is accountable (responsible head) for an assignee:
 * - Developer -> their Tech Lead (reportsToId in HierarchyTicket), else PM, else Dept Head
 * - Tech Lead -> their PM (reportsToId in HierarchyTicket), else Dept Head
 * - Product Manager -> Department Head
 * - Department Head -> null (reports directly to Organisation Admin)
 */
const resolveAccountableHead = async (orgId, employee, explicitTicketId = null) => {
    // 1. Find the hierarchy ticket this employee belongs to
    let ticket = null;

    if (explicitTicketId) {
        ticket = await HierarchyTicket.findOne({
            _id: explicitTicketId,
            organizationId: orgId,
        }).lean();
    }

    if (!ticket) {
        ticket = await HierarchyTicket.findOne({
            organizationId: orgId,
            $or: [
                { departmentLeadId: employee._id },
                { "members.employeeId": employee._id },
            ],
        }).lean();
    }

    if (!ticket) {
        return { ticketId: null, accountableHeadId: null };
    }

    if (employee.role === "Department Leads") {
        return { ticketId: ticket._id, accountableHeadId: null };
    }

    const memberEntry = (ticket.members || []).find(
        (m) => String(m.employeeId) === String(employee._id)
    );

    const accountableHeadId =
        memberEntry?.reportsToId || ticket.departmentLeadId || null;

    return {
        ticketId: ticket._id,
        accountableHeadId,
    };
};

/**
 * Computes effective status: if a task is PENDING or IN_PROGRESS and past dueDate,
 * automatically reflects DUE in summary stats (while preserving explicit PROBLEM / COMPLETED).
 */
const computeStats = (tasks) => {
    const now = Date.now();
    const stats = {
        total: tasks.length,
        pending: 0,
        inProgress: 0,
        completed: 0,
        due: 0,
        problem: 0,
    };

    for (const t of tasks) {
        const isPastDue =
            t.dueDate &&
            new Date(t.dueDate).getTime() < now &&
            t.status !== "COMPLETED" &&
            t.status !== "PROBLEM";

        if (t.status === "COMPLETED") stats.completed += 1;
        else if (t.status === "PROBLEM") stats.problem += 1;
        else if (t.status === "DUE" || isPastDue) stats.due += 1;
        else if (t.status === "IN_PROGRESS") stats.inProgress += 1;
        else stats.pending += 1;
    }

    return stats;
};

export const getOrgWorkOverview = async (orgId, { status, ticketId } = {}) => {
    const query = { organizationId: orgId };
    if (status && status !== "ALL") query.status = status;
    if (ticketId) query.ticketId = ticketId;

    const tasks = await populateTask(
        WorkTask.find(query).sort({ createdAt: -1 })
    ).lean();

    return {
        tasks,
        stats: computeStats(tasks),
    };
};

export const createOrgWorkTask = async (orgId, payload) => {
    const assignee = await EmployeeDataSave.findOne({
        _id: payload.assigneeId,
        organizationId: orgId,
        isActive: true,
    }).lean();

    if (!assignee) {
        throw new AppError("Selected assignee was not found.", 404);
    }

    const parsedDueDate = new Date(payload.dueDate);
    if (Number.isNaN(parsedDueDate.getTime())) {
        throw new AppError("Invalid due date.", 400);
    }

    const { ticketId, accountableHeadId } = await resolveAccountableHead(
        orgId,
        assignee,
        payload.ticketId || null
    );

    let departmentName = assignee.department;
    if (ticketId) {
        const ticketDoc = await HierarchyTicket.findById(ticketId)
            .select("title")
            .lean();
        if (ticketDoc?.title) departmentName = ticketDoc.title;
    }

    const taskKey = await generateTaskKey(orgId, departmentName);

    const created = await WorkTask.create({
        organizationId: orgId,
        taskKey,
        ticketId,
        department: departmentName,
        title: payload.title,
        description: payload.description || "",
        assigneeId: assignee._id,
        assigneeRole: assignee.role,
        accountableHeadId,
        status: payload.status || "PENDING",
        priority: payload.priority || "MEDIUM",
        dueDate: parsedDueDate,
        blockerNote: payload.status === "PROBLEM" ? payload.blockerNote || "" : "",
        completedAt: payload.status === "COMPLETED" ? new Date() : null,
    });

    return populateTask(WorkTask.findById(created._id)).lean();
};

export const updateOrgWorkTask = async (orgId, taskId, payload) => {
    const task = await WorkTask.findOne({ _id: taskId, organizationId: orgId });
    if (!task) {
        throw new AppError("Work task not found.", 404);
    }

    if (payload.title !== undefined) task.title = payload.title;
    if (payload.description !== undefined) task.description = payload.description;
    if (payload.priority !== undefined) task.priority = payload.priority;
    if (payload.blockerNote !== undefined) task.blockerNote = payload.blockerNote;

    if (payload.dueDate !== undefined) {
        const parsed = new Date(payload.dueDate);
        if (Number.isNaN(parsed.getTime())) {
            throw new AppError("Invalid due date.", 400);
        }
        task.dueDate = parsed;
    }

    if (payload.status !== undefined) {
        task.status = payload.status;
        task.completedAt = payload.status === "COMPLETED" ? new Date() : null;
    }

    if (payload.assigneeId !== undefined) {
        const nextAssignee = await EmployeeDataSave.findOne({
            _id: payload.assigneeId,
            organizationId: orgId,
            isActive: true,
        }).lean();
        if (!nextAssignee) {
            throw new AppError("Selected assignee was not found.", 404);
        }
        const { ticketId, accountableHeadId } = await resolveAccountableHead(
            orgId,
            nextAssignee,
            task.ticketId
        );
        task.assigneeId = nextAssignee._id;
        task.assigneeRole = nextAssignee.role;
        task.ticketId = ticketId;
        task.accountableHeadId = accountableHeadId;
    }

    await task.save();
    return populateTask(WorkTask.findById(task._id)).lean();
};

export const deleteOrgWorkTask = async (orgId, taskId) => {
    const deleted = await WorkTask.findOneAndDelete({
        _id: taskId,
        organizationId: orgId,
    });
    if (!deleted) {
        throw new AppError("Work task not found.", 404);
    }
    return { deletedId: deleted._id };
};
