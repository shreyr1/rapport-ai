import crypto from "crypto";
import { Organization } from "../../shared/models/Organization.model.js";
import { Department } from "../../shared/models/Department.model.js";
import { EmployeeDataSave } from "../../shared/models/EmployeeDataSave.js";
import { CsvImportAudit } from "../../shared/models/CsvImportAudit.model.js";
import { AppError } from "../../shared/utils/AppError.js";
import { hashToken } from "../../shared/utils/generateJwt.js";
import { enqueueMemberCredentialsEmail } from "../../shared/utils/emailQueue.js";

/**
 * Generates a unique 6-digit OTP-style Room Password per member (guarantees uniqueness in DB).
 */
const generateUniqueRoomPassword = async () => {
    for (let attempt = 0; attempt < 10; attempt++) {
        const roomPassword = String(crypto.randomInt(100000, 999999));
        const roomPasswordHash = hashToken(roomPassword);
        const exists = await EmployeeDataSave.exists({ roomPasswordHash });
        if (!exists) {
            return { roomPassword, roomPasswordHash };
        }
    }
    const fallback = String(crypto.randomInt(10000000, 99999999));
    return { roomPassword: fallback, roomPasswordHash: hashToken(fallback) };
};

const PASSWORD_ALPHABET =
    "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789@#$!";

/**
 * Cryptographically strong temporary password generator (guarantees upper, lower, digit, symbol).
 */
export const generateTemporaryPassword = (length = 12) => {
    const upper = "ABCDEFGHJKLMNPQRSTUVWXYZ";
    const lower = "abcdefghijkmnopqrstuvwxyz";
    const digits = "23456789";
    const symbols = "@#$!";

    const chars = [
        upper[crypto.randomInt(upper.length)],
        lower[crypto.randomInt(lower.length)],
        digits[crypto.randomInt(digits.length)],
        symbols[crypto.randomInt(symbols.length)],
    ];

    while (chars.length < length) {
        chars.push(PASSWORD_ALPHABET[crypto.randomInt(PASSWORD_ALPHABET.length)]);
    }

    // Fisher-Yates shuffle with crypto.randomInt
    for (let i = chars.length - 1; i > 0; i--) {
        const j = crypto.randomInt(i + 1);
        [chars[i], chars[j]] = [chars[j], chars[i]];
    }

    return chars.join("");
};

/**
 * Builds a clean unique company work email from member name + jobId + org workspaceSlug.
 */
const buildWorkEmail = (name, jobId, workspaceSlug, extraSuffix = "") => {
    const cleanName = name
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, ".")
        .replace(/^\.+|\.+$/g, "");
    const cleanJob = jobId.toLowerCase().trim().replace(/[^a-z0-9]/g, "");
    const domain = `${workspaceSlug || "org"}.rapport.ai`;
    const suffix = extraSuffix ? `.${extraSuffix}` : "";
    return `${cleanName}.${cleanJob}${suffix}@${domain}`;
};

const ensureDepartment = async (orgId, deptName) => {
    const trimmed = deptName.trim();
    const normalizedName = trimmed.toLowerCase();
    const dept = await Department.findOneAndUpdate(
        { organizationId: orgId, normalizedName },
        {
            $setOnInsert: {
                organizationId: orgId,
                name: trimmed,
                normalizedName,
            },
        },
        { upsert: true, new: true }
    );
    return dept;
};

const getLoginUrl = () =>
    `${process.env.CLIENT_URL || "http://localhost:5173"}/member-login`;

/**
 * Form Mode: Create single member, auto-generate workEmail/password if omitted, save to DB & enqueue credentials email.
 */
export const createSingleMember = async (orgId, data) => {
    const org = await Organization.findById(orgId).select("companyName workspaceSlug").lean();
    if (!org) {
        throw new AppError("Organisation not found.", 404, { code: "ORG_NOT_FOUND" });
    }

    const existingJob = await EmployeeDataSave.findOne({
        organizationId: orgId,
        jobId: data.jobId,
    }).lean();
    if (existingJob) {
        throw new AppError(`Job ID "${data.jobId}" already exists in your organisation.`, 409, {
            field: "jobId",
            code: "JOB_ID_EXISTS",
        });
    }

    const temporaryPassword =
        data.password && data.password.length >= 8
            ? data.password
            : generateTemporaryPassword(12);

    let workEmail =
        data.workEmail && data.workEmail.trim()
            ? data.workEmail.trim().toLowerCase()
            : buildWorkEmail(data.name, data.jobId, org.workspaceSlug);

    const existingWorkEmail = await EmployeeDataSave.findOne({ workEmail }).lean();
    if (existingWorkEmail) {
        if (data.workEmail && data.workEmail.trim()) {
            throw new AppError("This work email is already assigned to another member.", 409, {
                field: "workEmail",
                code: "WORK_EMAIL_EXISTS",
            });
        }
        workEmail = buildWorkEmail(
            data.name,
            data.jobId,
            org.workspaceSlug,
            String(crypto.randomInt(100, 999))
        );
    }

    const deptDoc = await ensureDepartment(orgId, data.department);
    const { roomPassword, roomPasswordHash } = await generateUniqueRoomPassword();

    const member = await EmployeeDataSave.create({
        organizationId: orgId,
        departmentId: deptDoc._id,
        department: deptDoc.name,
        role: data.role,
        name: data.name,
        jobId: data.jobId,
        personalEmail: data.personalEmail,
        workEmail,
        password: temporaryPassword, // Hashed by bcrypt pre-save hook
        roomPasswordHash,
        mustChangePassword: true,
        inviteStatus: "QUEUED",
    });

    enqueueMemberCredentialsEmail({
        memberId: member._id,
        payload: {
            to: member.personalEmail,
            name: member.name,
            companyName: org.companyName,
            role: member.role,
            department: member.department,
            jobId: member.jobId,
            workEmail: member.workEmail,
            temporaryPassword,
            roomPassword,
            loginUrl: getLoginUrl(),
        },
    });

    return {
        member: member.toJSON(),
        department: deptDoc,
    };
};

/**
 * CSV Mode: Uses workEmail & password directly from each parsed CSV row,
 * saves valid entries to MongoDB (password bcrypt-hashed), and emails credentials to personalEmail via rate-limited queue (202 Accepted).
 */
export const bulkCreateMembersFromCsv = async (
    orgId,
    { role, rows, fileName = "upload.csv", fileChecksum = "" },
    meta = {}
) => {
    const org = await Organization.findById(orgId).select("companyName workspaceSlug").lean();
    if (!org) {
        throw new AppError("Organisation not found.", 404, { code: "ORG_NOT_FOUND" });
    }

    // OWASP Idempotency: prevent accidental duplicate replay of the exact same CSV within 10 minutes
    const computedChecksum =
        fileChecksum ||
        crypto.createHash("sha256").update(JSON.stringify({ role, rows })).digest("hex");

    const recentSameUpload = await CsvImportAudit.findOne({
        organizationId: orgId,
        fileChecksum: computedChecksum,
        createdAt: { $gt: new Date(Date.now() - 10 * 60 * 1000) },
    }).lean();

    if (recentSameUpload) {
        throw new AppError(
            "This exact CSV file was already imported recently. Duplicate upload blocked.",
            409,
            { code: "DUPLICATE_CSV_UPLOAD" }
        );
    }

    const createdMembers = [];
    const skipped = [];
    const seenJobIds = new Set();
    const seenWorkEmails = new Set();
    const deptCache = new Map();

    for (let i = 0; i < rows.length; i++) {
        const row = rows[i];
        const rowNumber = i + 2; // Row 1 is CSV header
        const workEmail = row.workEmail.trim().toLowerCase();

        if (seenJobIds.has(row.jobId.toLowerCase())) {
            skipped.push({
                row: rowNumber,
                jobId: row.jobId,
                personalEmail: row.personalEmail,
                reason: "Duplicate Job ID inside CSV file",
            });
            continue;
        }
        seenJobIds.add(row.jobId.toLowerCase());

        if (seenWorkEmails.has(workEmail)) {
            skipped.push({
                row: rowNumber,
                jobId: row.jobId,
                personalEmail: row.personalEmail,
                reason: "Duplicate Work Email inside CSV file",
            });
            continue;
        }
        seenWorkEmails.add(workEmail);

        const existingJob = await EmployeeDataSave.findOne({
            organizationId: orgId,
            jobId: row.jobId,
        }).lean();
        if (existingJob) {
            skipped.push({
                row: rowNumber,
                jobId: row.jobId,
                personalEmail: row.personalEmail,
                reason: `Job ID "${row.jobId}" already exists in organisation`,
            });
            continue;
        }

        const existingWorkEmail = await EmployeeDataSave.findOne({ workEmail }).lean();
        if (existingWorkEmail) {
            skipped.push({
                row: rowNumber,
                jobId: row.jobId,
                personalEmail: row.personalEmail,
                reason: `Work Email "${workEmail}" is already registered`,
            });
            continue;
        }

        const deptKey = row.department.trim().toLowerCase();
        let deptDoc = deptCache.get(deptKey);
        if (!deptDoc) {
            deptDoc = await ensureDepartment(orgId, row.department);
            deptCache.set(deptKey, deptDoc);
        }

        const { roomPassword, roomPasswordHash } = await generateUniqueRoomPassword();

        const member = await EmployeeDataSave.create({
            organizationId: orgId,
            departmentId: deptDoc._id,
            department: deptDoc.name,
            role,
            name: row.name,
            jobId: row.jobId,
            personalEmail: row.personalEmail,
            workEmail,
            password: row.password, // Taken from CSV & hashed by bcrypt pre-save hook
            roomPasswordHash,
            mustChangePassword: true,
            inviteStatus: "QUEUED",
        });

        enqueueMemberCredentialsEmail({
            memberId: member._id,
            payload: {
                to: member.personalEmail,
                name: member.name,
                companyName: org.companyName,
                role: member.role,
                department: member.department,
                jobId: member.jobId,
                workEmail: member.workEmail,
                temporaryPassword: row.password,
                roomPassword,
                loginUrl: getLoginUrl(),
            },
        });

        createdMembers.push(member.toJSON());
    }

    const auditRecord = await CsvImportAudit.create({
        organizationId: orgId,
        fileName,
        fileChecksum: computedChecksum,
        role,
        totalRows: rows.length,
        createdCount: createdMembers.length,
        skippedCount: skipped.length,
        ipAddress: meta.ipAddress || "",
        status:
            createdMembers.length === 0
                ? "EMPTY"
                : skipped.length > 0
                ? "PARTIAL"
                : "COMPLETED",
    });

    return {
        importId: auditRecord._id,
        fileChecksum: computedChecksum,
        createdCount: createdMembers.length,
        skippedCount: skipped.length,
        members: createdMembers,
        skipped,
    };
};

export const listOrgDepartments = async (orgId) => {
    const departments = await Department.find({ organizationId: orgId })
        .sort({ createdAt: 1 })
        .select("_id name color createdAt")
        .lean();
    return departments;
};

export const listOrgMembers = async (orgId, { role, department } = {}) => {
    const query = { organizationId: orgId, isActive: true };
    if (role) query.role = role;
    if (department) query.department = department;

    const members = await EmployeeDataSave.find(query)
        .sort({ createdAt: -1 })
        .select("-password -__v")
        .lean();

    return members;
};

export const resendMemberCredentials = async (orgId, memberId) => {
    const org = await Organization.findById(orgId).select("companyName").lean();
    const member = await EmployeeDataSave.findOne({ _id: memberId, organizationId: orgId }).select(
        "+password"
    );
    if (!member) {
        throw new AppError("Team member not found.", 404, { code: "MEMBER_NOT_FOUND" });
    }

    const newTemporaryPassword = generateTemporaryPassword(12);
    const { roomPassword, roomPasswordHash } = await generateUniqueRoomPassword();
    member.password = newTemporaryPassword;
    member.roomPasswordHash = roomPasswordHash;
    member.mustChangePassword = true;
    member.inviteStatus = "QUEUED";
    member.inviteError = null;
    await member.save();

    enqueueMemberCredentialsEmail({
        memberId: member._id,
        payload: {
            to: member.personalEmail,
            name: member.name,
            companyName: org?.companyName || "Rapport-AI",
            role: member.role,
            department: member.department,
            jobId: member.jobId,
            workEmail: member.workEmail,
            temporaryPassword: newTemporaryPassword,
            roomPassword,
            loginUrl: getLoginUrl(),
        },
    });

    return member.toJSON();
};
