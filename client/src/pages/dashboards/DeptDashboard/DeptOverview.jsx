import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import RoleDashboardLayout from "../../../components/dashboard/RoleDashboardLayout";
import memberAuthService from "../../../services/memberAuthService";
import { useToast } from "../../../context/ToastContext";
import DeptDashboardSection from "../../../section/dashboard/DepartmentHead/OverviewSection";
import DeptTeamSection from "../../../section/dashboard/DepartmentHead/TeamSection";
import DeptWorkSection from "../../../section/dashboard/DepartmentHead/WorkSection";
import DeptEscalationsSection from "../../../section/dashboard/DepartmentHead/EscalationsSection";

const MENU_ITEMS = [
    { id: "overview", label: "Dashboard" },
    { id: "team", label: "Department Team" },
    { id: "work", label: "Department Work" },
    { id: "escalations", label: "Escalations" },
];

const DeptOverview = ({ member, organization }) => {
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
            case "team":
                return <DeptTeamSection member={member} />;
            case "work":
                return <DeptWorkSection member={member} />;
            case "escalations":
                return <DeptEscalationsSection member={member} />;
            case "overview":
            default:
                return <DeptDashboardSection member={member} organization={organization} />;
        }
    };

    return (
        <RoleDashboardLayout
            brandTitle={organization?.companyName || "Rapport-AI"}
            roleLabel="Department Head"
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

export default DeptOverview;
