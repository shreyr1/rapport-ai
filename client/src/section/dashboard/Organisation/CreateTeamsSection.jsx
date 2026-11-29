import React, { useState, useRef } from "react";
import { useAuth } from "../../../context/AuthContext";
import { useToast } from "../../../context/ToastContext";
import teamService from "../../../services/teamService";
import {
    validateEmail,
    validateJobId,
    validatePersonName,
} from "../../../lib/inputValidation";
import CreateTeamFormPanel from "../../dashboardOtherSection/Organisation/CreateTeamFormPanel";
import GenerateCredentialsPanel from "../../dashboardOtherSection/Organisation/GenerateCredentialsPanel";

const generateRandomPassword = (length = 12) => {
    const upper = "ABCDEFGHJKLMNPQRSTUVWXYZ";
    const lower = "abcdefghijkmnopqrstuvwxyz";
    const digits = "23456789";
    const symbols = "@#$!";
    const all = upper + lower + digits + symbols;
    const chars = [
        upper[Math.floor(Math.random() * upper.length)],
        lower[Math.floor(Math.random() * lower.length)],
        digits[Math.floor(Math.random() * digits.length)],
        symbols[Math.floor(Math.random() * symbols.length)],
    ];
    while (chars.length < length) {
        chars.push(all[Math.floor(Math.random() * all.length)]);
    }
    return chars.sort(() => Math.random() - 0.5).join("");
};

const FORMULA_TRIGGER_REGEX = /^[=+\-@\t\r]/;
const MAX_CELL_LENGTH = 254;
const MAX_COLUMNS = 12;

/**
 * Computes SHA-256 hex checksum of the uploaded CSV file for server-side idempotency & audit logs.
 */
const computeFileSha256 = async (file) => {
    if (!window.crypto?.subtle) return undefined;
    const buf = await file.arrayBuffer();
    const hashBuffer = await window.crypto.subtle.digest("SHA-256", buf);
    return Array.from(new Uint8Array(hashBuffer))
        .map((b) => b.toString(16).padStart(2, "0"))
        .join("");
};

/**
 * OWASP-hardened CSV parser:
 * - Rejects binary/null bytes & non-UTF8 content (never trusts filename/Content-Type alone)
 * - Rejects duplicate headers, excessive columns, oversized cells, and CSV formula injection (=, +, -, @)
 */
const parseCsvText = (csvText) => {
    if (/\0/.test(csvText) || /[\u0000-\u0008\u000B\u000C\u000E-\u001F]/.test(csvText)) {
        throw new Error("CSV file contains unsafe binary or null-byte characters.");
    }

    const lines = csvText
        .replace(/^\uFEFF/, "")
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean);

    if (lines.length < 2) return [];

    const splitLine = (line) => {
        const result = [];
        let current = "";
        let inQuotes = false;
        for (let i = 0; i < line.length; i++) {
            const ch = line[i];
            if (ch === '"' && inQuotes && line[i + 1] === '"') {
                current += '"';
                i++;
            } else if (ch === '"') {
                inQuotes = !inQuotes;
            } else if (ch === "," && !inQuotes) {
                result.push(current.trim());
                current = "";
            } else {
                current += ch;
            }
        }
        result.push(current.trim());
        return result;
    };

    const headers = splitLine(lines[0]).map((h) => h.toLowerCase().replace(/\s+/g, ""));
    if (headers.length > MAX_COLUMNS) {
        throw new Error(`CSV has too many columns (max ${MAX_COLUMNS} allowed).`);
    }
    if (new Set(headers).size !== headers.length) {
        throw new Error("CSV header row contains duplicate column names.");
    }

    const findIdx = (aliases) => headers.findIndex((h) => aliases.includes(h));

    const nameIdx = findIdx(["name", "fullname"]);
    const personalEmailIdx = findIdx(["personalemail", "personal_email"]);
    const workEmailIdx = findIdx(["workemail", "work_email", "email"]);
    const passwordIdx = findIdx(["password", "pass", "temppassword"]);
    const jobIdIdx = findIdx(["jobid", "job_id", "employeeid", "empid"]);
    const deptIdx = findIdx(["department", "dept"]);

    if (
        nameIdx === -1 ||
        personalEmailIdx === -1 ||
        workEmailIdx === -1 ||
        passwordIdx === -1 ||
        jobIdIdx === -1 ||
        deptIdx === -1
    ) {
        throw new Error(
            "CSV must include headers: name, personalEmail, workEmail, password, jobId, department"
        );
    }

    return lines.slice(1).map((line, idx) => {
        const cols = splitLine(line);
        const row = {
            name: cols[nameIdx] || "",
            personalEmail: (cols[personalEmailIdx] || "").toLowerCase(),
            workEmail: (cols[workEmailIdx] || "").toLowerCase(),
            password: cols[passwordIdx] || "",
            jobId: cols[jobIdIdx] || "",
            department: cols[deptIdx] || "",
        };

        for (const [key, val] of Object.entries(row)) {
            if (val.length > MAX_CELL_LENGTH) {
                throw new Error(`Row ${idx + 2}: "${key}" exceeds maximum allowed length.`);
            }
            if (FORMULA_TRIGGER_REGEX.test(val)) {
                throw new Error(
                    `Row ${idx + 2}: "${key}" starts with an unsafe formula character (=, +, -, @).`
                );
            }
        }

        return row;
    });
};

const CreateTeamsSection = ({ onDepartmentsUpdated }) => {
    const { organization } = useAuth();
    const toast = useToast();
    const inFlightRef = useRef(false);

    const [mode, setMode] = useState("form"); // "form" | "csv"
    const [loading, setLoading] = useState(false);
    const [form, setForm] = useState({
        role: "Department Leads",
        name: "",
        workEmail: "",
        personalEmail: "",
        jobId: "",
        department: "",
    });
    const [generatedPassword, setGeneratedPassword] = useState("");
    const [csvFile, setCsvFile] = useState(null);

    const handleChange = (e) => {
        const { name, value } = e.target;
        setForm((prev) => ({ ...prev, [name]: value }));
    };

    const handleGenerateCredentials = () => {
        if (!form.name.trim()) {
            toast.error("Please enter the member's name first.");
            return;
        }
        const slug = organization?.workspaceSlug || "company";
        const cleanName = form.name
            .trim()
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, ".")
            .replace(/^\.+|\.+$/g, "");
        const suffix = form.jobId
            ? `.${form.jobId.trim().toLowerCase().replace(/[^a-z0-9]/g, "")}`
            : "";

        const workEmail = `${cleanName}${suffix}@${slug}.rapport.ai`;
        const password = generateRandomPassword(12);

        setForm((prev) => ({ ...prev, workEmail }));
        setGeneratedPassword(password);
        toast.success("Work email and temporary password generated!");
    };

    const handleCsvFileChange = (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        if (!file.name.toLowerCase().endsWith(".csv")) {
            toast.error("Please select a valid .csv file.");
            return;
        }
        if (file.size > 2 * 1024 * 1024) {
            toast.error("CSV file must be smaller than 2 MB.");
            return;
        }
        setCsvFile(file);
        toast.success(`Loaded ${file.name}`);
    };

    const handleDownloadSampleCsv = () => {
        const sample =
            "name,personalEmail,workEmail,password,jobId,department\nShrey Rastogi,shrey@gmail.com,shrey@company.com,TempPass@123,EMP-101,Frontend\nShivam Rai,shivam@gmail.com,shivam@company.com,TempPass@456,EMP-102,Backend\n";
        const blob = new Blob([sample], { type: "text/csv;charset=utf-8;" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = "rapport-ai-team-template.csv";
        a.click();
        URL.revokeObjectURL(url);
    };

    const handleSendCredentials = async () => {
        if (inFlightRef.current) return;

        if (mode === "form") {
            const errMsg =
                validatePersonName(form.name) ||
                validateJobId(form.jobId) ||
                validateEmail(form.personalEmail) ||
                (!form.department.trim() ? "Please enter a department." : null);
            if (errMsg) {
                toast.error(errMsg);
                return;
            }

            inFlightRef.current = true;
            setLoading(true);
            try {
                const payload = {
                    role: form.role,
                    name: form.name.trim(),
                    personalEmail: form.personalEmail.trim().toLowerCase(),
                    jobId: form.jobId.trim(),
                    department: form.department.trim(),
                    ...(form.workEmail.trim()
                        ? { workEmail: form.workEmail.trim().toLowerCase() }
                        : {}),
                    ...(generatedPassword ? { password: generatedPassword } : {}),
                };

                const res = await teamService.createMember(payload);
                toast.success(
                    res.data?.message ||
                    "Member created and credentials emailed!"
                );

                // Reset form for next entry & refresh sidebar departments
                setForm((prev) => ({
                    role: prev.role,
                    name: "",
                    workEmail: "",
                    personalEmail: "",
                    jobId: "",
                    department: "",
                }));
                setGeneratedPassword("");
                if (onDepartmentsUpdated) onDepartmentsUpdated();
            } catch (err) {
                toast.error(
                    err?.response?.data?.message ||
                    "Could not create team member. Please try again."
                );
            } finally {
                inFlightRef.current = false;
                setLoading(false);
            }
        } else {
            if (!csvFile) {
                toast.error("Please choose a CSV file first.");
                return;
            }

            inFlightRef.current = true;
            setLoading(true);
            try {
                const [text, fileChecksum] = await Promise.all([
                    csvFile.text(),
                    computeFileSha256(csvFile),
                ]);
                const rows = parseCsvText(text);
                if (rows.length === 0) {
                    toast.error("CSV file has no data rows.");
                    return;
                }
                if (rows.length > 500) {
                    toast.error("Maximum 500 rows allowed per CSV upload.");
                    return;
                }

                const res = await teamService.bulkCreateMembers({
                    role: form.role,
                    rows,
                    fileName: csvFile.name,
                    ...(fileChecksum ? { fileChecksum } : {}),
                });
                toast.success(
                    res.data?.message ||
                    `${res.data?.createdCount || 0} member(s) queued for email delivery!`
                );
                setCsvFile(null);
                if (onDepartmentsUpdated) onDepartmentsUpdated();
            } catch (err) {
                toast.error(
                    err?.response?.data?.message ||
                    err?.message ||
                    "CSV import failed. Check your CSV format."
                );
            } finally {
                inFlightRef.current = false;
                setLoading(false);
            }
        }
    };

    return (
        <div className="space-y-5">
            <div className="w-full flex justify-between items-center gap-4">
                <div>
                    <h1 className="text-2xl sm:text-[28px] font-bold text-zinc-900 tracking-tight">
                        Create Teams
                    </h1>
                    <p className="text-xs sm:text-sm text-zinc-500 mt-1">
                        Create new teams under departments and send email invitations to team members.
                    </p>
                </div>

                {/* Grayish Glassy Sliding Icon Bar */}
                <div className="relative inline-grid grid-cols-2 p-1 rounded-xl bg-zinc-200/60 backdrop-blur-md border border-white/75 shadow-[inset_0_1px_2px_rgba(0,0,0,0.06)] shrink-0">
                    <span
                        aria-hidden="true"
                        className={`pointer-events-none absolute top-1 bottom-1 left-1 w-[calc(50%-4px)] rounded-lg bg-white/85 backdrop-blur-sm border border-white shadow-sm transition-transform duration-200 ease-out ${mode === "csv" ? "translate-x-full" : "translate-x-0"
                            }`}
                    />

                    {/* Form / Note Icon Option */}
                    <div className="relative group z-10">
                        <button
                            type="button"
                            onClick={() => setMode("form")}
                            aria-label="Create team using form"
                            aria-pressed={mode === "form"}
                            className={`w-10 h-9 flex items-center justify-center rounded-lg transition-colors cursor-pointer ${mode === "form"
                                    ? "text-zinc-900"
                                    : "text-zinc-500 hover:text-zinc-800"
                                }`}
                        >
                            <svg
                                xmlns="http://www.w3.org/2000/svg"
                                width="17"
                                height="17"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                            >
                                <path d="M12 20h9" />
                                <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
                            </svg>
                        </button>

                        <div className="pointer-events-none opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-150 absolute right-0 top-full mt-2.5 z-30 w-52 rounded-xl bg-zinc-900/95 backdrop-blur-md border border-white/10 px-3 py-2.5 shadow-xl text-left">
                            <p className="text-xs font-bold text-white">Create via Form</p>
                            <p className="text-[11px] text-zinc-300 mt-0.5 leading-snug">
                                Manually add a single or a few team members and send invites.
                            </p>
                        </div>
                    </div>

                    {/* Upload CSV File Icon Option */}
                    <div className="relative group z-10">
                        <button
                            type="button"
                            onClick={() => setMode("csv")}
                            aria-label="Upload CSV file"
                            aria-pressed={mode === "csv"}
                            className={`w-10 h-9 flex items-center justify-center rounded-lg transition-colors cursor-pointer ${mode === "csv"
                                    ? "text-zinc-900"
                                    : "text-zinc-500 hover:text-zinc-800"
                                }`}
                        >
                            <svg
                                xmlns="http://www.w3.org/2000/svg"
                                width="17"
                                height="17"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                            >
                                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                                <polyline points="14 2 14 8 20 8" />
                                <path d="M12 18v-6" />
                                <path d="m9 15 3-3 3 3" />
                            </svg>
                        </button>

                        <div className="pointer-events-none opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-150 absolute right-0 top-full mt-2.5 z-30 w-52 rounded-xl bg-zinc-900/95 backdrop-blur-md border border-white/10 px-3 py-2.5 shadow-xl text-left">
                            <p className="text-xs font-bold text-white">Upload CSV File</p>
                            <p className="text-[11px] text-zinc-300 mt-0.5 leading-snug">
                                Bulk import team members from a CSV file and email invites.
                            </p>
                        </div>
                    </div>
                </div>
            </div>

            {/* Bordered Parent Box: Left Div (Form / CSV Input) | Right Div (Generate & Send Mail) */}
            <div className="w-full min-h-[75vh] border border-zinc-200 rounded-xl bg-white/70 backdrop-blur-sm grid grid-cols-1 lg:grid-cols-2 divide-y lg:divide-y-0 lg:divide-x divide-zinc-200 overflow-hidden">
                <div>
                    <CreateTeamFormPanel
                        mode={mode}
                        form={form}
                        onChange={handleChange}
                        csvFileName={csvFile?.name || ""}
                        onCsvFileChange={handleCsvFileChange}
                        onDownloadSampleCsv={handleDownloadSampleCsv}
                    />
                </div>
                <div>
                    <GenerateCredentialsPanel
                        mode={mode}
                        form={form}
                        generatedPassword={generatedPassword}
                        csvFileName={csvFile?.name || ""}
                        onGenerateCredentials={handleGenerateCredentials}
                        onSendCredentials={handleSendCredentials}
                        loading={loading}
                    />
                </div>
            </div>
        </div>
    );
};

export default CreateTeamsSection;
