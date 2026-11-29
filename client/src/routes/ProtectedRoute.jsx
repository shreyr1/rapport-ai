import React from "react";
import { Navigate, useLocation, useParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const ProtectedRoute = ({ children }) => {
    const { organization, loading } = useAuth();
    const { userId } = useParams();
    const location = useLocation();

    if (loading) {
        return (
            <div className="min-h-screen w-full bg-white flex items-center justify-center">
                <div className="flex items-center gap-3 text-xs font-semibold text-zinc-500">
                    <span className="w-4 h-4 rounded-full border-2 border-zinc-300 border-t-zinc-900 animate-spin" />
                    <span>Verifying organisation session...</span>
                </div>
            </div>
        );
    }

    if (!organization) {
        return <Navigate to="/login" state={{ from: location }} replace />;
    }

    const ownId = organization._id || organization.id;

    // If URL is /dashboard without :userId OR someone tries another userId, lock them to their own /dashboard/:userId
    if (!userId || userId !== ownId) {
        return <Navigate to={`/dashboard/${ownId}`} replace />;
    }

    return children;
};

export default ProtectedRoute;
