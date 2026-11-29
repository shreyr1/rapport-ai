import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import RoleDashboardLayout from "../../../components/dashboard/RoleDashboardLayout";
import memberAuthService from "../../../services/memberAuthService";
import { useToast } from "../../../context/ToastContext";
import TLOverviewSection from "../../../section/dashboard/TechLead/OverviewSection";
import TLSprintTasksSection from "../../../section/dashboard/TechLead/SprintTasksSection";
import TLDevelopersSection from "../../../section/dashboard/TechLead/DevelopersSection";
import TLBlockersSection from "../../../section/dashboard/TechLead/BlockersSection";

const MENU_ITEMS = [
    { id: "overview", label: "Dashboard" },
    { id: "sprint-tasks", label: "Sprint Tasks" },
    { id: "developers", label: "Developers" },
    { id: "blockers", label: "Blockers" },
];

const TechLeadOverview = ({ member, organization }) => {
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
            case "sprint-tasks":
                return <TLSprintTasksSection member={member} />;
            case "developers":
                return <TLDevelopersSection member={member} />;
            case "blockers":
                return <TLBlockersSection member={member} />;
            case "overview":
            default:
                return <TLOverviewSection member={member} organization={organization} />;
        }
    };

    return (
        <RoleDashboardLayout
            brandTitle={organization?.companyName || "Rapport-AI"}
            roleLabel="Tech Lead"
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

export default TechLeadOverview;
