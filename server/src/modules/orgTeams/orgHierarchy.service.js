import { EmployeeDataSave } from "../../shared/models/EmployeeDataSave.js";
import {
    HierarchyTicket,
    TICKET_THEMES,
} from "../../shared/models/HierarchyTicket.model.js";
import { AppError } from "../../shared/utils/AppError.js";

const ROLE_LEVEL = {
    "Department Leads": 1,
    "Product Managers": 2,
    "Tech Leads": 3,
    Developers: 4,
};

const POPULATE_EMPLOYEE_FIELDS = "name role department jobId workEmail personalEmail";

const populateTicket = (query) =>
    query
        .populate("departmentLeadId", POPULATE_EMPLOYEE_FIELDS)
        .populate("members.employeeId", POPULATE_EMPLOYEE_FIELDS)
        .populate("members.reportsToId", POPULATE_EMPLOYEE_FIELDS);

/**
 * Picks the parent node in `candidates` with the fewest direct reports (balanced distribution).
 */
const pickBalancedParent = (candidates, members) => {
    if (!candidates.length) return null;
    const countMap = new Map();
    for (const c of candidates) {
        countMap.set(String(c.employeeId), 0);
    }
    for (const m of members) {
        const key = m.reportsToId ? String(m.reportsToId) : null;
        if (key && countMap.has(key)) {
            countMap.set(key, countMap.get(key) + 1);
        }
    }
    let best = candidates[0];
    let minCount = countMap.get(String(best.employeeId)) ?? 0;
    for (const c of candidates) {
        const cnt = countMap.get(String(c.employeeId)) ?? 0;
        if (cnt < minCount) {
            minCount = cnt;
            best = c;
        }
    }
    return best.employeeId;
};

/**
 * Automatically determines who a newly dropped member reports to based on role hierarchy:
 * Level 1: Department Lead (ticket root)
 * Level 2: Product Managers -> reports to Department Lead
 * Level 3: Tech Leads -> reports to a Product Manager (or Dept Lead if none yet)
 * Level 4: Developers -> reports to a Tech Lead (or PM, or Dept Lead if none yet)
 */
const resolveAutomaticParent = (ticket, role, explicitReportsToId = null) => {
    const leadId = ticket.departmentLeadId;
    const targetLevel = ROLE_LEVEL[role];

    // If caller explicitly dropped onto a specific parent node, validate it is strictly higher level
    if (explicitReportsToId) {
        if (String(explicitReportsToId) === String(leadId)) {
            return leadId;
        }
        const parentMember = ticket.members.find(
            (m) => String(m.employeeId) === String(explicitReportsToId)
        );
        if (parentMember && ROLE_LEVEL[parentMember.role] < targetLevel) {
            return parentMember.employeeId;
        }
    }

    if (role === "Product Managers") {
        return leadId;
    }

    if (role === "Tech Leads") {
        const pms = ticket.members.filter((m) => m.role === "Product Managers");
        return pms.length > 0 ? pickBalancedParent(pms, ticket.members) : leadId;
    }

    if (role === "Developers") {
        const techLeads = ticket.members.filter((m) => m.role === "Tech Leads");
        if (techLeads.length > 0) {
            return pickBalancedParent(techLeads, ticket.members);
        }
        const pms = ticket.members.filter((m) => m.role === "Product Managers");
        if (pms.length > 0) {
            return pickBalancedParent(pms, ticket.members);
        }
        return leadId;
    }

    return leadId;
};

/**
 * When a middle layer (PM or Tech Lead) is added to a ticket that already has
 * lower-level members reporting directly above them, automatically link those
 * members underneath the newly added manager so the 4-tier tree stays clean.
 */
const autoAttachLowerLevels = (ticket, newEmployeeId, newRole) => {
    const leadIdStr = String(ticket.departmentLeadId);

    if (newRole === "Product Managers") {
        // Attach any Tech Leads currently reporting directly to Dept Lead under this PM
        for (const m of ticket.members) {
            if (m.role === "Tech Leads" && String(m.reportsToId) === leadIdStr) {
                m.reportsToId = newEmployeeId;
            }
        }
        // Attach any Developers currently reporting directly to Dept Lead under this PM (if no Tech Leads exist)
        const hasTechLeads = ticket.members.some((m) => m.role === "Tech Leads");
        if (!hasTechLeads) {
            for (const m of ticket.members) {
                if (m.role === "Developers" && String(m.reportsToId) === leadIdStr) {
                    m.reportsToId = newEmployeeId;
                }
            }
        }
    }

    if (newRole === "Tech Leads") {
        const pmIds = new Set(
            ticket.members
                .filter((m) => m.role === "Product Managers")
                .map((m) => String(m.employeeId))
        );
        // Attach any Developers reporting to Dept Lead or directly to a PM under this new Tech Lead
        for (const m of ticket.members) {
            const parentStr = m.reportsToId ? String(m.reportsToId) : "";
            if (
                m.role === "Developers" &&
                (parentStr === leadIdStr || pmIds.has(parentStr))
            ) {
                m.reportsToId = newEmployeeId;
            }
        }
    }
};

export const getOrgHierarchyOverview = async (orgId) => {
    const [tickets, allEmployees] = await Promise.all([
        populateTicket(
            HierarchyTicket.find({ organizationId: orgId }).sort({ createdAt: 1 })
        ).lean(),
        EmployeeDataSave.find({ organizationId: orgId, isActive: true })
            .select("_id role department")
            .lean(),
    ]);

    const assignedEmployeeIds = new Set();
    let totalAssignedMembers = 0;

    for (const t of tickets) {
        if (t.departmentLeadId?._id) {
            assignedEmployeeIds.add(String(t.departmentLeadId._id));
        }
        for (const m of t.members || []) {
            if (m.employeeId?._id) {
                assignedEmployeeIds.add(String(m.employeeId._id));
                totalAssignedMembers += 1;
            }
        }
    }

    const totalManagers = allEmployees.filter(
        (e) =>
            e.role === "Department Leads" ||
            e.role === "Product Managers" ||
            e.role === "Tech Leads"
    ).length;

    const unassignedLeads = allEmployees.filter(
        (e) => e.role === "Department Leads" && !assignedEmployeeIds.has(String(e._id))
    ).length;

    return {
        tickets,
        assignedEmployeeIds: Array.from(assignedEmployeeIds),
        stats: {
            managers: totalManagers,
            teams: tickets.length,
            members: totalAssignedMembers + tickets.length,
            unassignedTeams: unassignedLeads,
            totalEmployees: allEmployees.length,
        },
    };
};

export const createHierarchyTicket = async (orgId, payload) => {
    const lead = await EmployeeDataSave.findOne({
        _id: payload.departmentLeadId,
        organizationId: orgId,
        isActive: true,
    });

    if (!lead) {
        throw new AppError("Selected Department Lead was not found.", 404);
    }

    if (lead.role !== "Department Leads") {
        throw new AppError(
            "Only a Department Lead can start a new hierarchy ticket. Drag a Department Lead first.",
            400
        );
    }

    const existing = await HierarchyTicket.findOne({
        organizationId: orgId,
        departmentLeadId: lead._id,
    });
    if (existing) {
        throw new AppError(
            `${lead.name} already has a team ticket (${existing.title}).`,
            409
        );
    }

    const existingCount = await HierarchyTicket.countDocuments({
        organizationId: orgId,
    });
    const autoTheme =
        payload.themeColor || TICKET_THEMES[existingCount % TICKET_THEMES.length];

    const created = await HierarchyTicket.create({
        organizationId: orgId,
        departmentLeadId: lead._id,
        title: payload.title || lead.department,
        description:
            payload.description ||
            `Led by ${lead.name} (${lead.department}). Drop Product Managers, Tech Leads, and Developers to build this hierarchy.`,
        themeColor: autoTheme,
        members: [],
    });

    const populated = await populateTicket(
        HierarchyTicket.findById(created._id)
    ).lean();

    return populated;
};

export const assignMemberToTicket = async (
    orgId,
    ticketId,
    { employeeId, reportsToId }
) => {
    const [ticket, employee] = await Promise.all([
        HierarchyTicket.findOne({ _id: ticketId, organizationId: orgId }),
        EmployeeDataSave.findOne({
            _id: employeeId,
            organizationId: orgId,
            isActive: true,
        }),
    ]);

    if (!ticket) {
        throw new AppError("Team ticket not found.", 404);
    }
    if (!employee) {
        throw new AppError("Team member not found.", 404);
    }
    if (employee.role === "Department Leads") {
        throw new AppError(
            "Department Leads create their own top-level ticket. Drop them on the ticket board instead.",
            400
        );
    }

    // Check if already in this ticket
    const alreadyHere = ticket.members.some(
        (m) => String(m.employeeId) === String(employee._id)
    );
    if (alreadyHere) {
        throw new AppError(
            `${employee.name} is already assigned to "${ticket.title}".`,
            409
        );
    }

    // Remove from any other ticket in the same org (so a member belongs cleanly to one hierarchy ticket)
    const otherTicket = await HierarchyTicket.findOne({
        organizationId: orgId,
        _id: { $ne: ticket._id },
        "members.employeeId": employee._id,
    });
    if (otherTicket) {
        // Re-link any children of this employee inside otherTicket up to their manager
        const departing = otherTicket.members.find(
            (m) => String(m.employeeId) === String(employee._id)
        );
        const fallbackParent = departing?.reportsToId || otherTicket.departmentLeadId;
        for (const m of otherTicket.members) {
            if (String(m.reportsToId) === String(employee._id)) {
                m.reportsToId = fallbackParent;
            }
        }
        otherTicket.members = otherTicket.members.filter(
            (m) => String(m.employeeId) !== String(employee._id)
        );
        await otherTicket.save();
    }

    const resolvedParentId = resolveAutomaticParent(
        ticket,
        employee.role,
        reportsToId
    );

    ticket.members.push({
        employeeId: employee._id,
        role: employee.role,
        reportsToId: resolvedParentId,
    });

    // Auto-organize lower-level members under this newly added PM or Tech Lead
    autoAttachLowerLevels(ticket, employee._id, employee.role);

    await ticket.save();

    const populated = await populateTicket(
        HierarchyTicket.findById(ticket._id)
    ).lean();

    return {
        ticket: populated,
        movedFromTicketTitle: otherTicket ? otherTicket.title : null,
    };
};

export const reparentMemberInTicket = async (
    orgId,
    ticketId,
    { employeeId, reportsToId }
) => {
    const ticket = await HierarchyTicket.findOne({
        _id: ticketId,
        organizationId: orgId,
    });
    if (!ticket) {
        throw new AppError("Team ticket not found.", 404);
    }

    const member = ticket.members.find(
        (m) => String(m.employeeId) === String(employeeId)
    );
    if (!member) {
        throw new AppError("Member is not in this team ticket.", 404);
    }

    const memberLevel = ROLE_LEVEL[member.role];

    if (String(reportsToId) === String(ticket.departmentLeadId)) {
        member.reportsToId = ticket.departmentLeadId;
    } else {
        const targetParent = ticket.members.find(
            (m) => String(m.employeeId) === String(reportsToId)
        );
        if (!targetParent) {
            throw new AppError("Target manager is not in this team ticket.", 404);
        }
        if (ROLE_LEVEL[targetParent.role] >= memberLevel) {
            throw new AppError(
                `A ${member.role.slice(0, -1)} must report to a higher level in the hierarchy.`,
                400
            );
        }
        member.reportsToId = targetParent.employeeId;
    }

    await ticket.save();

    return populateTicket(HierarchyTicket.findById(ticket._id)).lean();
};

export const removeMemberFromTicket = async (orgId, ticketId, employeeId) => {
    const ticket = await HierarchyTicket.findOne({
        _id: ticketId,
        organizationId: orgId,
    });
    if (!ticket) {
        throw new AppError("Team ticket not found.", 404);
    }

    const target = ticket.members.find(
        (m) => String(m.employeeId) === String(employeeId)
    );
    if (!target) {
        throw new AppError("Member not found in this ticket.", 404);
    }

    const fallbackParent = target.reportsToId || ticket.departmentLeadId;
    for (const m of ticket.members) {
        if (String(m.reportsToId) === String(employeeId)) {
            m.reportsToId = fallbackParent;
        }
    }

    ticket.members = ticket.members.filter(
        (m) => String(m.employeeId) !== String(employeeId)
    );
    await ticket.save();

    return populateTicket(HierarchyTicket.findById(ticket._id)).lean();
};

export const updateHierarchyTicket = async (orgId, ticketId, payload) => {
    const ticket = await HierarchyTicket.findOne({
        _id: ticketId,
        organizationId: orgId,
    });
    if (!ticket) {
        throw new AppError("Team ticket not found.", 404);
    }

    if (payload.title !== undefined) ticket.title = payload.title;
    if (payload.description !== undefined) ticket.description = payload.description;
    if (payload.themeColor !== undefined) ticket.themeColor = payload.themeColor;

    await ticket.save();
    return populateTicket(HierarchyTicket.findById(ticket._id)).lean();
};

export const deleteHierarchyTicket = async (orgId, ticketId) => {
    const deleted = await HierarchyTicket.findOneAndDelete({
        _id: ticketId,
        organizationId: orgId,
    });
    if (!deleted) {
        throw new AppError("Team ticket not found.", 404);
    }
    return { deletedId: deleted._id };
};
