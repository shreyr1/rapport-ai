import React, { useEffect, useMemo, useState } from "react";
import { TICKET_THEME_STYLES } from "./HierarchyTicketCard";

const ROLE_LEVEL = {
    "Department Leads": 1,
    "Product Managers": 2,
    "Tech Leads": 3,
    Developers: 4,
};

const ROLE_BADGE = {
    "Department Leads": "bg-emerald-50 text-emerald-800 border-emerald-200",
    "Product Managers": "bg-sky-50 text-sky-800 border-sky-200",
    "Tech Leads": "bg-amber-50 text-amber-800 border-amber-200",
    Developers: "bg-pink-50 text-pink-800 border-pink-200",
};

const HierarchyFullScreenModal = ({
    ticket,
    onClose,
    onReparentMember,
    onRemoveMember,
    onUpdateTicketTheme,
}) => {
    const [dragNode, setDragNode] = useState(null);
    const [hoverTargetId, setHoverTargetId] = useState(null);

    useEffect(() => {
        const handleKey = (e) => {
            if (e.key === "Escape") onClose();
        };
        window.addEventListener("keydown", handleKey);
        return () => window.removeEventListener("keydown", handleKey);
    }, [onClose]);

    const theme = TICKET_THEME_STYLES[ticket?.themeColor] || TICKET_THEME_STYLES.lime;
    const lead = ticket?.departmentLeadId || {};
    const leadId = String(lead._id || "");

    const { pms, techLeads, developers, childrenByParent } = useMemo(() => {
        const list = ticket?.members || [];
        const pmsArr = [];
        const tlArr = [];
        const devArr = [];
        const map = new Map();

        for (const m of list) {
            const emp = m.employeeId;
            if (!emp?._id) continue;
            const node = {
                employeeId: String(emp._id),
                name: emp.name,
                role: m.role,
                department: emp.department,
                jobId: emp.jobId,
                workEmail: emp.workEmail,
                reportsToId: String(m.reportsToId?._id || m.reportsToId || leadId),
            };
            if (m.role === "Product Managers") pmsArr.push(node);
            else if (m.role === "Tech Leads") tlArr.push(node);
            else if (m.role === "Developers") devArr.push(node);

            if (!map.has(node.reportsToId)) map.set(node.reportsToId, []);
            map.get(node.reportsToId).push(node);
        }

        return {
            pms: pmsArr,
            techLeads: tlArr,
            developers: devArr,
            childrenByParent: map,
        };
    }, [ticket, leadId]);

    if (!ticket) return null;

    const canDropOnParent = (targetId, targetRole) => {
        if (!dragNode) return false;
        if (dragNode.employeeId === targetId) return false;
        return ROLE_LEVEL[targetRole] < ROLE_LEVEL[dragNode.role];
    };

    const handleNodeDragStart = (e, node) => {
        e.stopPropagation();
        e.dataTransfer.effectAllowed = "move";
        e.dataTransfer.setData("text/plain", node.employeeId);
        setDragNode(node);
    };

    const handleNodeDragEnd = () => {
        setDragNode(null);
        setHoverTargetId(null);
    };

    const handleTargetDragOver = (e, targetId, targetRole) => {
        if (!canDropOnParent(targetId, targetRole)) return;
        e.preventDefault();
        e.stopPropagation();
        if (hoverTargetId !== targetId) setHoverTargetId(targetId);
    };

    const handleTargetDrop = (e, targetId, targetRole) => {
        e.preventDefault();
        e.stopPropagation();
        setHoverTargetId(null);
        if (!dragNode || !canDropOnParent(targetId, targetRole)) return;
        if (dragNode.reportsToId === targetId) {
            setDragNode(null);
            return;
        }
        onReparentMember(ticket._id, dragNode.employeeId, targetId);
        setDragNode(null);
    };

    const directLeadTechLeads = (childrenByParent.get(leadId) || []).filter(
        (n) => n.role === "Tech Leads"
    );
    const directLeadDevs = (childrenByParent.get(leadId) || []).filter(
        (n) => n.role === "Developers"
    );

    const renderMemberCard = (node, compact = false) => {
        const isValidTarget = canDropOnParent(node.employeeId, node.role);
        const isHovered = hoverTargetId === node.employeeId;

        return (
            <div
                key={node.employeeId}
                draggable
                onDragStart={(e) => handleNodeDragStart(e, node)}
                onDragEnd={handleNodeDragEnd}
                onDragOver={(e) => handleTargetDragOver(e, node.employeeId, node.role)}
                onDragLeave={() => setHoverTargetId(null)}
                onDrop={(e) => handleTargetDrop(e, node.employeeId, node.role)}
                className={`rounded-lg border bg-white transition-colors cursor-grab active:cursor-grabbing ${
                    compact ? "px-2.5 py-2" : "px-3 py-2.5"
                } ${
                    isHovered
                        ? "border-zinc-900 ring-1 ring-zinc-900"
                        : isValidTarget
                        ? "border-dashed border-zinc-400"
                        : "border-zinc-200 hover:border-zinc-300"
                }`}
            >
                <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                        <span
                            className={`inline-block px-1.5 py-0.5 rounded text-[10px] font-medium border ${
                                ROLE_BADGE[node.role] || "bg-zinc-100 text-zinc-700"
                            }`}
                        >
                            {node.role.replace(/s$/, "")}
                        </span>
                        <p className="text-xs font-semibold text-zinc-900 mt-1 truncate">
                            {node.name}
                        </p>
                        <p className="text-[11px] text-zinc-500 truncate">
                            {node.department} · {node.jobId}
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={(e) => {
                            e.stopPropagation();
                            onRemoveMember(ticket._id, node.employeeId);
                        }}
                        className="p-1 rounded text-zinc-400 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer shrink-0"
                        title={`Remove ${node.name}`}
                    >
                        <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                        </svg>
                    </button>
                </div>
            </div>
        );
    };

    const renderTechLeadBranch = (tl) => {
        const tlDevs = (childrenByParent.get(tl.employeeId) || []).filter(
            (n) => n.role === "Developers"
        );

        return (
            <div key={tl.employeeId} className="flex flex-col items-center">
                <div className="w-px h-5 bg-zinc-300" />
                <div className="w-56">{renderMemberCard(tl)}</div>

                {tlDevs.length > 0 && (
                    <div className="flex flex-col items-center mt-1 w-full">
                        <div className="w-px h-4 bg-zinc-300" />
                        <div className="w-56 space-y-1.5 pl-3 border-l-2 border-zinc-300">
                            {tlDevs.map((dev) => renderMemberCard(dev, true))}
                        </div>
                    </div>
                )}
            </div>
        );
    };

    return (
        <div className="fixed inset-0 z-50 flex flex-col bg-zinc-50">
            {/* Top Bar */}
            <header className="px-6 py-3.5 border-b border-zinc-200 bg-white flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3 min-w-0">
                    <div
                        className={`w-9 h-9 rounded flex items-center justify-center shrink-0 ${theme.iconBg} ${theme.iconText}`}
                    >
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4" />
                        </svg>
                    </div>
                    <div className="min-w-0">
                        <div className="flex items-center gap-2">
                            <h2 className="text-base font-bold text-zinc-900 truncate">
                                {ticket.title}
                            </h2>
                            <span className={`px-2 py-0.5 rounded text-[11px] font-medium ${theme.badgeBg}`}>
                                {1 + (ticket.members?.length || 0)} members
                            </span>
                        </div>
                        <p className="text-xs text-zinc-500 truncate">
                            {lead.name} ({lead.workEmail})
                        </p>
                    </div>
                </div>

                <div className="flex items-center gap-3">
                    <div className="flex items-center gap-1.5 bg-zinc-100 px-2 py-1 rounded border border-zinc-200">
                        {["lime", "sky", "amber", "pink"].map((color) => (
                            <button
                                key={color}
                                type="button"
                                onClick={() => onUpdateTicketTheme(ticket._id, color)}
                                className={`w-3.5 h-3.5 rounded-sm cursor-pointer ${
                                    TICKET_THEME_STYLES[color].dot
                                } ${
                                    ticket.themeColor === color
                                        ? "ring-2 ring-offset-1 ring-zinc-800"
                                        : "opacity-65 hover:opacity-100"
                                }`}
                                title={`Theme: ${color}`}
                            />
                        ))}
                    </div>

                    <button
                        type="button"
                        onClick={onClose}
                        className="px-3.5 py-1.5 rounded bg-zinc-900 text-white text-xs font-medium hover:bg-zinc-800 cursor-pointer"
                    >
                        Close
                    </button>
                </div>
            </header>

            {/* Level Summary Bar */}
            <div className="px-6 py-2 bg-white border-b border-zinc-200 flex flex-wrap items-center gap-4 text-xs text-zinc-600">
                <span>Department Head (1)</span>
                <span className="text-zinc-300">→</span>
                <span>Product Managers ({pms.length})</span>
                <span className="text-zinc-300">→</span>
                <span>Tech Leads ({techLeads.length})</span>
                <span className="text-zinc-300">→</span>
                <span>Developers ({developers.length})</span>
            </div>

            {/* Tree Canvas */}
            <div className="flex-1 overflow-auto p-6 sm:p-10">
                <div className="min-w-max mx-auto flex flex-col items-center">
                    {/* Level 1: Department Head */}
                    <div
                        onDragOver={(e) => handleTargetDragOver(e, leadId, "Department Leads")}
                        onDragLeave={() => setHoverTargetId(null)}
                        onDrop={(e) => handleTargetDrop(e, leadId, "Department Leads")}
                        className={`w-72 rounded-xl border p-3.5 transition-colors ${theme.cardBg} ${theme.cardBorder} ${
                            hoverTargetId === leadId ? "ring-2 ring-zinc-900" : ""
                        }`}
                    >
                        <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-wide">
                            <span className={theme.subText}>Department Head</span>
                            <span className={theme.subText}>{lead.jobId}</span>
                        </div>
                        <h3 className={`text-sm font-bold mt-1 ${theme.titleText}`}>
                            {lead.name}
                        </h3>
                        <p className={`text-xs ${theme.subText}`}>{lead.department}</p>
                        <p className={`text-[11px] mt-0.5 truncate ${theme.bodyText}`}>
                            {lead.workEmail}
                        </p>
                    </div>

                    {(pms.length > 0 || directLeadTechLeads.length > 0 || directLeadDevs.length > 0) ? (
                        <>
                            <div className="w-px h-7 bg-zinc-300" />

                            <div className="flex items-start justify-center gap-8 pt-4 border-t border-zinc-300">
                                {pms.map((pm) => {
                                    const pmChildren = childrenByParent.get(pm.employeeId) || [];
                                    const pmTechLeads = pmChildren.filter((n) => n.role === "Tech Leads");
                                    const pmDirectDevs = pmChildren.filter((n) => n.role === "Developers");

                                    return (
                                        <div key={pm.employeeId} className="flex flex-col items-center">
                                            <div className="w-60">{renderMemberCard(pm)}</div>

                                            {pmTechLeads.length > 0 && (
                                                <div className="flex flex-col items-center mt-1">
                                                    <div className="w-px h-5 bg-zinc-300" />
                                                    <div className="flex items-start gap-5 pt-2 border-t border-zinc-300">
                                                        {pmTechLeads.map((tl) => renderTechLeadBranch(tl))}
                                                    </div>
                                                </div>
                                            )}

                                            {pmDirectDevs.length > 0 && (
                                                <div className="flex flex-col items-center mt-2">
                                                    <div className="w-px h-4 bg-zinc-300" />
                                                    <div className="w-56 space-y-1.5 pl-3 border-l-2 border-zinc-300">
                                                        {pmDirectDevs.map((dev) => renderMemberCard(dev, true))}
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    );
                                })}

                                {directLeadTechLeads.map((tl) => (
                                    <div key={tl.employeeId} className="flex flex-col items-center">
                                        {renderTechLeadBranch(tl)}
                                    </div>
                                ))}

                                {directLeadDevs.length > 0 && (
                                    <div className="flex flex-col items-center">
                                        <div className="w-56 space-y-1.5 pl-3 border-l-2 border-zinc-300">
                                            {directLeadDevs.map((dev) => renderMemberCard(dev, true))}
                                        </div>
                                    </div>
                                )}
                            </div>
                        </>
                    ) : (
                        <p className="mt-8 text-xs text-zinc-500">
                            No members assigned under {lead.name} yet.
                        </p>
                    )}
                </div>
            </div>
        </div>
    );
};

export default HierarchyFullScreenModal;
