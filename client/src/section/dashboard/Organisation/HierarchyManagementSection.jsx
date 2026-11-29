import React, { useCallback, useEffect, useMemo, useState } from "react";
import teamService from "../../../services/teamService";
import { useToast } from "../../../context/ToastContext";
import HierarchyTicketCard from "../../dashboardOtherSection/Organisation/HierarchyTicketCard";
import HierarchyPeoplePanel from "../../dashboardOtherSection/Organisation/HierarchyPeoplePanel";
import HierarchyFullScreenModal from "../../dashboardOtherSection/Organisation/HierarchyFullScreenModal";

const pad2 = (num) => String(num ?? 0).padStart(2, "0");

const HierarchyManagementSection = () => {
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
    const [stats, setStats] = useState({
        managers: 0,
        teams: 0,
        members: 0,
        unassignedTeams: 0,
    });
    const [assignedIds, setAssignedIds] = useState(new Set());
    const [loading, setLoading] = useState(true);

    const [ticketSearch, setTicketSearch] = useState("");
    const [themeFilter, setThemeFilter] = useState("all");
    const [filterOpen, setFilterOpen] = useState(false);
    const [selectedRole, setSelectedRole] = useState("Department Leads");

    const [draggingMember, setDraggingMember] = useState(null);
    const [isBoardDragOver, setIsBoardDragOver] = useState(false);
    const [activeTicketId, setActiveTicketId] = useState(null);

    const recomputeStats = useCallback(
        (nextTickets, sourceMembers = members) => {
            const nextAssigned = new Set();
            let assignedMembersCount = 0;
            for (const t of nextTickets) {
                const lid = t.departmentLeadId?._id || t.departmentLeadId;
                if (lid) nextAssigned.add(String(lid));
                for (const m of t.members || []) {
                    const eid = m.employeeId?._id || m.employeeId;
                    if (eid) {
                        nextAssigned.add(String(eid));
                        assignedMembersCount += 1;
                    }
                }
            }
            setAssignedIds(nextAssigned);

            const managersCount = sourceMembers.filter(
                (e) =>
                    e.role === "Department Leads" ||
                    e.role === "Product Managers" ||
                    e.role === "Tech Leads"
            ).length;
            const unassignedLeads = sourceMembers.filter(
                (e) =>
                    e.role === "Department Leads" && !nextAssigned.has(String(e._id))
            ).length;

            setStats({
                managers: managersCount,
                teams: nextTickets.length,
                members: assignedMembersCount + nextTickets.length,
                unassignedTeams: unassignedLeads,
            });
        },
        [members]
    );

    const updateTicketsState = useCallback(
        (updater) => {
            setTickets((prev) => {
                const nextTickets =
                    typeof updater === "function" ? updater(prev) : updater;
                recomputeStats(nextTickets);
                return nextTickets;
            });
        },
        [recomputeStats]
    );

    const fetchHierarchyData = useCallback(async () => {
        try {
            const [hierarchyResult, membersResult] = await Promise.allSettled([
                teamService.getHierarchyOverview(),
                teamService.getMembers(),
            ]);

            let loadedMembers = [];
            if (membersResult.status === "fulfilled") {
                loadedMembers = membersResult.value?.data?.members || [];
                setMembers(loadedMembers);
            } else {
                showToast(
                    membersResult.reason?.response?.data?.message ||
                        "Could not load team members.",
                    "error"
                );
            }

            if (hierarchyResult.status === "fulfilled") {
                const hData = hierarchyResult.value?.data || {};
                const loadedTickets = hData.tickets || [];
                setTickets(loadedTickets);
                setStats(
                    hData.stats || {
                        managers: 0,
                        teams: 0,
                        members: 0,
                        unassignedTeams: 0,
                    }
                );
                setAssignedIds(new Set((hData.assignedEmployeeIds || []).map(String)));
            } else {
                showToast(
                    hierarchyResult.reason?.response?.data?.message ||
                        "Could not load hierarchy tickets.",
                    "error"
                );
            }
        } finally {
            setLoading(false);
        }
    }, [showToast]);

    useEffect(() => {
        fetchHierarchyData();
    }, [fetchHierarchyData]);

    const activeTicket = useMemo(
        () => tickets.find((t) => t._id === activeTicketId) || null,
        [tickets, activeTicketId]
    );

    const filteredTickets = useMemo(() => {
        const q = ticketSearch.trim().toLowerCase();
        return tickets.filter((t) => {
            if (themeFilter !== "all" && t.themeColor !== themeFilter) return false;
            if (!q) return true;
            const leadName = t.departmentLeadId?.name?.toLowerCase() || "";
            const leadEmail = t.departmentLeadId?.workEmail?.toLowerCase() || "";
            return (
                t.title?.toLowerCase().includes(q) ||
                leadName.includes(q) ||
                leadEmail.includes(q)
            );
        });
    }, [tickets, ticketSearch, themeFilter]);

    const handleBoardDragOver = (e) => {
        e.preventDefault();
        e.dataTransfer.dropEffect = "copy";
        if (!isBoardDragOver) setIsBoardDragOver(true);
    };

    const handleBoardDragLeave = () => {
        setIsBoardDragOver(false);
    };

    const handleBoardDrop = async (e) => {
        e.preventDefault();
        setIsBoardDragOver(false);
        setDraggingMember(null);
        const raw = e.dataTransfer.getData("application/json");
        if (!raw) return;

        let payload;
        try {
            payload = JSON.parse(raw);
        } catch {
            return;
        }

        if (payload.role !== "Department Leads") {
            showToast(
                "Drop a Department Head here to create a ticket, or drop onto an existing ticket.",
                "info"
            );
            return;
        }

        try {
            const res = await teamService.createHierarchyTicket({
                departmentLeadId: payload.employeeId,
            });
            const created = res.data?.ticket;
            if (created) {
                updateTicketsState((prev) =>
                    prev.some((t) => t._id === created._id) ? prev : [...prev, created]
                );
            }
            showToast(res.data?.message || "Team ticket created.", "success");
        } catch (err) {
            showToast(
                err?.response?.data?.message || "Could not create team ticket.",
                "error"
            );
        }
    };

    const handleDropEmployeeOnTicket = async (ticket, payload) => {
        setDraggingMember(null);
        setIsBoardDragOver(false);
        if (!payload?.employeeId) return;
        if (payload.role === "Department Leads") {
            showToast(
                "Drop Department Heads on the board to create their own team ticket.",
                "info"
            );
            return;
        }

        try {
            const res = await teamService.assignHierarchyMember(ticket._id, {
                employeeId: payload.employeeId,
            });
            const updated = res.data?.ticket;
            if (updated) {
                const empIdStr = String(payload.employeeId);
                updateTicketsState((prev) =>
                    prev.map((t) => {
                        if (t._id === updated._id) return updated;
                        return {
                            ...t,
                            members: (t.members || []).filter(
                                (m) =>
                                    String(m.employeeId?._id || m.employeeId) !== empIdStr
                            ),
                        };
                    })
                );
            }
            showToast(
                res.data?.message || `${payload.name} assigned to ${ticket.title}.`,
                "success"
            );
        } catch (err) {
            showToast(
                err?.response?.data?.message || "Could not assign member.",
                "error"
            );
        }
    };

    const handleReparentMember = async (ticketId, employeeId, reportsToId) => {
        try {
            const res = await teamService.reparentHierarchyMember(ticketId, {
                employeeId,
                reportsToId,
            });
            const updated = res.data?.ticket;
            if (updated) {
                updateTicketsState((prev) =>
                    prev.map((t) => (t._id === updated._id ? updated : t))
                );
            }
            showToast(res.data?.message || "Reporting updated.", "success");
        } catch (err) {
            showToast(
                err?.response?.data?.message || "Could not update reporting.",
                "error"
            );
        }
    };

    const handleRemoveMember = async (ticketId, employeeId) => {
        try {
            const res = await teamService.removeHierarchyMember(ticketId, employeeId);
            const updated = res.data?.ticket;
            if (updated) {
                updateTicketsState((prev) =>
                    prev.map((t) => (t._id === updated._id ? updated : t))
                );
            }
            showToast(res.data?.message || "Member removed.", "success");
        } catch (err) {
            showToast(
                err?.response?.data?.message || "Could not remove member.",
                "error"
            );
        }
    };

    const handleUpdateTicketTheme = async (ticketId, themeColor) => {
        try {
            const res = await teamService.updateHierarchyTicket(ticketId, { themeColor });
            const updated = res.data?.ticket;
            if (updated) {
                updateTicketsState((prev) =>
                    prev.map((t) => (t._id === updated._id ? updated : t))
                );
            }
        } catch (err) {
            showToast(
                err?.response?.data?.message || "Could not update ticket color.",
                "error"
            );
        }
    };

    const handleDeleteTicket = async (ticket) => {
        try {
            await teamService.deleteHierarchyTicket(ticket._id);
            if (activeTicketId === ticket._id) setActiveTicketId(null);
            updateTicketsState((prev) => prev.filter((t) => t._id !== ticket._id));
            showToast(`Deleted ticket "${ticket.title}".`, "success");
        } catch (err) {
            showToast(
                err?.response?.data?.message || "Could not delete ticket.",
                "error"
            );
        }
    };

    return (
        <div className="space-y-4">
            {/* Header Row */}
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
                <div>
                    <h1 className="text-2xl sm:text-[28px] font-bold text-zinc-900 tracking-tight">
                        Hierarchy Management
                    </h1>
                    <p className="text-xs sm:text-sm text-zinc-500 mt-1">
                        Manage your organization&apos;s hierarchy and assign professionals to designated teams.
                    </p>
                </div>

                <div className="flex items-center gap-2">
                    <div className="relative w-full sm:w-60">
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
                            value={ticketSearch}
                            onChange={(e) => setTicketSearch(e.target.value)}
                            placeholder="Search teams..."
                            className="w-full rounded-lg border border-zinc-200 bg-white pl-8 pr-3 py-1.5 text-xs text-zinc-800 placeholder:text-zinc-400 focus:outline-none focus:border-zinc-400"
                        />
                    </div>

                    <div className="relative">
                        <button
                            type="button"
                            onClick={() => setFilterOpen((v) => !v)}
                            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                                themeFilter !== "all"
                                    ? "bg-zinc-900 text-white border-zinc-900"
                                    : "bg-white text-zinc-700 border-zinc-200 hover:bg-zinc-50"
                            }`}
                        >
                            <svg
                                className="w-3.5 h-3.5"
                                fill="none"
                                viewBox="0 0 24 24"
                                stroke="currentColor"
                                strokeWidth={2}
                            >
                                <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z"
                                />
                            </svg>
                            Filters
                        </button>

                        {filterOpen && (
                            <>
                                <div
                                    className="fixed inset-0 z-20"
                                    onClick={() => setFilterOpen(false)}
                                />
                                <div className="absolute right-0 mt-1 w-40 rounded-xl bg-white border border-zinc-200 py-1 z-30 text-xs">
                                    {[
                                        { id: "all", label: "All Tickets" },
                                        { id: "lime", label: "Lime" },
                                        { id: "sky", label: "Sky" },
                                        { id: "amber", label: "Amber" },
                                        { id: "pink", label: "Pink" },
                                    ].map((opt) => (
                                        <button
                                            key={opt.id}
                                            type="button"
                                            onClick={() => {
                                                setThemeFilter(opt.id);
                                                setFilterOpen(false);
                                            }}
                                            className={`w-full text-left px-3 py-1.5 hover:bg-zinc-50 cursor-pointer flex items-center justify-between ${
                                                themeFilter === opt.id
                                                    ? "font-semibold text-zinc-900"
                                                    : "text-zinc-600"
                                            }`}
                                        >
                                            {opt.label}
                                            {themeFilter === opt.id && <span>✓</span>}
                                        </button>
                                    ))}
                                </div>
                            </>
                        )}
                    </div>
                </div>
            </div>

            {/* 4-Card Metric Strip */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 rounded-xl border border-zinc-200 bg-white px-4 py-3">
                {[
                    {
                        label: "Managers",
                        value: pad2(stats.managers),
                        icon: (
                            <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z"
                            />
                        ),
                    },
                    {
                        label: "Teams",
                        value: pad2(stats.teams),
                        icon: (
                            <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4"
                            />
                        ),
                    },
                    {
                        label: "Members",
                        value: pad2(stats.members),
                        icon: (
                            <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
                            />
                        ),
                    },
                    {
                        label: "Unassigned Teams",
                        value: pad2(stats.unassignedTeams),
                        icon: (
                            <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z"
                            />
                        ),
                    },
                ].map((stat) => (
                    <div key={stat.label} className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-md border border-zinc-200 bg-zinc-50 flex items-center justify-center text-zinc-600 shrink-0">
                            <svg
                                className="w-4 h-4"
                                fill="none"
                                viewBox="0 0 24 24"
                                stroke="currentColor"
                                strokeWidth={1.8}
                            >
                                {stat.icon}
                            </svg>
                        </div>
                        <div className="min-w-0">
                            <p className="text-[11px] text-zinc-500 truncate">{stat.label}</p>
                            <p className="text-base font-bold text-zinc-900 leading-tight">
                                {stat.value}
                            </p>
                        </div>
                    </div>
                ))}
            </div>

            {/* Equal-Height Left Ticket Board & Right Assign Pool */}
            <div className="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-4 items-stretch">
                {/* LEFT: Ticket Board (exact same height as right panel) */}
                <div
                    onDragOver={handleBoardDragOver}
                    onDragLeave={handleBoardDragLeave}
                    onDrop={handleBoardDrop}
                    className={`h-[calc(100vh-14.5rem)] min-h-[460px] overflow-y-auto no-scrollbar rounded-xl border p-4 transition-colors ${
                        isBoardDragOver && draggingMember?.role === "Department Leads"
                            ? "border-emerald-500 bg-emerald-50/40"
                            : "border-zinc-200 bg-white/75"
                    }`}
                >
                    {loading ? (
                        <div className="h-full flex items-center justify-center text-xs text-zinc-400">
                            Loading...
                        </div>
                    ) : filteredTickets.length === 0 ? (
                        <div className="h-full flex items-center justify-center text-xs text-zinc-400">
                            {tickets.length === 0
                                ? "Drag a Department Head from the right to create a team ticket."
                                : "No tickets match your filter."}
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
                            {filteredTickets.map((ticket) => (
                                <HierarchyTicketCard
                                    key={ticket._id}
                                    ticket={ticket}
                                    draggingRole={draggingMember?.role || null}
                                    onOpen={(t) => setActiveTicketId(t._id)}
                                    onDropEmployee={handleDropEmployeeOnTicket}
                                    onDeleteTicket={handleDeleteTicket}
                                />
                            ))}
                        </div>
                    )}
                </div>

                {/* RIGHT: Vertical People Panel (exact same height as left board) */}
                <div className="h-[calc(100vh-14.5rem)] min-h-[460px]">
                    <HierarchyPeoplePanel
                        members={members}
                        assignedEmployeeIds={assignedIds}
                        loading={loading}
                        selectedRole={selectedRole}
                        onSelectRole={setSelectedRole}
                        onDragStartMember={(person) => setDraggingMember(person)}
                        onDragEndMember={() => {
                            setDraggingMember(null);
                            setIsBoardDragOver(false);
                        }}
                    />
                </div>
            </div>

            {/* Full-Screen Hierarchy View */}
            {activeTicket && (
                <HierarchyFullScreenModal
                    ticket={activeTicket}
                    onClose={() => setActiveTicketId(null)}
                    onReparentMember={handleReparentMember}
                    onRemoveMember={handleRemoveMember}
                    onUpdateTicketTheme={handleUpdateTicketTheme}
                />
            )}
        </div>
    );
};

export default HierarchyManagementSection;
