import api from "./api";

export const authService = {
    checkHealth: () => api.get("/health"),

    // Multi-step Organisation Signup (Nodemailer OTP + JWT)
    sendSignupOtp: ({ companyName, email }) =>
        api.post("/auth/send-otp", { companyName, email }),

    verifySignupOtp: ({ email, otp }) =>
        api.post("/auth/verify-otp", { email, otp }),

    registerOrg: (payload) => api.post("/auth/signup", payload),

    // Organisation Login + Audit Log
    loginOrg: ({ name, jobId, email, password }) =>
        api.post("/auth/login", { name, jobId, email, password }),

    // Session Management
    refreshSession: () => api.post("/auth/refresh"),
    logoutOrg: () => api.post("/auth/logout"),
    logoutAllOrgSessions: () => api.post("/auth/logout-all"),

    // Protected Organisation Profile & Login Audit Logs
    getCurrentOrg: () => api.get("/auth/me"),
    getLoginLogs: () => api.get("/auth/login-logs"),

    // Forgot Password OTP Flow
    requestPasswordResetOtp: ({ email }) =>
        api.post("/auth/forgot-password", { email }),

    verifyResetOtp: ({ email, otp }) =>
        api.post("/auth/verify-reset-otp", { email, otp }),

    resetPassword: ({ email, resetToken, newPassword }) =>
        api.post("/auth/reset-password", { email, resetToken, newPassword }),
};

export default authService;
