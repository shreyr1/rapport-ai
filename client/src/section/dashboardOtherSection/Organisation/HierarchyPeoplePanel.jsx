import React, { useEffect, useMemo, useRef, useState } from "react";

const ROLE_OPTIONS = [
    { value: "Department Leads", label: "Department Heads" },
    { value: "Product Managers", label: "Product Managers" },
    { value: "Tech Leads", label: "Tech Leads" },
    { value: "Developers", label: "Developers" },
];

const PAGE_SIZE = 10;

const HierarchyPeoplePanel = ({
    members = [],
    assignedEmployeeIds = new Set(),
    loading = false,
    selectedRole,
    onSelectRole,
    onDragStartMember,
    onDragEndMember,
}) => {
    const [searchTerm, setSearchTerm] = useState("");
    const [page, setPage] = useState(1);
    const [reachedBottom, setReachedBottom] = useState(false);
    const listScrollRef = useRef(null);

    const roleCounts = useMemo(() => {
        const counts = {
            "Department Leads": 0,
            "Product Managers": 0,
            "Tech Leads": 0,
            Developers: 0,
        };
        for (const m of members) {
            if (counts[m.role] !== undefined) counts[m.role] += 1;
        }
        return counts;
    }, [members]);

    const filteredMembers = useMemo(() => {
        const q = searchTerm.trim().toLowerCase();
        return members.filter((m) => {
            if (m.role !== selectedRole) return false;
            if (!q) return true;
            return (
                m.name?.toLowerCase().includes(q) ||
                m.department?.toLowerCase().includes(q) ||
                m.jobId?.toLowerCase().includes(q)
            );
        });
    }, [members, selectedRole, searchTerm]);

    const totalPages = Math.max(1, Math.ceil(filteredMembers.length / PAGE_SIZE));

    useEffect(() => {
        setPage(1);
        setReachedBottom(false);
        if (listScrollRef.current) {
            listScrollRef.current.scrollTop = 0;
        }
    }, [selectedRole, searchTerm]);

    useEffect(() => {
        if (page > totalPages) setPage(totalPages);
    }, [page, totalPages]);

    const pageItems = useMemo(() => {
        const start = (page - 1) * PAGE_SIZE;
        return filteredMembers.slice(start, start + PAGE_SIZE);
    }, [filteredMembers, page]);

    const handleScroll = (e) => {
        const el = e.currentTarget;
        const nearBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 16;
        setReachedBottom(nearBottom && page < totalPages);
    };

    const goToPage = (nextPage) => {
        const clamped = Math.min(Math.max(1, nextPage), totalPages);
        setPage(clamped);
        setReachedBottom(false);
        if (listScrollRef.current) {
            listScrollRef.current.scrollTop = 0;
        }
    };

    const startIndex = filteredMembers.length === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;
    const endIndex = Math.min(page * PAGE_SIZE, filteredMembers.length);

    return (
        <aside className="w-full h-full rounded-xl border border-zinc-200 bg-white flex flex-col overflow-hidden">
            {/* Top Role Selector + Search */}
            <div className="p-3 border-b border-zinc-200 space-y-2 shrink-0">
                <div className="relative">
                    <select
                        id="hierarchy-role-select"
                        value={selectedRole}
                        onChange={(e) => onSelectRole(e.target.value)}
                        className="w-full appearance-none rounded-lg border border-zinc-300 bg-zinc-50 px-3 py-2 pr-8 text-xs font-semibold text-zinc-900 focus:outline-none focus:border-zinc-500 cursor-pointer"
                    >
                        {ROLE_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                                {opt.label} ({roleCounts[opt.value] || 0})
                            </option>
                        ))}
                    </select>
                    <svg
                        className="pointer-events-none w-3.5 h-3.5 text-zinc-500 absolute right-2.5 top-1/2 -translate-y-1/2"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                        strokeWidth={2}
                    >
                        <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                    </svg>
                </div>

                <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Search name or department..."
                    className="w-full rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs text-zinc-800 placeholder:text-zinc-400 focus:outline-none focus:border-zinc-400"
                />
            </div>

            {/* Draggable Horizontal Rows (10 per page) */}
            <div
                ref={listScrollRef}
                onScroll={handleScroll}
                className="flex-1 overflow-y-auto no-scrollbar p-2.5 space-y-1.5"
            >
                {loading ? (
                    <div className="py-10 text-center text-xs text-zinc-400">
                        Loading...
                    </div>
                ) : pageItems.length === 0 ? (
                    <div className="py-10 text-center text-xs text-zinc-400">
                        No records found.
                    </div>
                ) : (
                    pageItems.map((person) => {
                        const isAssigned = assignedEmployeeIds.has(String(person._id));
                        return (
                            <div
                                key={person._id}
                                draggable
                                onDragStart={(e) => {
                                    e.dataTransfer.effectAllowed = "copy";
                                    e.dataTransfer.setData(
                                        "application/json",
                                        JSON.stringify({
                                            employeeId: person._id,
                                            name: person.name,
                                            role: person.role,
                                            department: person.department,
                                            workEmail: person.workEmail,
                                        })
                                    );
                                    onDragStartMember?.(person);
                                }}
                                onDragEnd={() => onDragEndMember?.()}
                                className={`flex items-center justify-between gap-2 rounded-lg border px-2.5 py-2 cursor-grab active:cursor-grabbing transition-colors ${
                                    isAssigned
                                        ? "bg-zinc-50 border-zinc-200"
                                        : "bg-white border-zinc-200 hover:border-zinc-400"
                                }`}
                            >
                                <div className="min-w-0">
                                    <p className="text-xs font-semibold text-zinc-900 truncate">
                                        {person.name}
                                    </p>
                                    <p className="text-[11px] text-zinc-500 truncate">
                                        {person.department}
                                    </p>
                                </div>

                                <span
                                    className={`shrink-0 px-1.5 py-0.5 rounded-md text-[10px] font-medium border ${
                                        isAssigned
                                            ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                            : "bg-zinc-50 text-zinc-500 border-zinc-200"
                                    }`}
                                >
                                    {isAssigned ? "Assigned" : person.jobId}
                                </span>
                            </div>
                        );
                    })
                )}

                {reachedBottom && page < totalPages && (
                    <button
                        type="button"
                        onClick={() => goToPage(page + 1)}
                        className="w-full py-1.5 rounded-lg border border-zinc-300 bg-zinc-50 hover:bg-zinc-100 text-xs font-medium text-zinc-700 cursor-pointer"
                    >
                        Next {Math.min(PAGE_SIZE, filteredMembers.length - page * PAGE_SIZE)} →
                    </button>
                )}
            </div>

            {/* Pagination Footer (10 per page) */}
            <div className="px-3 py-2 border-t border-zinc-200 bg-zinc-50 flex items-center justify-between text-[11px] shrink-0">
                <span className="text-zinc-500">
                    {startIndex}–{endIndex} of {filteredMembers.length}
                </span>

                <div className="flex items-center gap-1">
                    <button
                        type="button"
                        disabled={page <= 1}
                        onClick={() => goToPage(page - 1)}
                        className="px-2 py-1 rounded-lg border border-zinc-200 bg-white text-zinc-700 font-medium hover:bg-zinc-100 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                    >
                        Prev
                    </button>
                    <span className="px-1.5 font-medium text-zinc-700">
                        {page}/{totalPages}
                    </span>
                    <button
                        type="button"
                        disabled={page >= totalPages}
                        onClick={() => goToPage(page + 1)}
                        className="px-2 py-1 rounded-lg border border-zinc-200 bg-white text-zinc-700 font-medium hover:bg-zinc-100 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                    >
                        Next
                    </button>
                </div>
            </div>
        </aside>
    );
};

export default HierarchyPeoplePanel;
