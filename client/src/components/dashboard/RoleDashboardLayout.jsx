import React from "react";

const getMenuIcon = (id) => {
    switch (id) {
        case "overview":
            return (
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="3" y="3" width="7" height="7" rx="1.5" />
                    <rect x="14" y="3" width="7" height="7" rx="1.5" />
                    <rect x="14" y="14" width="7" height="7" rx="1.5" />
                    <rect x="3" y="14" width="7" height="7" rx="1.5" />
                </svg>
            );
        case "team":
        case "developers":
            return (
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                    <circle cx="9" cy="7" r="4" />
                    <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
                    <path d="M16 3.13a4 4 0 0 1 0 7.75" />
                </svg>
            );
        case "work":
        case "tasks":
        case "sprint-tasks":
        case "my-tasks":
            return (
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="3" y="4" width="18" height="16" rx="2" />
                    <path d="M9 12l2 2 4-4" />
                </svg>
            );
        case "roadmap":
            return (
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="6" cy="6" r="2.5" />
                    <circle cx="18" cy="18" r="2.5" />
                    <path d="M6 8.5V12a4 4 0 0 0 4 4h5.5" />
                </svg>
            );
        case "escalations":
        case "blockers":
            return (
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                    <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" />
                    <line x1="12" y1="9" x2="12" y2="13" />
                    <line x1="12" y1="17" x2="12.01" y2="17" />
                </svg>
            );
        default:
            return (
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="12" cy="8" r="4" />
                    <path d="M20 21a8 8 0 0 0-16 0" />
                </svg>
            );
    }
};

const RoleDashboardLayout = ({
    brandTitle = "Company Management",
    roleLabel = "Workspace",
    member,
    menuItems = [],
    activeModule,
    onModuleChange,
    onConnectIT,
    onEmergencyMeeting,
    onLogout,
    children,
}) => {
    return (
        <div
            className="h-screen w-full overflow-hidden bg-white text-zinc-900 flex"
            style={{ fontFamily: '"Plus Jakarta Sans", sans-serif' }}
        >
            {/* Left Fixed Sidebar — Exact Organisation Sidebar Design */}
            <aside className="w-64 shrink-0 h-screen sticky top-0 bg-[linear-gradient(180deg,#E6F4F8_0%,#F4FAFC_18%,#FFFFFF_36%,#FFFFFF_68%,#FEF6F9_84%,#FCEAF0_100%)] border-r border-zinc-200/80 flex flex-col justify-between px-4 py-6 select-none overflow-y-auto no-scrollbar">
                <div className="space-y-7">
                    {/* Brand Header */}
                    <div className="px-2">
                        <p className="text-base font-bold text-zinc-900 tracking-tight truncate">
                            {brandTitle}
                        </p>
                        <p className="text-[11px] text-zinc-500 truncate mt-0.5">
                            {roleLabel}
                        </p>
                    </div>

                    {/* MAIN MENU */}
                    <div className="space-y-2">
                        <p className="px-2.5 text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                            MAIN MENU
                        </p>
                        <div className="space-y-1">
                            {menuItems.map((item) => {
                                const isActive = activeModule === item.id;
                                return (
                                    <button
                                        key={item.id}
                                        type="button"
                                        onClick={() => onModuleChange && onModuleChange(item.id)}
                                        className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-md text-xs font-medium transition-all cursor-pointer ${
                                            isActive
                                                ? "bg-zinc-100 text-zinc-900 font-semibold shadow-2xs"
                                                : "text-zinc-500 hover:text-zinc-900 hover:bg-zinc-50"
                                        }`}
                                    >
                                        <span className={isActive ? "text-zinc-900" : "text-zinc-400"}>
                                            {item.icon || getMenuIcon(item.id)}
                                        </span>
                                        <span className="truncate">{item.label}</span>
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    {/* DEPARTMENT / ROOM INFO */}
                    {member && (
                        <div className="space-y-2 border-t border-zinc-100 pt-5">
                            <p className="px-2.5 text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                                DEPARTMENT
                            </p>
                            <div className="px-3 py-2 rounded-xl bg-zinc-50/90 flex items-center gap-2.5">
                                <span className="w-2 h-2 rounded-xs bg-emerald-500 shrink-0" />
                                <div className="min-w-0">
                                    <p className="text-xs font-semibold text-zinc-900 truncate">
                                        {member.department}
                                    </p>
                                    <p className="text-[11px] text-zinc-500 truncate">
                                        {member.name} · {member.jobId}
                                    </p>
                                </div>
                            </div>
                        </div>
                    )}
                </div>

                {/* OTHER — Same Bottom Utility Actions as Organisation Sidebar */}
                <div className="space-y-1 border-t border-zinc-100 pt-4">
                    <p className="px-2.5 pb-1 text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                        OTHER
                    </p>
                    {onConnectIT && (
                        <button
                            type="button"
                            onClick={onConnectIT}
                            className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium transition-all cursor-pointer ${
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
                    )}
                    {onEmergencyMeeting && (
                        <button
                            type="button"
                            onClick={onEmergencyMeeting}
                            className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium transition-all text-left cursor-pointer ${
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
                    )}
                    {onLogout && (
                        <button
                            type="button"
                            onClick={onLogout}
                            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100 transition-all text-left cursor-pointer"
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

            {/* Right Scrollable Main Area */}
            <main className="flex-1 min-w-0 h-screen px-6 sm:px-10 py-7 bg-[linear-gradient(180deg,#E6F4F8_0%,#F4FAFC_18%,#FFFFFF_36%,#FFFFFF_68%,#FEF6F9_84%,#FCEAF0_100%)] overflow-y-auto overflow-x-auto">
                {children}
            </main>
        </div>
    );
};

export default RoleDashboardLayout;
