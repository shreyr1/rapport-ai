import React, { useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import memberAuthService from "../../services/memberAuthService";
import { useToast } from "../../context/ToastContext";

const ROLE_OPTIONS = [
    { value: "Department Leads", label: "Department Head" },
    { value: "Product Managers", label: "Product Manager" },
    { value: "Tech Leads", label: "Tech Lead" },
    { value: "Developers", label: "Developer" },
];

const getPasswordStrength = (pw) => {
    if (!pw) return { label: "", color: "" };
    let score = 0;
    if (pw.length >= 8) score++;
    if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score++;
    if (/\d/.test(pw)) score++;
    if (/[^A-Za-z0-9]/.test(pw)) score++;
    if (score <= 2) return { label: "Easy", color: "text-red-400" };
    if (score === 3) return { label: "Fair", color: "text-amber-400" };
    return { label: "Difficult", color: "text-emerald-400" };
};

const MemberLogin = () => {
    const navigate = useNavigate();
    const toast = useToast();
    const inFlightRef = useRef(false);

    const notify = (msg, type = "info") => {
        if (type === "success") toast.success(msg);
        else if (type === "error") toast.error(msg);
        else toast(msg);
    };

    // Step 1: Role + Email + Room Code
    // Step 2: Password Login (initial temp password OR new password after reset)
    // Step 3: Mandatory First-Time Change Password -> returns to Step 2
    const [step, setStep] = useState(1);
    const [loading, setLoading] = useState(false);

    const [role, setRole] = useState("Department Leads");
    const [email, setEmail] = useState("");
    const [roomCode, setRoomCode] = useState("");
    const [verifiedInfo, setVerifiedInfo] = useState(null);

    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [justChangedPassword, setJustChangedPassword] = useState(false);

    const [newPassword, setNewPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [showNewPassword, setShowNewPassword] = useState(false);

    const strength = getPasswordStrength(newPassword);

    const handleVerifyRoom = async (e) => {
        e.preventDefault();
        if (inFlightRef.current) return;

        if (!email.trim() || !roomCode.trim()) {
            notify("Please enter your email and 6-digit room code.", "error");
            return;
        }

        inFlightRef.current = true;
        setLoading(true);
        try {
            const res = await memberAuthService.verifyRoom({
                role,
                email: email.trim().toLowerCase(),
                roomCode: roomCode.trim(),
            });
            setVerifiedInfo({
                ...res.data?.member,
                companyName: res.data?.companyName || "Rapport-AI",
            });
            notify(res.data?.message || "Room verified!", "success");
            setStep(2);
        } catch (err) {
            notify(
                err?.response?.data?.message ||
                    "Invalid role, email, or room code.",
                "error"
            );
        } finally {
            inFlightRef.current = false;
            setLoading(false);
        }
    };

    const handlePasswordLogin = async (e) => {
        e.preventDefault();
        if (inFlightRef.current) return;
        if (!password) {
            notify("Please enter your password.", "error");
            return;
        }

        inFlightRef.current = true;
        setLoading(true);
        try {
            const res = await memberAuthService.login({
                role,
                email: email.trim().toLowerCase(),
                roomCode: roomCode.trim(),
                password,
            });

            if (res.data?.requiresPasswordChange) {
                notify(
                    res.data?.message ||
                        "Please set a new password before continuing.",
                    "info"
                );
                setPassword("");
                setStep(3);
                return;
            }

            notify("Welcome to your workspace!", "success");
            navigate(res.data?.dashboardPath || "/member-login", {
                replace: true,
            });
        } catch (err) {
            notify(
                err?.response?.data?.message || "Invalid password.",
                "error"
            );
        } finally {
            inFlightRef.current = false;
            setLoading(false);
        }
    };

    const handleChangePassword = async (e) => {
        e.preventDefault();
        if (inFlightRef.current) return;

        if (newPassword !== confirmPassword) {
            notify("Passwords do not match.", "error");
            return;
        }

        inFlightRef.current = true;
        setLoading(true);
        try {
            const res = await memberAuthService.changePassword({
                newPassword,
                confirmPassword,
            });
            notify(
                res.data?.message ||
                    "Password updated! Please sign in again with your new password.",
                "success"
            );
            setNewPassword("");
            setConfirmPassword("");
            setPassword("");
            setJustChangedPassword(true);
            setStep(2);
        } catch (err) {
            notify(
                err?.response?.data?.message || "Could not update password.",
                "error"
            );
        } finally {
            inFlightRef.current = false;
            setLoading(false);
        }
    };

    return (
        <div
            className="min-h-screen w-full bg-black text-white px-6 sm:px-14 py-12 flex flex-col items-center justify-center"
            style={{ fontFamily: '"Plus Jakarta Sans", sans-serif' }}
        >
            <div className="w-full max-w-md">
                {/* Breadcrumb / Step */}
                <div className="mb-6 flex items-center gap-2 text-xs text-zinc-400">
                    <span className="px-2.5 py-1 rounded-md bg-zinc-900/70 text-zinc-400 font-medium">
                        Member Room Access
                    </span>
                    <span className="text-zinc-600">/</span>
                    <span className="text-zinc-400">
                        Step {step}/3
                    </span>
                </div>

                {/* Heading */}
                {step === 1 && (
                    <>
                        <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-white">
                            Enter Your Room
                        </h1>
                        <p className="text-sm text-zinc-400 mt-2 mb-8">
                            Select your post and verify your email with the 6-digit room code sent to your inbox.
                        </p>

                        <form onSubmit={handleVerifyRoom} className="space-y-5">
                            <div>
                                <label className="inline-block mb-2 px-2.5 py-0.5 rounded bg-zinc-900/70 text-zinc-400 text-xs font-medium">
                                    Your Post
                                </label>
                                <select
                                    value={role}
                                    onChange={(e) => setRole(e.target.value)}
                                    className="w-full rounded-lg bg-zinc-950 border border-zinc-800 px-3.5 py-3 text-sm text-white focus:outline-none focus:border-zinc-500 cursor-pointer"
                                >
                                    {ROLE_OPTIONS.map((opt) => (
                                        <option key={opt.value} value={opt.value} className="bg-zinc-950">
                                            {opt.label}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div>
                                <label className="inline-block mb-2 px-2.5 py-0.5 rounded bg-zinc-900/70 text-zinc-400 text-xs font-medium">
                                    Work or Personal Email
                                </label>
                                <input
                                    type="email"
                                    required
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    placeholder="name@company.rapport.ai"
                                    className="w-full rounded-lg bg-zinc-950 border border-zinc-800 px-3.5 py-3 text-sm text-white placeholder:text-zinc-600 focus:outline-none focus:border-zinc-500"
                                />
                            </div>

                            <div>
                                <label className="inline-block mb-2 px-2.5 py-0.5 rounded bg-zinc-900/70 text-zinc-400 text-xs font-medium">
                                    Room Code (from Email)
                                </label>
                                <input
                                    type="text"
                                    required
                                    inputMode="numeric"
                                    maxLength={8}
                                    value={roomCode}
                                    onChange={(e) =>
                                        setRoomCode(e.target.value.replace(/\D/g, ""))
                                    }
                                    placeholder="6-digit room code"
                                    className="w-full rounded-lg bg-zinc-950 border border-zinc-800 px-3.5 py-3 text-sm tracking-[0.25em] text-white placeholder:tracking-normal placeholder:text-zinc-600 focus:outline-none focus:border-zinc-500"
                                />
                            </div>

                            <button
                                type="submit"
                                disabled={loading}
                                className="w-full rounded-lg bg-white text-black font-semibold text-sm py-3 hover:bg-zinc-200 transition-colors disabled:opacity-50 cursor-pointer"
                            >
                                {loading ? "Verifying Room..." : "Verify Room"}
                            </button>
                        </form>
                    </>
                )}

                {step === 2 && (
                    <>
                        <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-white">
                            {justChangedPassword ? "Sign In Again" : "Sign In to Workspace"}
                        </h1>
                        <p className="text-sm text-zinc-400 mt-2 mb-6">
                            {justChangedPassword
                                ? "Your password has been updated. Enter your new password to access your dashboard."
                                : "Room verified. Enter the password from your email to continue."}
                        </p>

                        {verifiedInfo && (
                            <div className="mb-6 rounded-lg border border-zinc-800 bg-zinc-950 px-4 py-3 text-xs space-y-1">
                                <p className="text-white font-semibold">
                                    {verifiedInfo.name} · {verifiedInfo.companyName}
                                </p>
                                <p className="text-zinc-400">
                                    {verifiedInfo.role} · {verifiedInfo.department} · {verifiedInfo.workEmail}
                                </p>
                            </div>
                        )}

                        <form onSubmit={handlePasswordLogin} className="space-y-5">
                            <div>
                                <div className="flex items-center justify-between mb-2">
                                    <label className="px-2.5 py-0.5 rounded bg-zinc-900/70 text-zinc-400 text-xs font-medium">
                                        {justChangedPassword ? "New Password" : "Password"}
                                    </label>
                                    <button
                                        type="button"
                                        onClick={() => setShowPassword((v) => !v)}
                                        className="text-xs text-zinc-400 hover:text-white cursor-pointer"
                                    >
                                        {showPassword ? "Hide" : "Show"}
                                    </button>
                                </div>
                                <input
                                    type={showPassword ? "text" : "password"}
                                    required
                                    autoFocus
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    placeholder="Enter password"
                                    className="w-full rounded-lg bg-zinc-950 border border-zinc-800 px-3.5 py-3 text-sm text-white placeholder:text-zinc-600 focus:outline-none focus:border-zinc-500"
                                />
                            </div>

                            <button
                                type="submit"
                                disabled={loading}
                                className="w-full rounded-lg bg-white text-black font-semibold text-sm py-3 hover:bg-zinc-200 transition-colors disabled:opacity-50 cursor-pointer"
                            >
                                {loading ? "Signing In..." : "Continue"}
                            </button>

                            <button
                                type="button"
                                onClick={() => {
                                    setStep(1);
                                    setPassword("");
                                    setJustChangedPassword(false);
                                }}
                                className="w-full text-center text-xs text-zinc-500 hover:text-zinc-300 cursor-pointer"
                            >
                                ← Change room code or email
                            </button>
                        </form>
                    </>
                )}

                {step === 3 && (
                    <>
                        <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-white">
                            Set Your New Password
                        </h1>
                        <p className="text-sm text-zinc-400 mt-2 mb-8">
                            First-time login requires changing your temporary password. After updating, sign in once more to unlock your dashboard.
                        </p>

                        <form onSubmit={handleChangePassword} className="space-y-5">
                            <div>
                                <div className="flex items-center justify-between mb-2">
                                    <label className="px-2.5 py-0.5 rounded bg-zinc-900/70 text-zinc-400 text-xs font-medium">
                                        New Password
                                    </label>
                                    <div className="flex items-center gap-3 text-xs">
                                        {strength.label && (
                                            <span className={strength.color}>
                                                {strength.label}
                                            </span>
                                        )}
                                        <button
                                            type="button"
                                            onClick={() => setShowNewPassword((v) => !v)}
                                            className="text-zinc-400 hover:text-white cursor-pointer"
                                        >
                                            {showNewPassword ? "Hide" : "Show"}
                                        </button>
                                    </div>
                                </div>
                                <input
                                    type={showNewPassword ? "text" : "password"}
                                    required
                                    autoFocus
                                    value={newPassword}
                                    onChange={(e) => setNewPassword(e.target.value)}
                                    placeholder="8+ chars, upper, lower, number, symbol"
                                    className="w-full rounded-lg bg-zinc-950 border border-zinc-800 px-3.5 py-3 text-sm text-white placeholder:text-zinc-600 focus:outline-none focus:border-zinc-500"
                                />
                            </div>

                            <div>
                                <label className="inline-block mb-2 px-2.5 py-0.5 rounded bg-zinc-900/70 text-zinc-400 text-xs font-medium">
                                    Confirm New Password
                                </label>
                                <input
                                    type={showNewPassword ? "text" : "password"}
                                    required
                                    value={confirmPassword}
                                    onChange={(e) => setConfirmPassword(e.target.value)}
                                    placeholder="Re-enter new password"
                                    className="w-full rounded-lg bg-zinc-950 border border-zinc-800 px-3.5 py-3 text-sm text-white placeholder:text-zinc-600 focus:outline-none focus:border-zinc-500"
                                />
                            </div>

                            <button
                                type="submit"
                                disabled={loading}
                                className="w-full rounded-lg bg-white text-black font-semibold text-sm py-3 hover:bg-zinc-200 transition-colors disabled:opacity-50 cursor-pointer"
                            >
                                {loading ? "Updating Password..." : "Update Password"}
                            </button>
                        </form>
                    </>
                )}
            </div>
        </div>
    );
};

export default MemberLogin;
