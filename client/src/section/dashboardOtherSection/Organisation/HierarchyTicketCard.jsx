import React, { useState } from "react";

export const TICKET_THEME_STYLES = {
    lime: {
        cardBg: "bg-[#E6F7C2]",
        cardBorder: "border-[#CFE89B]",
        iconBg: "bg-[#D5EEA3]",
        iconText: "text-[#3D5A14]",
        titleText: "text-[#2A3F0E]",
        subText: "text-[#58742B]",
        bodyText: "text-[#425B1B]",
        dot: "bg-[#7CB342]",
        badgeBg: "bg-[#D7EFA6] text-[#354F11]",
        ring: "ring-[#7CB342]",
    },
    sky: {
        cardBg: "bg-[#C9F0FF]",
        cardBorder: "border-[#9EE0FA]",
        iconBg: "bg-[#ADE4FA]",
        iconText: "text-[#0E4B68]",
        titleText: "text-[#0B3950]",
        subText: "text-[#2B6E8C]",
        bodyText: "text-[#1A526E]",
        dot: "bg-[#19B5DC]",
        badgeBg: "bg-[#B1E5FA] text-[#0B435E]",
        ring: "ring-[#19B5DC]",
    },
    amber: {
        cardBg: "bg-[#FFF0B5]",
        cardBorder: "border-[#F5DC7D]",
        iconBg: "bg-[#FBE28A]",
        iconText: "text-[#6E4D08]",
        titleText: "text-[#4D3404]",
        subText: "text-[#8A6519]",
        bodyText: "text-[#63480F]",
        dot: "bg-[#F2B705]",
        badgeBg: "bg-[#F9DF84] text-[#5C3F05]",
        ring: "ring-[#F2B705]",
    },
    pink: {
        cardBg: "bg-[#FFE0E8]",
        cardBorder: "border-[#F8BED0]",
        iconBg: "bg-[#FBC8D6]",
        iconText: "text-[#7A203E]",
        titleText: "text-[#5C142C]",
        subText: "text-[#9A425E]",
        bodyText: "text-[#6E253D]",
        dot: "bg-[#E85D88]",
        badgeBg: "bg-[#FAC7D6] text-[#6B1A35]",
        ring: "ring-[#E85D88]",
    },
};

const HierarchyTicketCard = ({
    ticket,
    onOpen,
    onDropEmployee,
    onDeleteTicket,
    draggingRole,
}) => {
    const [isDragOver, setIsDragOver] = useState(false);
    const [menuOpen, setMenuOpen] = useState(false);

    const theme = TICKET_THEME_STYLES[ticket.themeColor] || TICKET_THEME_STYLES.lime;
    const lead = ticket.departmentLeadId || {};
    const members = ticket.members || [];

    const pmCount = members.filter((m) => m.role === "Product Managers").length;
    const tlCount = members.filter((m) => m.role === "Tech Leads").length;
    const devCount = members.filter((m) => m.role === "Developers").length;
    const totalCount = 1 + members.length;

    const canAcceptDrop = draggingRole && draggingRole !== "Department Leads";

    const handleDragOver = (e) => {
        if (!canAcceptDrop) return;
        e.preventDefault();
        e.stopPropagation();
        e.dataTransfer.dropEffect = "copy";
        if (!isDragOver) setIsDragOver(true);
    };

    const handleDragLeave = (e) => {
        if (!canAcceptDrop) return;
        e.stopPropagation();
        setIsDragOver(false);
    };

    const handleDrop = (e) => {
        setIsDragOver(false);
        const raw = e.dataTransfer.getData("application/json");
        if (!raw) return;
        try {
            const payload = JSON.parse(raw);
            // Let Department Heads bubble up to the board so dropping anywhere creates a new team ticket
            if (payload.role === "Department Leads") {
                return;
            }
            e.preventDefault();
            e.stopPropagation();
            onDropEmployee(ticket, payload);
        } catch {
            // ignore malformed drag payload
        }
    };

    return (
        <div
            onClick={() => onOpen(ticket)}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            className={`relative rounded-t-xl rounded-b-none border p-3.5 cursor-pointer transition-colors select-none ${theme.cardBg} ${theme.cardBorder} ${
                isDragOver
                    ? `ring-2 ${theme.ring}`
                    : canAcceptDrop
                    ? "ring-1 ring-dashed ring-zinc-400"
                    : ""
            }`}
        >
            {isDragOver && (
                <div className="pointer-events-none absolute inset-0 z-10 rounded-t-xl rounded-b-none bg-black/10 flex items-center justify-center">
                    <span className="px-2.5 py-1 rounded-lg bg-zinc-900 text-white text-xs font-medium">
                        Drop to assign
                    </span>
                </div>
            )}

            {/* Header Row */}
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
                                d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4"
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
                        <p
                            className={`text-[11px] truncate mt-0.5 ${theme.subText}`}
                            title={lead.workEmail || lead.name}
                        >
                            {lead.workEmail || lead.name || "—"}
                        </p>
                    </div>
                </div>

                {/* Overflow Menu */}
                <div className="relative shrink-0" onClick={(e) => e.stopPropagation()}>
                    <button
                        type="button"
                        onClick={() => setMenuOpen((prev) => !prev)}
                        className={`p-1 rounded hover:bg-black/10 transition-colors cursor-pointer ${theme.subText}`}
                        aria-label="Ticket options"
                    >
                        <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                            <path d="M6 10a2 2 0 11-4 0 2 2 0 014 0zM12 10a2 2 0 11-4 0 2 2 0 014 0zM16 12a2 2 0 100-4 2 2 0 000 4z" />
                        </svg>
                    </button>

                    {menuOpen && (
                        <>
                            <div
                                className="fixed inset-0 z-20"
                                onClick={() => setMenuOpen(false)}
                            />
                            <div className="absolute right-0 mt-1 w-36 rounded-md bg-white border border-zinc-200 py-1 z-30 text-xs">
                                <button
                                    type="button"
                                    onClick={() => {
                                        setMenuOpen(false);
                                        onOpen(ticket);
                                    }}
                                    className="w-full text-left px-3 py-1.5 text-zinc-700 hover:bg-zinc-50 font-medium cursor-pointer"
                                >
                                    Open Hierarchy
                                </button>
                                <button
                                    type="button"
                                    onClick={() => {
                                        setMenuOpen(false);
                                        onDeleteTicket(ticket);
                                    }}
                                    className="w-full text-left px-3 py-1.5 text-red-600 hover:bg-red-50 font-medium cursor-pointer"
                                >
                                    Delete Ticket
                                </button>
                            </div>
                        </>
                    )}
                </div>
            </div>

            {/* Lead & Counts */}
            <div className="mt-3 space-y-1.5">
                <p className={`text-xs truncate ${theme.bodyText}`}>
                    Head: <span className="font-semibold">{lead.name || "—"}</span>
                </p>
                <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                    <span className={`px-1.5 py-0.5 rounded font-medium ${theme.badgeBg}`}>
                        PM {pmCount}
                    </span>
                    <span className={`px-1.5 py-0.5 rounded font-medium ${theme.badgeBg}`}>
                        TL {tlCount}
                    </span>
                    <span className={`px-1.5 py-0.5 rounded font-medium ${theme.badgeBg}`}>
                        Dev {devCount}
                    </span>
                </div>
            </div>

            {/* Footer Row */}
            <div className="mt-3.5 pt-2.5 border-t border-black/10 flex items-center justify-between text-[11px] font-medium">
                <span className={`flex items-center gap-1.5 ${theme.subText}`}>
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
                            d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z"
                        />
                    </svg>
                    {totalCount} {totalCount === 1 ? "member" : "members"}
                </span>

                <span className={`flex items-center gap-1.5 ${theme.titleText}`}>
                    <span className={`w-2 h-2 rounded-full ${theme.dot}`} />
                    Team
                </span>
            </div>
        </div>
    );
};

export default HierarchyTicketCard;
