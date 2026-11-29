import React from "react";
import { Link } from "react-router-dom";

const ORG_MODULES = [
    {
        id: "dashboard",
        label: "Dashboard",
        icon: (
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="3" width="7" height="7" rx="1.5" />
                <rect x="14" y="3" width="7" height="7" rx="1.5" />
                <rect x="14" y="14" width="7" height="7" rx="1.5" />
                <rect x="3" y="14" width="7" height="7" rx="1.5" />
            </svg>
        ),
    },
    {
        id: "create-teams",
        label: "Create Teams",
        icon: (
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                <circle cx="9" cy="7" r="4" />
                <line x1="19" y1="8" x2="19" y2="14" />
                <line x1="22" y1="11" x2="16" y2="11" />
            </svg>
        ),
    },
    {
        id: "hierarchy-management",
        label: "Hierarchy Management",
        icon: (
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="5" r="2.5" />
                <line x1="12" y1="7.5" x2="12" y2="13" />
                <circle cx="6" cy="18.5" r="2.5" />
                <circle cx="18" cy="18.5" r="2.5" />
                <path d="M12 13H6v3" />
                <path d="M12 13h6v3" />
            </svg>
        ),
    },
    {
        id: "work-management",
        label: "Work Management",
        icon: (
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <rect x="2" y="7" width="20" height="14" rx="2" ry="2" />
                <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" />
            </svg>
        ),
    },
];

const Sidebar = ({
    brandTitle = "Company Management",
    orgId,
    activeModule = "hierarchy-management",
    onModuleChange,
    departments = [], // Default empty array — loaded from DB
    selectedDepartment = "",
    onDepartmentSelect,
    onAddDepartmentClick,
    onConnectIT,
    onEmergencyMeeting,
    onLogout,
}) => {
    return (
        <aside className="w-64 shrink-0 h-screen sticky top-0 bg-[linear-gradient(180deg,#E6F4F8_0%,#F4FAFC_18%,#FFFFFF_36%,#FFFFFF_68%,#FEF6F9_84%,#FCEAF0_100%)] border-r border-zinc-200/80 flex flex-col justify-between px-4 py-6 select-none overflow-y-auto no-scrollbar">
            <div className="space-y-7">
                {/* Brand Header */}
                <div className="px-2">
                    <Link
                        to={orgId ? `/dashboard/${orgId}` : "/dashboard"}
                        className="text-base font-bold text-zinc-900 tracking-tight truncate block"
                    >
                        {brandTitle}
                    </Link>
                </div>

                {/* MAIN MENU — Organisation Modules */}
                <div className="space-y-2">
                    <p className="px-2.5 text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                        MAIN MENU
                    </p>
                    <div className="space-y-1">
                        {ORG_MODULES.map((item) => {
                            const isActive = activeModule === item.id;
                            return (
                                <button
                                    key={item.id}
                                    type="button"
                                    onClick={() => onModuleChange && onModuleChange(item.id)}
                                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-md text-xs font-medium transition-all ${
                                        isActive
                                            ? "bg-zinc-100 text-zinc-900 font-semibold shadow-2xs"
                                            : "text-zinc-500 hover:text-zinc-900 hover:bg-zinc-50"
                                    }`}
                                >
                                    <span className={isActive ? "text-zinc-900" : "text-zinc-400"}>
                                        {item.icon}
                                    </span>
                                    <span className="truncate">{item.label}</span>
                                </button>
                            );
                        })}
                    </div>
                </div>

                {/* DEPARTMENT — Populated from DB (Default empty) */}
                <div className="space-y-2 border-t border-zinc-100 pt-5">
                    <div className="px-2.5 flex items-center justify-between">
                        <span className="text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                            DEPARTMENT
                        </span>
                        <button
                            type="button"
                            onClick={onAddDepartmentClick}
                            className="w-5 h-5 rounded-md flex items-center justify-center text-zinc-400 hover:text-zinc-900 hover:bg-zinc-100 transition-colors text-xs font-bold"
                            title="Add Department"
                        >
                            +
                        </button>
                    </div>

                    {departments.length === 0 ? (
                        <div className="px-2.5 py-3 rounded-xl bg-zinc-50 border border-dashed border-zinc-200 text-[11px] text-zinc-400">
                            No departments yet
                        </div>
                    ) : (
                        <div className="space-y-1">
                            {departments.map((dept) => {
                                const isSelected = selectedDepartment === dept.id || selectedDepartment === dept.name;
                                return (
                                    <button
                                        key={dept.id || dept.name}
                                        type="button"
                                        onClick={() =>
                                            onDepartmentSelect &&
                                            onDepartmentSelect(dept.id || dept.name)
                                        }
                                        className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-medium transition-all ${
                                            isSelected
                                                ? "bg-zinc-100 text-zinc-900 font-semibold"
                                                : "text-zinc-500 hover:text-zinc-900 hover:bg-zinc-50"
                                        }`}
                                    >
                                        <span
                                            className={`w-2 h-2 rounded-xs ${
                                                dept.color || "bg-blue-500"
                                            }`}
                                        />
                                        <span className="truncate">{dept.name}</span>
                                    </button>
                                );
                            })}
                        </div>
                    )}
                </div>
            </div>

            {/* OTHER — Bottom Utility Actions */}
            <div className="space-y-1 border-t border-zinc-100 pt-4">
                <p className="px-2.5 pb-1 text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                    OTHER
                </p>
                <button
                    type="button"
                    onClick={onConnectIT}
                    className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium transition-all ${
                        activeModule === "connect-it"
                            ? "bg-zinc-100 text-zinc-900 font-semibold shadow-2xs"
                            : "text-zinc-500 hover:text-zinc-900 hover:bg-zinc-50"
                    }`}
                >
                    <svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="text-zinc-400">
                        <circle cx="12" cy="12" r="10" />
                        <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" />
                        <line x1="12" y1="17" x2="12.01" y2="17" />
                    </svg>
                    <span>Connect IT Team</span>
                </button>
                <button
                    type="button"
                    onClick={onEmergencyMeeting}
                    className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium transition-all text-left ${
                        activeModule === "emergency-meeting"
                            ? "bg-rose-50 text-rose-700 font-semibold"
                            : "text-zinc-500 hover:text-rose-600 hover:bg-rose-50"
                    }`}
                >
                    <svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#E11D48" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0">
                        <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" />
                        <line x1="12" y1="9" x2="12" y2="13" />
                        <line x1="12" y1="17" x2="12.01" y2="17" />
                    </svg>
                    <span className="leading-snug">Create Emergency Meeting</span>
                </button>
                {onLogout && (
                    <button
                        type="button"
                        onClick={onLogout}
                        className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100 transition-all text-left"
                    >
                        <svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="shrink-0 text-zinc-400">
                            <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                            <polyline points="16 17 21 12 16 7" />
                            <line x1="21" y1="12" x2="9" y2="12" />
                        </svg>
                        <span>Sign Out</span>
                    </button>
                )}
            </div>
        </aside>
    );
};

export default Sidebar;
