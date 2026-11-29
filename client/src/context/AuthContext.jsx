import React, { createContext, useContext, useState, useEffect, useCallback } from "react";
import authService from "../services/authService";

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
    const [organization, setOrganization] = useState(null);
    const [loading, setLoading] = useState(true);

    const refreshAuth = useCallback(async () => {
        try {
            const res = await authService.getCurrentOrg();
            setOrganization(res.data?.organization || null);
        } catch {
            setOrganization(null);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        refreshAuth();
    }, [refreshAuth]);

    const logout = useCallback(async () => {
        try {
            await authService.logoutOrg();
        } finally {
            setOrganization(null);
        }
    }, []);

    return (
        <AuthContext.Provider
            value={{
                organization,
                setOrganization,
                loading,
                isAuthenticated: Boolean(organization),
                refreshAuth,
                logout,
            }}
        >
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => {
    const ctx = useContext(AuthContext);
    if (!ctx) {
        throw new Error("useAuth must be used inside an AuthProvider");
    }
    return ctx;
};
