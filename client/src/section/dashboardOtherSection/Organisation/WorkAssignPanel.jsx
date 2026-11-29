import React, { useEffect, useMemo, useState } from "react";

const ROLE_OPTIONS = [
    { value: "Department Leads", label: "Department Heads" },
    { value: "Product Managers", label: "Product Managers" },
    { value: "Tech Leads", label: "Tech Leads" },
    { value: "Developers", label: "Developers" },
];

const PRIORITY_OPTIONS = [
    { value: "LOW", label: "Low" },
    { value: "MEDIUM", label: "Medium" },
    { value: "HIGH", label: "High" },
    { value: "CRITICAL", label: "Critical" },
];

const STATUS_OPTIONS = [
    { value: "PENDING", label: "Pending" },
    { value: "IN_PROGRESS", label: "In Process" },
    { value: "PROBLEM", label: "Problem" },
];

const getDefaultDueDate = () => {
    const d = new Date();
    d.setDate(d.getDate() + 5);
    return d.toISOString().split("T")[0];
};

const WorkAssignPanel = ({
    tickets = [],
    members = [],
    submitting = false,
    onAssignWork,
}) => {
    const [selectedTicketId, setSelectedTicketId] = useState("");
    const [selectedRole, setSelectedRole] = useState("Department Leads");
    const [assigneeId, setAssigneeId] = useState("");
    const [title, setTitle] = useState("");
    const [description, setDescription] = useState("");
    const [dueDate, setDueDate] = useState(getDefaultDueDate);
    const [priority, setPriority] = useState("MEDIUM");
    const [status, setStatus] = useState("PENDING");
    const [blockerNote, setBlockerNote] = useState("");

    // Default to first team ticket if available
    useEffect(() => {
        if (!selectedTicketId && tickets.length > 0) {
            setSelectedTicketId(tickets[0]._id);
        }
    }, [tickets, selectedTicketId]);

    const activeTicket = useMemo(
        () => tickets.find((t) => t._id === selectedTicketId) || null,
        [tickets, selectedTicketId]
    );

    // Build list of eligible assignees for the chosen ticket + role
    const eligibleAssignees = useMemo(() => {
        if (activeTicket) {
            if (selectedRole === "Department Leads") {
                return activeTicket.departmentLeadId
                    ? [activeTicket.departmentLeadId]
                    : [];
            }
            return (activeTicket.members || [])
                .filter((m) => m.role === selectedRole && m.employeeId?._id)
                .map((m) => m.employeeId);
        }
        return members.filter((m) => m.role === selectedRole);
    }, [activeTicket, selectedRole, members]);

    // Auto-select first eligible assignee when role or ticket changes
    useEffect(() => {
        if (eligibleAssignees.length > 0) {
            const exists = eligibleAssignees.some(
                (e) => String(e._id) === String(assigneeId)
            );
            if (!exists) setAssigneeId(String(eligibleAssignees[0]._id));
        } else {
            setAssigneeId("");
        }
    }, [eligibleAssignees, assigneeId]);

    // Preview who is accountable (responsible head) for the selected assignee
    const accountablePreview = useMemo(() => {
        if (!assigneeId) return null;
        if (selectedRole === "Department Leads") {
            return { name: "Organisation Admin", role: "Top Level" };
        }
        if (!activeTicket) return null;

        const entry = (activeTicket.members || []).find(
            (m) => String(m.employeeId?._id || m.employeeId) === String(assigneeId)
        );
        const head = entry?.reportsToId || activeTicket.departmentLeadId;
        if (!head) return null;

        return {
            name: head.name || "Department Head",
            role: head.role ? head.role.replace(/s$/, "") : "Department Head",
        };
    }, [assigneeId, selectedRole, activeTicket]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!assigneeId || !title.trim() || !dueDate) return;

        const ok = await onAssignWork({
            ticketId: selectedTicketId || null,
            assigneeId,
            title: title.trim(),
            description: description.trim(),
            dueDate,
            priority,
            status,
            blockerNote: status === "PROBLEM" ? blockerNote.trim() : "",
        });

        if (ok) {
            setTitle("");
            setDescription("");
            setBlockerNote("");
            setStatus("PENDING");
            setPriority("MEDIUM");
        }
    };

    return (
        <aside className="w-full h-full rounded-xl border border-zinc-200 bg-white flex flex-col overflow-hidden">
            <div className="px-3.5 py-3 border-b border-zinc-200 shrink-0">
                <h2 className="text-xs font-bold uppercase tracking-wider text-zinc-800">
                    Assign Work
                </h2>
            </div>

            <form
                onSubmit={handleSubmit}
                className="flex-1 overflow-y-auto no-scrollbar p-3.5 space-y-3"
            >
                {/* Team / Department */}
                <div>
                    <label className="block text-[11px] font-medium text-zinc-600 mb-1">
                        Team / Department
                    </label>
                    <select
                        value={selectedTicketId}
                        onChange={(e) => setSelectedTicketId(e.target.value)}
                        className="w-full rounded-lg border border-zinc-300 bg-zinc-50 px-2.5 py-2 text-xs font-medium text-zinc-900 focus:outline-none focus:border-zinc-500 cursor-pointer"
                    >
                        {tickets.map((t) => (
                            <option key={t._id} value={t._id}>
                                {t.title}
                            </option>
                        ))}
                        <option value="">All Members (No Team)</option>
                    </select>
                </div>

                {/* Role Level */}
                <div>
                    <label className="block text-[11px] font-medium text-zinc-600 mb-1">
                        Assign To Level
                    </label>
                    <select
                        value={selectedRole}
                        onChange={(e) => setSelectedRole(e.target.value)}
                        className="w-full rounded-lg border border-zinc-300 bg-zinc-50 px-2.5 py-2 text-xs font-medium text-zinc-900 focus:outline-none focus:border-zinc-500 cursor-pointer"
                    >
                        {ROLE_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                                {opt.label}
                            </option>
                        ))}
                    </select>
                </div>

                {/* Assignee */}
                <div>
                    <label className="block text-[11px] font-medium text-zinc-600 mb-1">
                        Assignee
                    </label>
                    <select
                        value={assigneeId}
                        onChange={(e) => setAssigneeId(e.target.value)}
                        disabled={eligibleAssignees.length === 0}
                        className="w-full rounded-lg border border-zinc-300 bg-white px-2.5 py-2 text-xs font-medium text-zinc-900 focus:outline-none focus:border-zinc-500 disabled:bg-zinc-100 disabled:text-zinc-400 cursor-pointer"
                    >
                        {eligibleAssignees.length === 0 ? (
                            <option value="">
                                No {selectedRole.toLowerCase()} in this team
                            </option>
                        ) : (
                            eligibleAssignees.map((emp) => (
                                <option key={emp._id} value={emp._id}>
                                    {emp.name} ({emp.jobId})
                                </option>
                            ))
                        )}
                    </select>

                    {accountablePreview && (
                        <p className="mt-1 text-[11px] text-zinc-500">
                            Responsible Head:{" "}
                            <span className="font-semibold text-zinc-800">
                                {accountablePreview.name}
                            </span>{" "}
                            ({accountablePreview.role})
                        </p>
                    )}
                </div>

                {/* Task Title */}
                <div>
                    <label className="block text-[11px] font-medium text-zinc-600 mb-1">
                        Task Title
                    </label>
                    <input
                        type="text"
                        required
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        placeholder="e.g. Build Auth API rate limiter"
                        className="w-full rounded-lg border border-zinc-200 bg-white px-2.5 py-2 text-xs text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:border-zinc-400"
                    />
                </div>

                {/* Description */}
                <div>
                    <label className="block text-[11px] font-medium text-zinc-600 mb-1">
                        Details
                    </label>
                    <textarea
                        rows={2}
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                        placeholder="Deliverables or acceptance notes..."
                        className="w-full rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:border-zinc-400 resize-none"
                    />
                </div>

                {/* Last Date + Priority */}
                <div className="grid grid-cols-2 gap-2">
                    <div>
                        <label className="block text-[11px] font-medium text-zinc-600 mb-1">
                            Last Date
                        </label>
                        <input
                            type="date"
                            required
                            value={dueDate}
                            onChange={(e) => setDueDate(e.target.value)}
                            className="w-full rounded-lg border border-zinc-200 bg-white px-2 py-1.5 text-xs text-zinc-900 focus:outline-none focus:border-zinc-400"
                        />
                    </div>
                    <div>
                        <label className="block text-[11px] font-medium text-zinc-600 mb-1">
                            Priority
                        </label>
                        <select
                            value={priority}
                            onChange={(e) => setPriority(e.target.value)}
                            className="w-full rounded-lg border border-zinc-200 bg-white px-2 py-1.5 text-xs text-zinc-900 focus:outline-none focus:border-zinc-400 cursor-pointer"
                        >
                            {PRIORITY_OPTIONS.map((p) => (
                                <option key={p.value} value={p.value}>
                                    {p.label}
                                </option>
                            ))}
                        </select>
                    </div>
                </div>

                {/* Status */}
                <div>
                    <label className="block text-[11px] font-medium text-zinc-600 mb-1">
                        Status
                    </label>
                    <select
                        value={status}
                        onChange={(e) => setStatus(e.target.value)}
                        className="w-full rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs text-zinc-900 focus:outline-none focus:border-zinc-400 cursor-pointer"
                    >
                        {STATUS_OPTIONS.map((s) => (
                            <option key={s.value} value={s.value}>
                                {s.label}
                            </option>
                        ))}
                    </select>
                </div>

                {status === "PROBLEM" && (
                    <div>
                        <label className="block text-[11px] font-medium text-red-600 mb-1">
                            Problem / Blocker Note
                        </label>
                        <input
                            type="text"
                            value={blockerNote}
                            onChange={(e) => setBlockerNote(e.target.value)}
                            placeholder="What is blocking this task?"
                            className="w-full rounded-lg border border-red-300 bg-red-50/40 px-2.5 py-1.5 text-xs text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:border-red-400"
                        />
                    </div>
                )}

                <button
                    type="submit"
                    disabled={submitting || !assigneeId || !title.trim()}
                    className="w-full py-2 rounded-lg bg-zinc-900 text-white text-xs font-semibold hover:bg-zinc-800 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer transition-colors"
                >
                    {submitting ? "Assigning..." : "Assign Work"}
                </button>
            </form>
        </aside>
    );
};

export default WorkAssignPanel;
