import React, { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import DashboardLayout from "../../../components/dashboard/DashboardLayout";
import { useAuth } from "../../../context/AuthContext";
import { useToast } from "../../../context/ToastContext";
import teamService from "../../../services/teamService";

import DashboardSection from "../../../section/dashboard/Organisation/DashboardSection";
import CreateTeamsSection from "../../../section/dashboard/Organisation/CreateTeamsSection";
import HierarchyManagementSection from "../../../section/dashboard/Organisation/HierarchyManagementSection";
import WorkManagementSection from "../../../section/dashboard/Organisation/WorkManagementSection";
import ConnectITSection from "../../../section/dashboard/Organisation/ConnectITSection";
import EmergencyMeetingSection from "../../../section/dashboard/Organisation/EmergencyMeetingSection";

const OrgOverview = () => {
    const { organization, logout } = useAuth();
    const toast = useToast();
    const navigate = useNavigate();

    const [activeModule, setActiveModule] = useState("dashboard");
    const [selectedDepartment, setSelectedDepartment] = useState("");
    const [departments, setDepartments] = useState([]);

    const fetchDepartments = useCallback(async () => {
        try {
            const res = await teamService.getDepartments();
            setDepartments(res.data?.departments || []);
        } catch {
            // Keep empty until departments are created
        }
    }, []);

    useEffect(() => {
        fetchDepartments();
    }, [fetchDepartments]);

    const handleLogout = async () => {
        await logout();
        toast.success("Signed out successfully.");
        navigate("/login", { replace: true });
    };

    const renderActiveSection = () => {
        switch (activeModule) {
            case "dashboard":
                return <DashboardSection />;
            case "create-teams":
                return <CreateTeamsSection onDepartmentsUpdated={fetchDepartments} />;
            case "hierarchy-management":
                return <HierarchyManagementSection />;
            case "work-management":
                return <WorkManagementSection />;
            case "connect-it":
                return <ConnectITSection />;
            case "emergency-meeting":
                return <EmergencyMeetingSection />;
            default:
                return <DashboardSection />;
        }
    };

    return (
        <DashboardLayout
            brandTitle={organization?.companyName || "Company Management"}
            orgId={organization?._id}
            activeModule={activeModule}
            onModuleChange={setActiveModule}
            departments={departments}
            selectedDepartment={selectedDepartment}
            onDepartmentSelect={setSelectedDepartment}
            onAddDepartmentClick={() => setActiveModule("create-teams")}
            onConnectIT={() => setActiveModule("connect-it")}
            onEmergencyMeeting={() => setActiveModule("emergency-meeting")}
            onLogout={handleLogout}
        >
            {renderActiveSection()}
        </DashboardLayout>
    );
};

export default OrgOverview;
