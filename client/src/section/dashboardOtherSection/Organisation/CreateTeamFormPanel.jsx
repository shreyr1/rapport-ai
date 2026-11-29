import React from "react";

const ROLE_OPTIONS = [
    "Department Leads",
    "Product Managers",
    "Tech Leads",
    "Developers",
];

const CreateTeamFormPanel = ({
    mode,
    form,
    onChange,
    csvFileName,
    onCsvFileChange,
    onDownloadSampleCsv,
}) => {
    const labelClass =
        "inline-block px-2 py-0.5 rounded-md bg-zinc-100 text-zinc-600 text-xs font-medium tracking-wide";
    const inputClass =
        "w-full border border-zinc-300 rounded-lg px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900/10 focus:border-zinc-900 transition-all placeholder:text-zinc-400 text-zinc-900 bg-white";

    return (
        <div className="h-full p-6 sm:p-8 flex flex-col justify-between overflow-y-auto">
            <div className="space-y-5">
                <div>
                    <h2 className="text-base font-bold text-zinc-900">
                        {mode === "form" ? "Member Details" : "Bulk CSV Import"}
                    </h2>
                    <p className="text-xs text-zinc-500 mt-0.5">
                        {mode === "form"
                            ? "Select role and enter member details to create their account."
                            : "Select the role group and upload a CSV file with the same member fields."}
                    </p>
                </div>

                {/* 4 Role Options Dropdown (Shared for both Form & CSV) */}
                <div className="space-y-1.5">
                    <label htmlFor="member-role" className={labelClass}>
                        Create For (Role)
                    </label>
                    <select
                        id="member-role"
                        name="role"
                        value={form.role}
                        onChange={onChange}
                        className={inputClass}
                    >
                        {ROLE_OPTIONS.map((role) => (
                            <option key={role} value={role}>
                                {role}
                            </option>
                        ))}
                    </select>
                </div>

                {mode === "form" ? (
                    <div className="space-y-4">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            {/* Name */}
                            <div className="space-y-1.5">
                                <label htmlFor="member-name" className={labelClass}>
                                    Name
                                </label>
                                <input
                                    id="member-name"
                                    type="text"
                                    name="name"
                                    placeholder="e.g., Shrey Rastogi"
                                    value={form.name}
                                    onChange={onChange}
                                    className={inputClass}
                                />
                            </div>

                            {/* Job ID */}
                            <div className="space-y-1.5">
                                <label htmlFor="member-jobId" className={labelClass}>
                                    Job ID
                                </label>
                                <input
                                    id="member-jobId"
                                    type="text"
                                    name="jobId"
                                    placeholder="e.g., EMP-1042"
                                    value={form.jobId}
                                    onChange={onChange}
                                    className={inputClass}
                                />
                            </div>
                        </div>

                        {/* Personal Email */}
                        <div className="space-y-1.5">
                            <label htmlFor="member-personalEmail" className={labelClass}>
                                Personal Email
                            </label>
                            <input
                                id="member-personalEmail"
                                type="email"
                                name="personalEmail"
                                placeholder="person@gmail.com"
                                value={form.personalEmail}
                                onChange={onChange}
                                className={inputClass}
                            />
                        </div>

                        {/* Work Email */}
                        <div className="space-y-1.5">
                            <label htmlFor="member-workEmail" className={labelClass}>
                                Work Email
                            </label>
                            <input
                                id="member-workEmail"
                                type="email"
                                name="workEmail"
                                placeholder="Auto-generated from right panel or type manually"
                                value={form.workEmail}
                                onChange={onChange}
                                className={inputClass}
                            />
                        </div>

                        {/* Department */}
                        <div className="space-y-1.5">
                            <label htmlFor="member-department" className={labelClass}>
                                Department
                            </label>
                            <input
                                id="member-department"
                                type="text"
                                name="department"
                                placeholder="e.g., Frontend, Backend, Design, QA"
                                value={form.department}
                                onChange={onChange}
                                className={inputClass}
                            />
                        </div>
                    </div>
                ) : (
                    /* CSV Upload Mode */
                    <div className="space-y-4">
                        <div className="rounded-xl border-2 border-dashed border-zinc-300 bg-zinc-50/70 p-8 text-center flex flex-col items-center justify-center gap-2.5">
                            <div className="w-10 h-10 rounded-xl bg-white border border-zinc-200 flex items-center justify-center text-zinc-700 shadow-2xs">
                                <svg
                                    xmlns="http://www.w3.org/2000/svg"
                                    width="18"
                                    height="18"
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
                            </div>
                            <div>
                                <p className="text-sm font-semibold text-zinc-900">
                                    {csvFileName || "Upload CSV file"}
                                </p>
                                <p className="text-xs text-zinc-500 mt-0.5">
                                    Columns: <span className="font-mono">name, personalEmail, workEmail, password, jobId, department</span>
                                </p>
                            </div>
                            <label className="mt-1 px-4 py-2 rounded-lg bg-zinc-900 text-white text-xs font-semibold hover:bg-zinc-800 cursor-pointer transition">
                                Choose .csv File
                                <input
                                    type="file"
                                    accept=".csv,text/csv"
                                    onChange={onCsvFileChange}
                                    className="hidden"
                                />
                            </label>
                        </div>

                        <button
                            type="button"
                            onClick={onDownloadSampleCsv}
                            className="text-xs font-semibold text-zinc-700 hover:text-zinc-900 underline underline-offset-4"
                        >
                            Download sample CSV template
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
};

export default CreateTeamFormPanel;
