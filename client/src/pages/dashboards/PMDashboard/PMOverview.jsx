import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import RoleDashboardLayout from "../../../components/dashboard/RoleDashboardLayout";
import memberAuthService from "../../../services/memberAuthService";
import { useToast } from "../../../context/ToastContext";
import PMDashboardSection from "../../../section/dashboard/ProductManager/OverviewSection";
import PMRoadmapSection from "../../../section/dashboard/ProductManager/RoadmapSection";
import PMTasksSection from "../../../section/dashboard/ProductManager/TasksSection";
import PMTeamSection from "../../../section/dashboard/ProductManager/TeamSection";

const MENU_ITEMS = [
    { id: "overview", label: "Dashboard" },
    { id: "roadmap", label: "Roadmap" },
    { id: "tasks", label: "Work & Tasks" },
    { id: "team", label: "Tech Leads & Devs" },
];

const PMOverview = ({ member, organization }) => {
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
            case "roadmap":
                return <PMRoadmapSection member={member} />;
            case "tasks":
                return <PMTasksSection member={member} />;
            case "team":
                return <PMTeamSection member={member} />;
            case "overview":
            default:
                return <PMDashboardSection member={member} organization={organization} />;
        }
    };

    return (
        <RoleDashboardLayout
            brandTitle={organization?.companyName || "Rapport-AI"}
            roleLabel="Product Manager"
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

export default PMOverview;
