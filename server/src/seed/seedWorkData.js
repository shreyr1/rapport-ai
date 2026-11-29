import dotenv from "dotenv";
import { fileURLToPath } from "url";
dotenv.config({ path: fileURLToPath(new URL("../../.env", import.meta.url)) });

import mongoose from "mongoose";
import { Organization } from "../shared/models/Organization.model.js";
import { EmployeeDataSave } from "../shared/models/EmployeeDataSave.js";
import {
    HierarchyTicket,
    TICKET_THEMES,
} from "../shared/models/HierarchyTicket.model.js";
import { WorkTask } from "../shared/models/WorkTask.model.js";

const TASK_TEMPLATES = [
    {
        role: "Department Leads",
        title: "Finalize Q4 engineering roadmap and capacity plan",
        description: "Align sprint milestones, SLA targets, and hiring allocation with org leadership.",
        status: "IN_PROGRESS",
        priority: "HIGH",
        daysOffset: 6,
    },
    {
        role: "Product Managers",
        title: "Ship user onboarding telemetry and funnel specs",
        description: "Define event schema and acceptance criteria for signup drop-off tracking.",
        status: "COMPLETED",
        priority: "MEDIUM",
        daysOffset: -2,
    },
    {
        role: "Tech Leads",
        title: "Review zero-downtime DB index migration plan",
        description: "Validate compound indexes on high-write collections before production rollout.",
        status: "PENDING",
        priority: "HIGH",
        daysOffset: 4,
    },
    {
        role: "Developers",
        title: "Fix refresh-token race condition on parallel API calls",
        description: "Ensure concurrent 401 responses queue cleanly behind a single refresh request.",
        status: "PROBLEM",
        priority: "CRITICAL",
        daysOffset: 1,
        blockerNote: "Waiting on staging Redis session TTL config from CloudOps.",
    },
    {
        role: "Developers",
        title: "Implement pagination and keyboard navigation on list views",
        description: "Support 10-row paging, debounced search, and accessible focus states.",
        status: "DUE",
        priority: "MEDIUM",
        daysOffset: -3,
    },
    {
        role: "Tech Leads",
        title: "Harden CSV ingestion pipeline against formula injection",
        description: "Add unit tests for RFC 4180 escaping, null bytes, and duplicate header checks.",
        status: "COMPLETED",
        priority: "HIGH",
        daysOffset: -4,
    },
];

const daysFromNow = (offset) => {
    const d = new Date();
    d.setDate(d.getDate() + offset);
    return d;
};

const runSeedWork = async () => {
    const mongoUri = process.env.MONGO_URI || "mongodb://127.0.0.1:27017/rapport-ai";
    await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 5000 });

    const org = await Organization.findOne().sort({ createdAt: -1 });
    if (!org) {
        console.error("NO_ORG_FOUND: Please sign up an organisation first.");
        await mongoose.connection.close();
        process.exit(1);
    }

    console.log(`Seeding Work Management for: ${org.companyName} (${org._id})`);

    // Ensure at least 4 Hierarchy Tickets exist so Work Management shows rich department tickets
    let tickets = await HierarchyTicket.find({ organizationId: org._id }).sort({
        createdAt: 1,
    });

    if (tickets.length === 0) {
        const allEmployees = await EmployeeDataSave.find({
            organizationId: org._id,
            isActive: true,
        }).lean();

        const leads = allEmployees.filter((e) => e.role === "Department Leads").slice(0, 6);
        const pms = allEmployees.filter((e) => e.role === "Product Managers");
        const tls = allEmployees.filter((e) => e.role === "Tech Leads");
        const devs = allEmployees.filter((e) => e.role === "Developers");

        for (let i = 0; i < leads.length; i += 1) {
            const lead = leads[i];
            const teamPms = pms.slice(i * 2, i * 2 + 2);
            const teamTls = tls.slice(i * 2, i * 2 + 2);
            const teamDevs = devs.slice(i * 4, i * 4 + 4);

            const members = [];
            for (const pm of teamPms) {
                members.push({
                    employeeId: pm._id,
                    role: "Product Managers",
                    reportsToId: lead._id,
                });
            }
            teamTls.forEach((tl, idx) => {
                const parentPm = teamPms[idx % Math.max(1, teamPms.length)];
                members.push({
                    employeeId: tl._id,
                    role: "Tech Leads",
                    reportsToId: parentPm ? parentPm._id : lead._id,
                });
            });
            teamDevs.forEach((dev, idx) => {
                const parentTl = teamTls[idx % Math.max(1, teamTls.length)];
                members.push({
                    employeeId: dev._id,
                    role: "Developers",
                    reportsToId: parentTl ? parentTl._id : lead._id,
                });
            });

            await HierarchyTicket.create({
                organizationId: org._id,
                departmentLeadId: lead._id,
                title: lead.department,
                description: `Led by ${lead.name} (${lead.department}).`,
                themeColor: TICKET_THEMES[i % TICKET_THEMES.length],
                members,
            });
        }

        tickets = await HierarchyTicket.find({ organizationId: org._id }).sort({
            createdAt: 1,
        });
        console.log(`Created ${tickets.length} Hierarchy Tickets for demo.`);
    }

    // Remove previously seeded tasks for clean idempotency
    await WorkTask.deleteMany({ organizationId: org._id });

    const docsToInsert = [];
    let seq = 101;

    for (const ticket of tickets) {
        const prefix =
            (ticket.title || "WRK")
                .replace(/[^a-zA-Z]/g, "")
                .slice(0, 3)
                .toUpperCase() || "WRK";

        const members = ticket.members || [];

        for (const tpl of TASK_TEMPLATES) {
            let assigneeId = null;
            let accountableHeadId = null;

            if (tpl.role === "Department Leads") {
                assigneeId = ticket.departmentLeadId;
                accountableHeadId = null;
            } else {
                const candidates = members.filter((m) => m.role === tpl.role);
                const chosen = candidates[seq % Math.max(1, candidates.length)];
                if (chosen) {
                    assigneeId = chosen.employeeId;
                    accountableHeadId = chosen.reportsToId || ticket.departmentLeadId;
                } else {
                    // Fallback to department head if this ticket doesn't have that role yet
                    assigneeId = ticket.departmentLeadId;
                    accountableHeadId = null;
                }
            }

            const actualRole =
                String(assigneeId) === String(ticket.departmentLeadId)
                    ? "Department Leads"
                    : tpl.role;

            docsToInsert.push({
                organizationId: org._id,
                taskKey: `${prefix}-${seq}`,
                ticketId: ticket._id,
                department: ticket.title,
                title: tpl.title,
                description: tpl.description,
                assigneeId,
                assigneeRole: actualRole,
                accountableHeadId,
                status: tpl.status,
                priority: tpl.priority,
                dueDate: daysFromNow(tpl.daysOffset),
                blockerNote: tpl.blockerNote || "",
                completedAt: tpl.status === "COMPLETED" ? new Date() : null,
            });
            seq += 1;
        }
    }

    await WorkTask.insertMany(docsToInsert);

    console.log("========================================");
    console.log("WORK MANAGEMENT SEED COMPLETED!");
    console.log(`Tickets covered: ${tickets.length}`);
    console.log(`Tasks created:   ${docsToInsert.length}`);
    console.log("Statuses:        PENDING, IN_PROGRESS, COMPLETED, DUE, PROBLEM");
    console.log("========================================");

    await mongoose.connection.close();
};

runSeedWork().catch(async (err) => {
    console.error("WORK_SEED_ERROR:", err);
    try {
        await mongoose.connection.close();
    } catch {
        // ignore
    }
    process.exit(1);
});
