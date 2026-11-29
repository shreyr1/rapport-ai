import React from "react";
import Sidebar from "./Sidebar";

const DashboardLayout = ({
    brandTitle = "Company Management",
    orgId,
    activeModule,
    onModuleChange,
    departments = [],
    selectedDepartment,
    onDepartmentSelect,
    onAddDepartmentClick,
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
            {/* Left Sidebar */}
            <Sidebar
                brandTitle={brandTitle}
                orgId={orgId}
                activeModule={activeModule}
                onModuleChange={onModuleChange}
                departments={departments}
                selectedDepartment={selectedDepartment}
                onDepartmentSelect={onDepartmentSelect}
                onAddDepartmentClick={onAddDepartmentClick}
                onConnectIT={onConnectIT}
                onEmergencyMeeting={onEmergencyMeeting}
                onLogout={onLogout}
            />

            {/* Right Page Area — Each section owns its own layout */}
            <main className="flex-1 min-w-0 h-screen px-6 sm:px-10 py-7 bg-[linear-gradient(180deg,#E6F4F8_0%,#F4FAFC_18%,#FFFFFF_36%,#FFFFFF_68%,#FEF6F9_84%,#FCEAF0_100%)] overflow-y-auto overflow-x-auto">
                {children}
            </main>
        </div>
    );
};

export default DashboardLayout;
