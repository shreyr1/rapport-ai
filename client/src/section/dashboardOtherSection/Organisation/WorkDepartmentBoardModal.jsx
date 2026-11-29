import React, { useEffect, useState } from "react";
import { TICKET_THEME_STYLES } from "./HierarchyTicketCard";
import { getEffectiveStatus } from "./WorkDepartmentTicketCard";

const JIRA_COLUMNS = [
    { id: "PENDING", label: "Pending", dot: "bg-zinc-400" },
    { id: "IN_PROGRESS", label: "In Process", dot: "bg-sky-500" },
    { id: "COMPLETED", label: "Completed", dot: "bg-emerald-500" },
    { id: "DUE", label: "Due", dot: "bg-amber-500" },
    { id: "PROBLEM", label: "Problem", dot: "bg-red-500" },
];

const PRIORITY_STYLE = {
    LOW: "bg-zinc-100 text-zinc-600",
    MEDIUM: "bg-sky-50 text-sky-700",
    HIGH: "bg-amber-50 text-amber-700",
    CRITICAL: "bg-red-50 text-red-700",
};

const formatDate = (dateStr) => {
    if (!dateStr) return "—";
    const d = new Date(dateStr);
    if (Number.isNaN(d.getTime())) return "—";
    return d.toLocaleDateString("en-IN", { day: "2-digit", month: "short" });
};

const WorkDepartmentBoardModal = ({
    ticket,
    tasks = [],
    onClose,
    onUpdateStatus,
    onDeleteTask,
}) => {
    const [draggingTaskId, setDraggingTaskId] = useState(null);
    const [hoverCol, setHoverCol] = useState(null);

    useEffect(() => {
        const handleKey = (e) => {
            if (e.key === "Escape") onClose();
        };
        window.addEventListener("keydown", handleKey);
        return () => window.removeEventListener("keydown", handleKey);
    }, [onClose]);

    if (!ticket) return null;

    const theme =
        TICKET_THEME_STYLES[ticket.themeColor] || TICKET_THEME_STYLES.lime;
    const lead = ticket.departmentLeadId || {};

    const handleDropOnColumn = (e, colId) => {
        e.preventDefault();
        setHoverCol(null);
        const taskId = e.dataTransfer.getData("text/plain") || draggingTaskId;
        setDraggingTaskId(null);
        if (!taskId) return;
        const found = tasks.find((t) => t._id === taskId);
        if (!found || found.status === colId) return;
        onUpdateStatus(taskId, colId);
    };

    return (
        <div className="fixed inset-0 z-50 flex flex-col bg-zinc-50">
            {/* Top Bar */}
            <header className="px-6 py-3.5 border-b border-zinc-200 bg-white flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3 min-w-0">
                    <div
                        className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${theme.iconBg} ${theme.iconText}`}
                    >
                        <svg
                            className="w-4 h-4"
                            fill="none"
                            viewBox="0 0 24 24"
                            stroke="currentColor"
                            strokeWidth={2}
                        >
                            <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"
                            />
                        </svg>
                    </div>
                    <div className="min-w-0">
                        <div className="flex items-center gap-2">
                            <h2 className="text-base font-bold text-zinc-900 truncate">
                                {ticket.title} — Work Board
                            </h2>
                            <span className={`px-2 py-0.5 rounded-md text-[11px] font-medium ${theme.badgeBg}`}>
                                {tasks.length} tasks
                            </span>
                        </div>
                        <p className="text-xs text-zinc-500 truncate">
                            Department Head: {lead.name || "—"} · Drag cards across columns to update status
                        </p>
                    </div>
                </div>

                <button
                    type="button"
                    onClick={onClose}
                    className="px-3.5 py-1.5 rounded-lg bg-zinc-900 text-white text-xs font-medium hover:bg-zinc-800 cursor-pointer"
                >
                    Close
                </button>
            </header>

            {/* 5-Column Jira Board */}
            <div className="flex-1 overflow-x-auto p-5">
                <div className="grid grid-cols-5 gap-3.5 min-w-[1120px] h-full">
                    {JIRA_COLUMNS.map((col) => {
                        const colTasks = tasks.filter(
                            (t) => getEffectiveStatus(t) === col.id
                        );
                        return (
                            <div
                                key={col.id}
                                onDragOver={(e) => {
                                    e.preventDefault();
                                    if (hoverCol !== col.id) setHoverCol(col.id);
                                }}
                                onDragLeave={() => setHoverCol(null)}
                                onDrop={(e) => handleDropOnColumn(e, col.id)}
                                className={`rounded-xl border flex flex-col overflow-hidden transition-colors ${
                                    hoverCol === col.id
                                        ? "border-zinc-500 bg-zinc-100/80"
                                        : "border-zinc-200 bg-white"
                                }`}
                            >
                                {/* Column Header */}
                                <div className="px-3 py-2.5 border-b border-zinc-200 flex items-center justify-between bg-zinc-50/80">
                                    <span className="flex items-center gap-2 text-xs font-semibold text-zinc-800">
                                        <span className={`w-2 h-2 rounded-full ${col.dot}`} />
                                        {col.label}
                                    </span>
                                    <span className="text-[11px] font-semibold text-zinc-500">
                                        {colTasks.length}
                                    </span>
                                </div>

                                {/* Column Cards */}
                                <div className="flex-1 overflow-y-auto no-scrollbar p-2.5 space-y-2">
                                    {colTasks.length === 0 ? (
                                        <p className="py-8 text-center text-[11px] text-zinc-400">
                                            No tasks
                                        </p>
                                    ) : (
                                        colTasks.map((task) => {
                                            const assignee = task.assigneeId || {};
                                            const head = task.accountableHeadId || null;
                                            return (
                                                <div
                                                    key={task._id}
                                                    draggable
                                                    onDragStart={(e) => {
                                                        e.dataTransfer.setData("text/plain", task._id);
                                                        setDraggingTaskId(task._id);
                                                    }}
                                                    onDragEnd={() => {
                                                        setDraggingTaskId(null);
                                                        setHoverCol(null);
                                                    }}
                                                    className="rounded-lg border border-zinc-200 bg-white p-2.5 cursor-grab active:cursor-grabbing hover:border-zinc-400 space-y-2"
                                                >
                                                    <div className="flex items-center justify-between gap-1.5">
                                                        <span className="text-[10px] font-bold text-zinc-500">
                                                            {task.taskKey}
                                                        </span>
                                                        <div className="flex items-center gap-1.5">
                                                            <span
                                                                className={`px-1.5 py-0.5 rounded text-[10px] font-semibold ${
                                                                    PRIORITY_STYLE[task.priority] ||
                                                                    PRIORITY_STYLE.MEDIUM
                                                                }`}
                                                            >
                                                                {task.priority}
                                                            </span>
                                                            <button
                                                                type="button"
                                                                onClick={() => onDeleteTask(task._id)}
                                                                className="text-zinc-400 hover:text-red-600 cursor-pointer"
                                                                title="Delete task"
                                                            >
                                                                ×
                                                            </button>
                                                        </div>
                                                    </div>

                                                    <p className="text-xs font-semibold text-zinc-900 leading-snug">
                                                        {task.title}
                                                    </p>

                                                    {task.blockerNote && col.id === "PROBLEM" && (
                                                        <p className="text-[11px] text-red-700 bg-red-50 border border-red-200 rounded px-2 py-1">
                                                            {task.blockerNote}
                                                        </p>
                                                    )}

                                                    <div className="pt-1.5 border-t border-zinc-100 space-y-1 text-[11px]">
                                                        <div className="flex items-center justify-between gap-1 text-zinc-700">
                                                            <span className="truncate font-medium">
                                                                {assignee.name || "—"}
                                                            </span>
                                                            <span className="text-[10px] text-zinc-500 shrink-0">
                                                                Due {formatDate(task.dueDate)}
                                                            </span>
                                                        </div>
                                                        <p className="text-[10px] text-zinc-500 truncate">
                                                            Head:{" "}
                                                            <span className="font-medium text-zinc-700">
                                                                {head
                                                                    ? `${head.name} (${head.role?.replace(/s$/, "")})`
                                                                    : "Org Admin"}
                                                            </span>
                                                        </p>
                                                    </div>
                                                </div>
                                            );
                                        })
                                    )}
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>
        </div>
    );
};

export default WorkDepartmentBoardModal;
