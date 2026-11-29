import React from "react";
import { Routes, Route } from "react-router-dom";
import Home from "./pages/Home";
import Signup from "./pages/auth/Signup";
import Login from "./pages/auth/Login";
import ForgotPassword from "./pages/auth/ForgotPassword";
import MemberLogin from "./pages/auth/MemberLogin";
import OrgOverview from "./pages/dashboards/OrgDashboard/OrgOverview";
import DeptOverview from "./pages/dashboards/DeptDashboard/DeptOverview";
import PMOverview from "./pages/dashboards/PMDashboard/PMOverview";
import TechLeadOverview from "./pages/dashboards/TeamHeadDashboard/TechLeadOverview";
import DeveloperOverview from "./pages/dashboards/TeamDashboard/DeveloperOverview";
import ProtectedRoute from "./routes/ProtectedRoute";
import MemberProtectedRoute from "./routes/MemberProtectedRoute";

const App = () => {
    return (
        <div>
            <Routes>
                <Route path="/" element={<Home />} />
                <Route path="/home" element={<Home />} />
                <Route path="/login" element={<Login />} />
                <Route path="/register" element={<Signup />} />
                <Route path="/signup" element={<Signup />} />
                <Route path="/forgot-password" element={<ForgotPassword />} />

                {/* URL-accessible Member Room Login (Dept Head, PM, Tech Lead, Developer) */}
                <Route path="/member-login" element={<MemberLogin />} />

                {/* Protected Organisation Dashboard Routes */}
                <Route
                    path="/dashboard"
                    element={
                        <ProtectedRoute>
                            <OrgOverview />
                        </ProtectedRoute>
                    }
                />
                <Route
                    path="/dashboard/:userId"
                    element={
                        <ProtectedRoute>
                            <OrgOverview />
                        </ProtectedRoute>
                    }
                />

                {/* Protected Member Role Dashboard Routes */}
                <Route
                    path="/dept-dashboard/:memberId"
                    element={
                        <MemberProtectedRoute allowedRole="Department Leads">
                            <DeptOverview />
                        </MemberProtectedRoute>
                    }
                />
                <Route
                    path="/pm-dashboard/:memberId"
                    element={
                        <MemberProtectedRoute allowedRole="Product Managers">
                            <PMOverview />
                        </MemberProtectedRoute>
                    }
                />
                <Route
                    path="/tech-lead-dashboard/:memberId"
                    element={
                        <MemberProtectedRoute allowedRole="Tech Leads">
                            <TechLeadOverview />
                        </MemberProtectedRoute>
                    }
                />
                <Route
                    path="/dev-dashboard/:memberId"
                    element={
                        <MemberProtectedRoute allowedRole="Developers">
                            <DeveloperOverview />
                        </MemberProtectedRoute>
                    }
                />
            </Routes>
        </div>
    );
};

export default App;
