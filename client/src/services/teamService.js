import api from "./api";

export const teamService = {
    // Form mode: create single team member & enqueue credentials email
    createMember: (payload) => api.post("/org/teams/member", payload),

    // CSV mode: bulk create members (uses workEmail & password from CSV) -> 202 Accepted
    bulkCreateMembers: ({ role, rows, fileName, fileChecksum }) =>
        api.post("/org/teams/bulk-csv", { role, rows, fileName, fileChecksum }),

    // Fetch DB departments (populates Left Sidebar DEPARTMENT section)
    getDepartments: () => api.get("/org/teams/departments"),

    // Fetch created members & their inviteStatus (QUEUED / SENT / FAILED / ACCEPTED)
    getMembers: (params = {}) => api.get("/org/teams/members", { params }),

    // Resend credentials with a fresh temporary password
    resendMemberCredentials: (memberId) =>
        api.post(`/org/teams/members/${memberId}/resend`),

    // Hierarchy Management APIs
    getHierarchyOverview: () => api.get("/org/teams/hierarchy"),

    createHierarchyTicket: (payload) =>
        api.post("/org/teams/hierarchy/tickets", payload),

    assignHierarchyMember: (ticketId, payload) =>
        api.post(`/org/teams/hierarchy/tickets/${ticketId}/assign`, payload),

    reparentHierarchyMember: (ticketId, payload) =>
        api.patch(`/org/teams/hierarchy/tickets/${ticketId}/reparent`, payload),

    removeHierarchyMember: (ticketId, employeeId) =>
        api.delete(`/org/teams/hierarchy/tickets/${ticketId}/members/${employeeId}`),

    updateHierarchyTicket: (ticketId, payload) =>
        api.patch(`/org/teams/hierarchy/tickets/${ticketId}`, payload),

    deleteHierarchyTicket: (ticketId) =>
        api.delete(`/org/teams/hierarchy/tickets/${ticketId}`),

    // Work Management (Jira-style) APIs
    getWorkOverview: (params = {}) => api.get("/org/teams/work", { params }),

    createWorkTask: (payload) => api.post("/org/teams/work", payload),

    updateWorkTask: (taskId, payload) =>
        api.patch(`/org/teams/work/${taskId}`, payload),

    deleteWorkTask: (taskId) => api.delete(`/org/teams/work/${taskId}`),
};

export default teamService;
