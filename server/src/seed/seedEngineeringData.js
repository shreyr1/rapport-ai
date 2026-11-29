import dotenv from "dotenv";
import { fileURLToPath } from "url";
dotenv.config({ path: fileURLToPath(new URL("../../.env", import.meta.url)) });

import crypto from "crypto";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import { Organization } from "../shared/models/Organization.model.js";
import { Department } from "../shared/models/Department.model.js";
import { EmployeeDataSave } from "../shared/models/EmployeeDataSave.js";
import { hashToken } from "../shared/utils/generateJwt.js";

const ENGINEERING_DEPARTMENTS = [
    { name: "Frontend Core", color: "bg-sky-400" },
    { name: "Backend Systems", color: "bg-amber-500" },
    { name: "HLD Architecture", color: "bg-emerald-500" },
    { name: "CloudOps & SRE", color: "bg-rose-500" },
    { name: "AI & LangGraph", color: "bg-purple-500" },
    { name: "Platform Security", color: "bg-blue-500" },
    { name: "Quality Engineering", color: "bg-emerald-500" },
    { name: "Data Pipelines", color: "bg-sky-400" },
    { name: "Mobile Engineering", color: "bg-amber-500" },
    { name: "Developer Experience", color: "bg-purple-500" },
];

const FIRST_NAMES = [
    "Aarav", "Vivaan", "Aditya", "Vihaan", "Arjun", "Sai", "Reyansh", "Ayaan", "Krishna", "Ishaan",
    "Diya", "Ananya", "Aadhya", "Pari", "Saanvi", "Myra", "Meera", "Riya", "Kavya", "Neha",
    "Rohan", "Kabir", "Siddharth", "Dev", "Pranav", "Nikhil", "Karan", "Varun", "Harsh", "Yash",
    "Priya", "Sneha", "Pooja", "Nisha", "Tanvi", "Shruti", "Simran", "Aditi", "Kritika", "Nandini",
    "Manish", "Rahul", "Vikram", "Saurabh", "Deepak", "Gaurav", "Abhishek", "Tushar", "Akash", "Mayank",
    "Sonal", "Komal", "Ritika", "Pallavi", "Bhavna", "Divya", "Swati", "Sakshi", "Kirti", "Mansi",
];

const LAST_NAMES = [
    "Sharma", "Verma", "Rastogi", "Singh", "Gupta", "Patel", "Mehta", "Kapoor", "Joshi", "Nair",
    "Reddy", "Kulkarni", "Desai", "Bansal", "Agarwal", "Malhotra", "Khanna", "Chopra", "Bhatia", "Iyer",
    "Menon", "Rao", "Das", "Bose", "Sen", "Chatterjee", "Mishra", "Tiwari", "Pandey", "Dubey",
];

const pickName = (index) => {
    const first = FIRST_NAMES[index % FIRST_NAMES.length];
    const last = LAST_NAMES[Math.floor(index / FIRST_NAMES.length) % LAST_NAMES.length];
    return `${first} ${last}`;
};

const runSeed = async () => {
    const mongoUri = process.env.MONGO_URI || "mongodb://127.0.0.1:27017/rapport-ai";
    await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 5000 });

    const org = await Organization.findOne().sort({ createdAt: -1 });
    if (!org) {
        console.error("NO_ORG_FOUND: Please sign up an organisation first, then run npm run seed.");
        await mongoose.connection.close();
        process.exit(1);
    }

    console.log(`Seeding for Organisation: ${org.companyName} (${org._id})`);

    // Clean previous seed entries for idempotency (only SEED-* jobIds)
    await EmployeeDataSave.deleteMany({
        organizationId: org._id,
        jobId: { $regex: /^SEED-/ },
    });

    // 1. Upsert 10 Engineering Departments
    const deptDocs = [];
    for (const d of ENGINEERING_DEPARTMENTS) {
        const normalizedName = d.name.toLowerCase();
        const doc = await Department.findOneAndUpdate(
            { organizationId: org._id, normalizedName },
            {
                $setOnInsert: {
                    organizationId: org._id,
                    name: d.name,
                    normalizedName,
                    color: d.color,
                },
            },
            { upsert: true, new: true }
        );
        deptDocs.push(doc);
    }

    // Pre-hash shared seed password once for instant bulk insert
    const passwordHash = await bcrypt.hash("SeedPass@123", 10);
    const slug = org.workspaceSlug || "org";

    const usedRoomHashes = new Set();
    const makeRoomHash = () => {
        while (true) {
            const code = String(crypto.randomInt(100000, 999999));
            const h = hashToken(code);
            if (!usedRoomHashes.has(h)) {
                usedRoomHashes.add(h);
                return h;
            }
        }
    };

    const employees = [];
    let personCounter = 0;

    const addRoleBatch = (role, prefix, perDeptCount) => {
        let roleNum = 1;
        for (const dept of deptDocs) {
            for (let k = 0; k < perDeptCount; k++) {
                const fullName = pickName(personCounter++);
                const jobId = `SEED-${prefix}-${String(roleNum).padStart(3, "0")}`;
                const cleanName = fullName.toLowerCase().replace(/[^a-z0-9]+/g, ".");
                const workEmail = `${cleanName}.${prefix.toLowerCase()}${roleNum}@${slug}.rapport.ai`;
                const personalEmail = `${cleanName}.${prefix.toLowerCase()}${roleNum}@example.com`;

                employees.push({
                    organizationId: org._id,
                    departmentId: dept._id,
                    department: dept.name,
                    role,
                    name: fullName,
                    jobId,
                    personalEmail,
                    workEmail,
                    password: passwordHash,
                    roomPasswordHash: makeRoomHash(),
                    mustChangePassword: true,
                    inviteStatus: "SENT",
                    lastEmailSentAt: new Date(),
                    isActive: true,
                });
                roleNum++;
            }
        }
    };

    // 10 Department Leads (1 per team), 20 Product Managers (2 per team), 20 Tech Leads (2 per team), 60 Developers (6 per team)
    addRoleBatch("Department Leads", "DL", 1);
    addRoleBatch("Product Managers", "PM", 2);
    addRoleBatch("Tech Leads", "TL", 2);
    addRoleBatch("Developers", "DEV", 6);

    // insertMany bypasses pre('save') so passwordHash stays single-hashed
    await EmployeeDataSave.insertMany(employees);

    console.log("SEED_COMPLETE");
    console.log(`Organisation: ${org.companyName} (${org._id})`);
    console.log(`Departments seeded: ${deptDocs.length}`);
    console.log(`Department Leads: 10 | Product Managers: 20 | Tech Leads: 20 | Developers: 60 | Total: ${employees.length}`);

    await mongoose.connection.close();
};

runSeed().catch(async (err) => {
    console.error("SEED_ERROR:", err.message);
    await mongoose.connection.close();
    process.exit(1);
});
