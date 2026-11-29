import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import RoleDashboardLayout from "../../../components/dashboard/RoleDashboardLayout";
import memberAuthService from "../../../services/memberAuthService";
import { useToast } from "../../../context/ToastContext";
import DevOverviewSection from "../../../section/dashboard/Developer/OverviewSection";
import DevMyTasksSection from "../../../section/dashboard/Developer/MyTasksSection";
import DevBlockersSection from "../../../section/dashboard/Developer/BlockersSection";
import DevProfileSection from "../../../section/dashboard/Developer/ProfileSection";

const MENU_ITEMS = [
    { id: "overview", label: "Dashboard" },
    { id: "my-tasks", label: "My Tasks" },
    { id: "blockers", label: "Raise Blocker" },
    { id: "profile", label: "Workspace Info" },
];

const DeveloperOverview = ({ member, organization }) => {
    const navigate = useNavigate();
    const toast = useToast();
    const [activeModule, setActiveModule] = useState("overview");

    const handleLogout = async () => {
        try {
            await memberAuthService.logout();
        } catch {
            // ignore
        }
        toast("Signed out.");
        navigate("/member-login", { replace: true });
    };

    const renderSection = () => {
        switch (activeModule) {
            case "my-tasks":
                return <DevMyTasksSection member={member} />;
            case "blockers":
                return <DevBlockersSection member={member} />;
            case "profile":
                return <DevProfileSection member={member} organization={organization} />;
            case "overview":
            default:
                return <DevOverviewSection member={member} organization={organization} />;
        }
    };

    return (
        <RoleDashboardLayout
            brandTitle={organization?.companyName || "Rapport-AI"}
            roleLabel="Developer"
            member={member}
            menuItems={MENU_ITEMS}
            activeModule={activeModule}
            onModuleChange={setActiveModule}
            onLogout={handleLogout}
        >
            {renderSection()}
        </RoleDashboardLayout>
    );
};

export default DeveloperOverview;
