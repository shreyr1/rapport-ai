import React, { useCallback, useEffect, useMemo, useState } from "react";
import teamService from "../../../services/teamService";
import { useToast } from "../../../context/ToastContext";
import WorkDepartmentTicketCard, {
    getEffectiveStatus,
} from "../../dashboardOtherSection/Organisation/WorkDepartmentTicketCard";
import WorkAssignPanel from "../../dashboardOtherSection/Organisation/WorkAssignPanel";
import WorkDepartmentBoardModal from "../../dashboardOtherSection/Organisation/WorkDepartmentBoardModal";

const pad2 = (num) => String(num ?? 0).padStart(2, "0");

const STATUS_META = {
    PENDING: { label: "Pending", pill: "bg-zinc-100 text-zinc-700 border-zinc-200" },
    IN_PROGRESS: { label: "In Process", pill: "bg-sky-50 text-sky-700 border-sky-200" },
    COMPLETED: { label: "Completed", pill: "bg-emerald-50 text-emerald-700 border-emerald-200" },
    DUE: { label: "Due", pill: "bg-amber-50 text-amber-800 border-amber-200" },
    PROBLEM: { label: "Problem", pill: "bg-red-50 text-red-700 border-red-200" },
};

const PRIORITY_BADGE = {
    LOW: "bg-zinc-100 text-zinc-600",
    MEDIUM: "bg-sky-50 text-sky-700",
    HIGH: "bg-amber-50 text-amber-700",
    CRITICAL: "bg-red-50 text-red-700",
};

const formatDate = (dateStr) => {
    if (!dateStr) return "—";
    const d = new Date(dateStr);
    if (Number.isNaN(d.getTime())) return "—";
    return d.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
    });
};

const WorkManagementSection = () => {
    const toast = useToast();
    const showToast = useCallback(
        (msg, type = "info") => {
            if (type === "success") toast.success(msg);
            else if (type === "error") toast.error(msg);
            else toast(msg);
        },
        [toast]
    );

    const [tickets, setTickets] = useState([]);
    const [members, setMembers] = useState([]);
    const [tasks, setTasks] = useState([]);
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);

    // Controls
    const [viewMode, setViewMode] = useState("tickets"); // "tickets" | "list"
    const [searchTerm, setSearchTerm] = useState("");
    const [statusFilter, setStatusFilter] = useState("ALL");
    const [activeTicketId, setActiveTicketId] = useState(null);

    const fetchWorkData = useCallback(async () => {
        try {
            const [workRes, hierarchyRes, membersRes] = await Promise.allSettled([
                teamService.getWorkOverview(),
                teamService.getHierarchyOverview(),
                teamService.getMembers(),
            ]);

            if (workRes.status === "fulfilled") {
                setTasks(workRes.value?.data?.tasks || []);
            }
            if (hierarchyRes.status === "fulfilled") {
                setTickets(hierarchyRes.value?.data?.tickets || []);
            }
            if (membersRes.status === "fulfilled") {
                setMembers(membersRes.value?.data?.members || []);
            }
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchWorkData();
    }, [fetchWorkData]);

    const stats = useMemo(() => {
        const s = { total: tasks.length, pending: 0, inProgress: 0, completed: 0, issues: 0 };
        for (const t of tasks) {
            const eff = getEffectiveStatus(t);
            if (eff === "COMPLETED") s.completed += 1;
            else if (eff === "DUE" || eff === "PROBLEM") s.issues += 1;
            else if (eff === "IN_PROGRESS") s.inProgress += 1;
            else s.pending += 1;
        }
        return s;
    }, [tasks]);

    const filteredTasks = useMemo(() => {
        const q = searchTerm.trim().toLowerCase();
        return tasks.filter((t) => {
            const eff = getEffectiveStatus(t);
            if (statusFilter !== "ALL" && eff !== statusFilter) return false;
            if (!q) return true;
            return (
                t.title?.toLowerCase().includes(q) ||
                t.taskKey?.toLowerCase().includes(q) ||
                t.department?.toLowerCase().includes(q) ||
                t.assigneeId?.name?.toLowerCase().includes(q) ||
                t.accountableHeadId?.name?.toLowerCase().includes(q)
            );
        });
    }, [tasks, searchTerm, statusFilter]);

    const filteredTickets = useMemo(() => {
        const q = searchTerm.trim().toLowerCase();
        if (!q) return tickets;
        return tickets.filter(
            (t) =>
                t.title?.toLowerCase().includes(q) ||
                t.departmentLeadId?.name?.toLowerCase().includes(q)
        );
    }, [tickets, searchTerm]);

    const tasksByTicketId = useMemo(() => {
        const map = new Map();
        for (const t of tasks) {
            const key = String(t.ticketId?._id || t.ticketId || "unassigned");
            if (!map.has(key)) map.set(key, []);
            map.get(key).push(t);
        }
        return map;
    }, [tasks]);

    const activeTicket = useMemo(
        () => tickets.find((t) => t._id === activeTicketId) || null,
        [tickets, activeTicketId]
    );

    const handleAssignWork = async (payload) => {
        setSubmitting(true);
        try {
            const res = await teamService.createWorkTask(payload);
            const created = res.data?.task;
            if (created) {
                setTasks((prev) => [created, ...prev]);
            }
            showToast(res.data?.message || "Work assigned.", "success");
            return true;
        } catch (err) {
            showToast(
                err?.response?.data?.message || "Could not assign work.",
                "error"
            );
            return false;
        } finally {
            setSubmitting(false);
        }
    };

    const handleUpdateStatus = async (taskId, nextStatus) => {
        // Optimistic update for instant Jira feel
        setTasks((prev) =>
            prev.map((t) => (t._id === taskId ? { ...t, status: nextStatus } : t))
        );
        try {
            const res = await teamService.updateWorkTask(taskId, {
                status: nextStatus,
            });
            const updated = res.data?.task;
            if (updated) {
                setTasks((prev) =>
                    prev.map((t) => (t._id === updated._id ? updated : t))
                );
            }
        } catch (err) {
            showToast(
                err?.response?.data?.message || "Could not update task status.",
                "error"
            );
            fetchWorkData();
        }
    };

    const handleDeleteTask = async (taskId) => {
        try {
            await teamService.deleteWorkTask(taskId);
            setTasks((prev) => prev.filter((t) => t._id !== taskId));
            showToast("Task deleted.", "success");
        } catch (err) {
            showToast(
                err?.response?.data?.message || "Could not delete task.",
                "error"
            );
        }
    };

    return (
        <div className="space-y-4">
            {/* Header Row (Exact same font size as Create Teams & Hierarchy Management) */}
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
                <div>
                    <h1 className="text-2xl sm:text-[28px] font-bold text-zinc-900 tracking-tight">
                        Work Management
                    </h1>
                    <p className="text-xs sm:text-sm text-zinc-500 mt-1">
                        Assign department deliverables, track status, and trace accountability across your hierarchy.
                    </p>
                </div>

                <div className="flex items-center gap-2">
                    <div className="relative w-full sm:w-56">
                        <svg
                            className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2"
                            fill="none"
                            viewBox="0 0 24 24"
                            stroke="currentColor"
                            strokeWidth={2}
                        >
                            <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                d="M21 21l-4.35-4.35M11 19a8 8 0 100-16 8 8 0 000 16z"
                            />
                        </svg>
                        <input
                            type="text"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            placeholder="Search tasks or teams..."
                            className="w-full rounded-lg border border-zinc-200 bg-white pl-8 pr-3 py-1.5 text-xs text-zinc-800 placeholder:text-zinc-400 focus:outline-none focus:border-zinc-400"
                        />
                    </div>

                    <select
                        value={statusFilter}
                        onChange={(e) => {
                            setStatusFilter(e.target.value);
                            if (e.target.value !== "ALL") setViewMode("list");
                        }}
                        className="rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-medium text-zinc-700 focus:outline-none focus:border-zinc-400 cursor-pointer"
                    >
                        <option value="ALL">All Status</option>
                        <option value="PENDING">Pending</option>
                        <option value="IN_PROGRESS">In Process</option>
                        <option value="COMPLETED">Completed</option>
                        <option value="DUE">Due</option>
                        <option value="PROBLEM">Problem</option>
                    </select>
                </div>
            </div>

            {/* 5-Stat Flat Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 rounded-xl border border-zinc-200 bg-white px-4 py-3">
                {[
                    { label: "Total Tasks", value: pad2(stats.total), tone: "text-zinc-900" },
                    { label: "Pending", value: pad2(stats.pending), tone: "text-zinc-900" },
                    { label: "In Process", value: pad2(stats.inProgress), tone: "text-sky-700" },
                    { label: "Completed", value: pad2(stats.completed), tone: "text-emerald-700" },
                    {
                        label: "Due / Problem",
                        value: pad2(stats.issues),
                        tone: stats.issues > 0 ? "text-red-600" : "text-zinc-900",
                    },
                ].map((item) => (
                    <div key={item.label} className="min-w-0">
                        <p className="text-[11px] text-zinc-500 truncate">{item.label}</p>
                        <p className={`text-base font-bold leading-tight mt-0.5 ${item.tone}`}>
                            {item.value}
                        </p>
                    </div>
                ))}
            </div>

            {/* Equal-Height Left Board & Right Assign Work Panel */}
            <div className="grid grid-cols-1 lg:grid-cols-[1fr_340px] gap-4 items-stretch">
                {/* LEFT: Department Tickets or Jira Task List */}
                <div className="h-[calc(100vh-14.5rem)] min-h-[480px] rounded-xl border border-zinc-200 bg-white/75 flex flex-col overflow-hidden">
                    {/* View Switcher Bar */}
                    <div className="px-4 py-2.5 border-b border-zinc-200 bg-white flex items-center justify-between gap-2 shrink-0">
                        <div className="flex items-center gap-1.5">
                            <button
                                type="button"
                                onClick={() => setViewMode("tickets")}
                                className={`px-3 py-1 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
                                    viewMode === "tickets"
                                        ? "bg-zinc-900 text-white"
                                        : "text-zinc-600 hover:bg-zinc-100"
                                }`}
                            >
                                Department Tickets ({tickets.length})
                            </button>
                            <button
                                type="button"
                                onClick={() => setViewMode("list")}
                                className={`px-3 py-1 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
                                    viewMode === "list"
                                        ? "bg-zinc-900 text-white"
                                        : "text-zinc-600 hover:bg-zinc-100"
                                }`}
                            >
                                All Tasks ({filteredTasks.length})
                            </button>
                        </div>

                        <span className="text-[11px] text-zinc-400 hidden sm:inline">
                            {viewMode === "tickets"
                                ? "Click a team ticket to open its Jira board"
                                : "Escalation follows your Hierarchy Management tree"}
                        </span>
                    </div>

                    {/* Content Area */}
                    <div className="flex-1 overflow-y-auto no-scrollbar p-4">
                        {loading ? (
                            <div className="h-full flex items-center justify-center text-xs text-zinc-400">
                                Loading...
                            </div>
                        ) : viewMode === "tickets" ? (
                            filteredTickets.length === 0 ? (
                                <div className="h-full flex items-center justify-center text-xs text-zinc-400 text-center px-4">
                                    No team tickets yet. Create teams in Hierarchy Management first, or switch to All Tasks.
                                </div>
                            ) : (
                                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
                                    {filteredTickets.map((ticket) => (
                                        <WorkDepartmentTicketCard
                                            key={ticket._id}
                                            ticket={ticket}
                                            tasks={tasksByTicketId.get(String(ticket._id)) || []}
                                            onOpen={(t) => setActiveTicketId(t._id)}
                                        />
                                    ))}
                                </div>
                            )
                        ) : filteredTasks.length === 0 ? (
                            <div className="h-full flex items-center justify-center text-xs text-zinc-400">
                                No tasks found. Assign work from the right panel.
                            </div>
                        ) : (
                            <div className="space-y-2">
                                {filteredTasks.map((task) => {
                                    const effStatus = getEffectiveStatus(task);
                                    const meta =
                                        STATUS_META[effStatus] || STATUS_META.PENDING;
                                    const assignee = task.assigneeId || {};
                                    const head = task.accountableHeadId || null;

                                    return (
                                        <div
                                            key={task._id}
                                            className="rounded-lg border border-zinc-200 bg-white px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                                        >
                                            <div className="min-w-0 space-y-1">
                                                <div className="flex items-center gap-2 flex-wrap">
                                                    <span className="text-[11px] font-bold text-zinc-500">
                                                        {task.taskKey}
                                                    </span>
                                                    <span className="text-xs font-semibold text-zinc-900">
                                                        {task.title}
                                                    </span>
                                                    <span
                                                        className={`px-1.5 py-0.5 rounded text-[10px] font-semibold ${
                                                            PRIORITY_BADGE[task.priority] ||
                                                            PRIORITY_BADGE.MEDIUM
                                                        }`}
                                                    >
                                                        {task.priority}
                                                    </span>
                                                </div>

                                                <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-zinc-500">
                                                    <span>{task.department}</span>
                                                    <span>
                                                        Assignee:{" "}
                                                        <strong className="font-medium text-zinc-700">
                                                            {assignee.name || "—"}
                                                        </strong>{" "}
                                                        ({task.assigneeRole?.replace(/s$/, "")})
                                                    </span>
                                                    <span>
                                                        Head:{" "}
                                                        <strong className="font-medium text-zinc-700">
                                                            {head
                                                                ? `${head.name} (${head.role?.replace(/s$/, "")})`
                                                                : "Org Admin"}
                                                        </strong>
                                                    </span>
                                                    <span>Due: {formatDate(task.dueDate)}</span>
                                                </div>

                                                {task.blockerNote && effStatus === "PROBLEM" && (
                                                    <p className="text-[11px] text-red-700">
                                                        Problem: {task.blockerNote}
                                                    </p>
                                                )}
                                            </div>

                                            <div className="flex items-center gap-2 shrink-0">
                                                <select
                                                    value={effStatus}
                                                    onChange={(e) =>
                                                        handleUpdateStatus(task._id, e.target.value)
                                                    }
                                                    className={`rounded-lg border px-2 py-1 text-[11px] font-semibold focus:outline-none cursor-pointer ${meta.pill}`}
                                                >
                                                    <option value="PENDING">Pending</option>
                                                    <option value="IN_PROGRESS">In Process</option>
                                                    <option value="COMPLETED">Completed</option>
                                                    <option value="DUE">Due</option>
                                                    <option value="PROBLEM">Problem</option>
                                                </select>

                                                <button
                                                    type="button"
                                                    onClick={() => handleDeleteTask(task._id)}
                                                    className="px-2 py-1 rounded-lg border border-zinc-200 text-zinc-400 hover:text-red-600 hover:border-red-200 text-xs cursor-pointer"
                                                    title="Delete task"
                                                >
                                                    ×
                                                </button>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </div>
                </div>

                {/* RIGHT: Assign Work Panel (exact same height as left board) */}
                <div className="h-[calc(100vh-14.5rem)] min-h-[480px]">
                    <WorkAssignPanel
                        tickets={tickets}
                        members={members}
                        submitting={submitting}
                        onAssignWork={handleAssignWork}
                    />
                </div>
            </div>

            {/* Full-Screen Jira Board Modal for Clicked Department Ticket */}
            {activeTicket && (
                <WorkDepartmentBoardModal
                    ticket={activeTicket}
                    tasks={tasksByTicketId.get(String(activeTicket._id)) || []}
                    onClose={() => setActiveTicketId(null)}
                    onUpdateStatus={handleUpdateStatus}
                    onDeleteTask={handleDeleteTask}
                />
            )}
        </div>
    );
};

export default WorkManagementSection;
