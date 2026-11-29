import React, { useState } from "react";

const GenerateCredentialsPanel = ({
    mode,
    form,
    generatedPassword,
    csvFileName,
    onGenerateCredentials,
    onSendCredentials,
    loading = false,
}) => {
    const [showPassword, setShowPassword] = useState(false);
    const [copiedField, setCopiedField] = useState("");

    const handleCopy = (label, value) => {
        if (!value) return;
        navigator.clipboard?.writeText(value);
        setCopiedField(label);
        setTimeout(() => setCopiedField(""), 1500);
    };

    return (
        <div className="h-full p-6 sm:p-8 flex flex-col justify-between bg-zinc-50/50 overflow-y-auto">
            <div className="space-y-6">
                <div>
                    <span className="inline-block px-2 py-0.5 rounded-md bg-zinc-200/70 text-zinc-700 text-[11px] font-semibold uppercase tracking-wider">
                        {mode === "form" ? "Credentials & Dispatch" : "CSV Credential Dispatch"}
                    </span>
                    <h2 className="text-base font-bold text-zinc-900 mt-2">
                        {mode === "form"
                            ? "Generate Work Email & Password"
                            : "Parse CSV & Email Credentials"}
                    </h2>
                    <p className="text-xs text-zinc-500 mt-0.5 leading-relaxed">
                        {mode === "form"
                            ? "Generate company credentials and email them directly to the member's personal email."
                            : "Parses each professional's work email and password directly from the CSV, saves them securely, and emails them to their personal email."}
                    </p>
                </div>

                {mode === "form" ? (
                    <>
                        {/* Generate Button */}
                        <button
                            type="button"
                            onClick={onGenerateCredentials}
                            className="w-full py-2.5 px-4 rounded-lg border border-zinc-300 bg-white text-zinc-900 text-xs font-semibold hover:bg-zinc-100 active:scale-[0.99] transition-all"
                        >
                            Generate Work Email &amp; Password
                        </button>

                        {/* Generated Preview Box */}
                        <div className="rounded-xl border border-zinc-200 bg-white p-4 space-y-3.5 text-xs">
                            <div className="flex items-center justify-between border-b border-zinc-100 pb-2.5">
                                <span className="text-zinc-500">Role &amp; Department</span>
                                <span className="font-semibold text-zinc-900">
                                    {form.role}
                                    {form.department ? ` · ${form.department}` : ""}
                                </span>
                            </div>

                            <div className="space-y-1">
                                <div className="flex items-center justify-between">
                                    <span className="text-zinc-500">Generated Work Email</span>
                                    {form.workEmail && (
                                        <button
                                            type="button"
                                            onClick={() => handleCopy("email", form.workEmail)}
                                            className="text-[11px] font-semibold text-zinc-600 hover:text-zinc-900"
                                        >
                                            {copiedField === "email" ? "Copied" : "Copy"}
                                        </button>
                                    )}
                                </div>
                                <p className="font-mono text-zinc-900 bg-zinc-50 border border-zinc-200 rounded-lg px-3 py-2 truncate">
                                    {form.workEmail || "Click generate above..."}
                                </p>
                            </div>

                            <div className="space-y-1">
                                <div className="flex items-center justify-between">
                                    <span className="text-zinc-500">Temporary Password</span>
                                    {generatedPassword && (
                                        <div className="flex items-center gap-2.5">
                                            <button
                                                type="button"
                                                onClick={() => setShowPassword((prev) => !prev)}
                                                className="text-[11px] font-semibold text-zinc-600 hover:text-zinc-900"
                                            >
                                                {showPassword ? "Hide" : "Show"}
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => handleCopy("password", generatedPassword)}
                                                className="text-[11px] font-semibold text-zinc-600 hover:text-zinc-900"
                                            >
                                                {copiedField === "password" ? "Copied" : "Copy"}
                                            </button>
                                        </div>
                                    )}
                                </div>
                                <p className="font-mono text-zinc-900 bg-zinc-50 border border-zinc-200 rounded-lg px-3 py-2 truncate">
                                    {generatedPassword
                                        ? showPassword
                                            ? generatedPassword
                                            : "••••••••••••"
                                        : "Click generate above..."}
                                </p>
                            </div>

                            <div className="flex items-center justify-between pt-1 border-t border-zinc-100">
                                <span className="text-zinc-500">Send To (Personal Email)</span>
                                <span className="font-medium text-zinc-900 truncate max-w-[60%]">
                                    {form.personalEmail || "Not entered yet"}
                                </span>
                            </div>
                        </div>
                    </>
                ) : (
                    /* CSV Mode Right Summary */
                    <div className="rounded-xl border border-zinc-200 bg-white p-5 space-y-3 text-xs">
                        <div className="flex items-center justify-between">
                            <span className="text-zinc-500">Selected Role</span>
                            <span className="font-semibold text-zinc-900">{form.role}</span>
                        </div>
                        <div className="flex items-center justify-between">
                            <span className="text-zinc-500">Selected File</span>
                            <span className="font-mono text-zinc-900 truncate max-w-[60%]">
                                {csvFileName || "No file chosen"}
                            </span>
                        </div>
                        <p className="text-[11px] text-zinc-500 pt-2 border-t border-zinc-100 leading-relaxed">
                            Each row&apos;s existing work email and password from the CSV will be saved (bcrypt-hashed) and sent directly to their personal email via the rate-limited queue.
                        </p>
                    </div>
                )}
            </div>

            {/* Bottom Send Button */}
            <div className="pt-6">
                <button
                    type="button"
                    disabled={loading}
                    onClick={onSendCredentials}
                    className="w-full py-2.5 px-5 rounded-lg bg-zinc-900 text-white text-sm font-semibold hover:bg-zinc-800 active:scale-[0.99] transition-all disabled:bg-zinc-400"
                >
                    {loading
                        ? "Sending..."
                        : mode === "form"
                        ? "Save & Send Email"
                        : "Upload CSV & Send Emails"}
                </button>
            </div>
        </div>
    );
};

export default GenerateCredentialsPanel;
