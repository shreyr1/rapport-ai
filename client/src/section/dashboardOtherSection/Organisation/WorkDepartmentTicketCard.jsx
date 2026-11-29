import React from "react";
import { TICKET_THEME_STYLES } from "./HierarchyTicketCard";

export const getEffectiveStatus = (task) => {
    if (!task) return "PENDING";
    if (task.status === "COMPLETED" || task.status === "PROBLEM") {
        return task.status;
    }
    if (task.status === "DUE") return "DUE";
    if (task.dueDate && new Date(task.dueDate).getTime() < Date.now()) {
        return "DUE";
    }
    return task.status || "PENDING";
};

const WorkDepartmentTicketCard = ({ ticket, tasks = [], onOpen }) => {
    const theme =
        TICKET_THEME_STYLES[ticket.themeColor] || TICKET_THEME_STYLES.lime;
    const lead = ticket.departmentLeadId || {};

    let pending = 0;
    let inProgress = 0;
    let completed = 0;
    let attention = 0;

    for (const t of tasks) {
        const eff = getEffectiveStatus(t);
        if (eff === "COMPLETED") completed += 1;
        else if (eff === "DUE" || eff === "PROBLEM") attention += 1;
        else if (eff === "IN_PROGRESS") inProgress += 1;
        else pending += 1;
    }

    return (
        <div
            onClick={() => onOpen(ticket)}
            className={`rounded-t-xl rounded-b-none border p-3.5 cursor-pointer transition-colors select-none ${theme.cardBg} ${theme.cardBorder} hover:border-zinc-400`}
        >
            {/* Header */}
            <div className="flex items-start justify-between gap-2">
                <div className="flex items-start gap-2.5 min-w-0">
                    <div
                        className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${theme.iconBg} ${theme.iconText}`}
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
                        <h3
                            className={`text-sm font-semibold leading-tight truncate ${theme.titleText}`}
                            title={ticket.title}
                        >
                            {ticket.title}
                        </h3>
                        <p className={`text-[11px] truncate mt-0.5 ${theme.subText}`}>
                            Head: {lead.name || "—"}
                        </p>
                    </div>
                </div>

                {attention > 0 && (
                    <span className="shrink-0 px-1.5 py-0.5 rounded-md bg-red-600 text-white text-[10px] font-semibold">
                        {attention} alert
                    </span>
                )}
            </div>

            {/* Jira Status Counts */}
            <div className="mt-3 flex flex-wrap items-center gap-1.5 text-[11px]">
                <span className={`px-1.5 py-0.5 rounded-md font-medium ${theme.badgeBg}`}>
                    Pending {pending}
                </span>
                <span className={`px-1.5 py-0.5 rounded-md font-medium ${theme.badgeBg}`}>
                    Process {inProgress}
                </span>
                <span className={`px-1.5 py-0.5 rounded-md font-medium ${theme.badgeBg}`}>
                    Done {completed}
                </span>
            </div>

            {/* Footer */}
            <div className="mt-3.5 pt-2.5 border-t border-black/10 flex items-center justify-between text-[11px] font-medium">
                <span className={theme.subText}>
                    {tasks.length} {tasks.length === 1 ? "task" : "tasks"}
                </span>
                <span className={`flex items-center gap-1.5 ${theme.titleText}`}>
                    <span className={`w-2 h-2 rounded-full ${theme.dot}`} />
                    Open Board
                </span>
            </div>
        </div>
    );
};

export default WorkDepartmentTicketCard;
