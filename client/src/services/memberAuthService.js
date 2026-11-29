import api from "./api";

export const memberAuthService = {
    verifyRoom: (payload) => api.post("/member-auth/verify-room", payload),
    login: (payload) => api.post("/member-auth/login", payload),
    changePassword: (payload) =>
        api.post("/member-auth/change-password", payload),
    refresh: () => api.post("/member-auth/refresh"),
    me: () => api.get("/member-auth/me"),
    logout: () => api.post("/member-auth/logout"),
};

export default memberAuthService;
