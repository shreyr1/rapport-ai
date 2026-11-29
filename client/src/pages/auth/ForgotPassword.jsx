import React, { useState, useEffect, useRef } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useToast } from "../../context/ToastContext";
import authService from "../../services/authService";
import { validateEmail, validateStrongPassword } from "../../lib/inputValidation";

const STEPS = [
    {
        id: 1,
        shortTitle: "Company Email",
        heading: "Reset your workspace password",
        description:
            "Enter your registered official company email and we will send a 6-digit reset OTP via Nodemailer.",
        accentBg: "bg-rose-500/15",
        accentColor: "text-rose-400",
    },
    {
        id: 2,
        shortTitle: "Verify OTP",
        heading: "Enter your reset code",
        description:
            "Enter the 6-digit verification code sent to your inbox to authorize a password reset.",
        accentBg: "bg-sky-500/15",
        accentColor: "text-sky-400",
    },
    {
        id: 3,
        shortTitle: "New Password",
        heading: "Create a new password",
        description:
            "Choose a strong password. All active organisation sessions will be signed out for security.",
        accentBg: "bg-emerald-500/15",
        accentColor: "text-emerald-400",
    },
];

const evaluatePasswordStrength = (password) => {
    if (!password) return { level: "", bars: 0, textColor: "text-zinc-500", barColor: "bg-zinc-800" };
    let score = 0;
    if (password.length >= 8) score++;
    if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score++;
    if (/\d/.test(password)) score++;
    if (/[^A-Za-z0-9]/.test(password)) score++;

    if (score <= 1) return { level: "Easy", bars: 1, textColor: "text-red-400", barColor: "bg-red-500" };
    if (score <= 3) return { level: "Fair", bars: 2, textColor: "text-amber-400", barColor: "bg-amber-400" };
    return { level: "Difficult", bars: 3, textColor: "text-emerald-400", barColor: "bg-emerald-400" };
};

const ForgotPassword = () => {
    const toast = useToast();
    const navigate = useNavigate();

    const [step, setStep] = useState(1);
    const [loading, setLoading] = useState(false);
    const inFlightRef = useRef(false);
    const [resendCooldown, setResendCooldown] = useState(0);
    const [showPassword, setShowPassword] = useState(false);

    const [form, setForm] = useState({
        email: "",
        otp: "",
        resetToken: "",
        newPassword: "",
        confirmPassword: "",
    });

    const strength = evaluatePasswordStrength(form.newPassword);
    const currentStepMeta = STEPS[step - 1];

    useEffect(() => {
        if (resendCooldown <= 0) return;
        const timer = setInterval(() => {
            setResendCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
        }, 1000);
        return () => clearInterval(timer);
    }, [resendCooldown]);

    const handleRequestOtp = async (e) => {
        e.preventDefault();
        if (inFlightRef.current) return;
        const emailErr = validateEmail(form.email);
        if (emailErr) {
            toast.error(emailErr);
            return;
        }
        inFlightRef.current = true;
        setLoading(true);
        try {
            const res = await authService.requestPasswordResetOtp({
                email: form.email.trim().toLowerCase(),
            });
            toast.success(res.data?.message || "Reset OTP sent to your email.");
            setResendCooldown(30);
            setStep(2);
        } catch (err) {
            toast.error(err?.response?.data?.message || "Unable to send reset OTP.");
        } finally {
            inFlightRef.current = false;
            setLoading(false);
        }
    };

    const handleVerifyResetOtp = async (e) => {
        e.preventDefault();
        if (inFlightRef.current) return;
        if (!/^\d{6}$/.test(form.otp.trim())) {
            toast.error("Please enter the 6-digit OTP.");
            return;
        }
        inFlightRef.current = true;
        setLoading(true);
        try {
            const res = await authService.verifyResetOtp({
                email: form.email.trim().toLowerCase(),
                otp: form.otp.trim(),
            });
            setForm((prev) => ({ ...prev, resetToken: res.data?.resetToken || "" }));
            toast.success("OTP verified! Set your new password.");
            setStep(3);
        } catch (err) {
            toast.error(err?.response?.data?.message || "Invalid or expired OTP.");
        } finally {
            inFlightRef.current = false;
            setLoading(false);
        }
    };

    const handleResetPassword = async (e) => {
        e.preventDefault();
        if (inFlightRef.current) return;
        const passErr = validateStrongPassword(form.newPassword);
        if (passErr) {
            toast.error(passErr);
            return;
        }
        if (form.newPassword !== form.confirmPassword) {
            toast.error("Passwords do not match.");
            return;
        }
        inFlightRef.current = true;
        setLoading(true);
        let succeeded = false;
        try {
            const res = await authService.resetPassword({
                email: form.email.trim().toLowerCase(),
                resetToken: form.resetToken,
                newPassword: form.newPassword,
            });
            succeeded = true;
            toast.success(res.data?.message || "Password reset successfully!");
            setTimeout(() => {
                navigate("/login", { replace: true });
            }, 1500);
        } catch (err) {
            toast.error(err?.response?.data?.message || "Unable to reset password.");
        } finally {
            if (!succeeded) {
                inFlightRef.current = false;
                setLoading(false);
            }
        }
    };

    const handleFormSubmit = (e) => {
        if (step === 1) return handleRequestOtp(e);
        if (step === 2) return handleVerifyResetOtp(e);
        return handleResetPassword(e);
    };

    const inputClass =
        "w-full border border-zinc-700 rounded-lg px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-white/20 focus:border-white transition-all placeholder:text-zinc-400 text-white bg-zinc-950";

    return (
        <div
            className="w-full min-h-screen bg-black text-white flex flex-col justify-between px-6 sm:px-12 lg:px-20 py-8 pt-20"
            style={{ fontFamily: '"Plus Jakarta Sans", sans-serif', colorScheme: "dark" }}
        >
            <div className="w-full max-w-5xl mx-auto flex-1 flex flex-col justify-between">
                <div>
                    {/* Top Row: Left-aligned Title | Right-aligned Step Pills */}
                    <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-6">
                        <div className="space-y-2 max-w-xl text-left">
                            <div className="flex items-center gap-2 text-xs font-bold text-white mb-6">
                                <Link
                                    to="/login"
                                    className="inline-flex items-center gap-1.5 text-white hover:underline transition-colors"
                                >
                                    <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                                        <path d="m12 19-7-7 7-7" />
                                        <path d="M19 12H5" />
                                    </svg>
                                    Back to Sign In
                                </Link>
                                <span className="text-white/60">/</span>
                                <span className="font-bold text-white">Forgot Password</span>
                            </div>

                            <h1 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
                                {currentStepMeta.heading}
                            </h1>
                            <p className="text-sm text-white leading-relaxed">
                                {currentStepMeta.description}
                            </p>
                        </div>

                        <div className="flex items-center gap-2.5 self-start shrink-0 pt-1">
                            {STEPS.map((s) => {
                                const isActive = s.id === step;
                                const isDone = s.id < step;
                                return (
                                    <div
                                        key={s.id}
                                        className={`flex items-center gap-3 rounded-2xl transition-all duration-200 ${isActive
                                            ? "border-2 border-white bg-zinc-950 px-3.5 py-2.5"
                                            : "border border-zinc-800 bg-zinc-950 p-2.5"
                                            }`}
                                    >
                                        <div
                                            className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 text-xs font-bold relative ${isDone
                                                ? "bg-zinc-900 text-white"
                                                : `${s.accentBg} ${s.accentColor}`
                                                }`}
                                        >
                                            {`0${s.id}`}
                                            {isDone && (
                                                <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-white ring-2 ring-black" />
                                            )}
                                        </div>
                                        {isActive && (
                                            <div className="pr-1 text-left">
                                                <p className="text-[11px] font-semibold text-white leading-none">
                                                    Step {s.id}/{STEPS.length}
                                                </p>
                                                <p className="text-xs font-bold text-white mt-1 leading-none whitespace-nowrap">
                                                    {s.shortTitle}
                                                </p>
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    </div>

                    {/* Open Left-Aligned Form */}
                    <form
                        id="forgot-password-form"
                        onSubmit={handleFormSubmit}
                        className="mt-10 max-w-xl text-left space-y-5"
                    >
                        {step === 1 && (
                            <div className="space-y-1.5">
                                <label htmlFor="reset-email" className="inline-block px-2 py-0.5 rounded-md bg-zinc-900/70 text-zinc-400 text-xs font-medium tracking-wide">
                                    Company Email Address
                                </label>
                                <input
                                    id="reset-email"
                                    type="email"
                                    autoComplete="email"
                                    placeholder="admin@company.com"
                                    value={form.email}
                                    onChange={(e) => setForm((prev) => ({ ...prev, email: e.target.value }))}
                                    required
                                    className={inputClass}
                                />
                            </div>
                        )}

                        {step === 2 && (
                            <div className="space-y-5">
                                <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-zinc-900 border border-zinc-800 text-xs font-medium text-zinc-300">
                                    <span>OTP sent to:</span>
                                    <strong className="text-white">{form.email}</strong>
                                </div>

                                <div className="space-y-1.5">
                                    <label htmlFor="reset-otp" className="inline-block px-2 py-0.5 rounded-md bg-zinc-900/70 text-zinc-400 text-xs font-medium tracking-wide">
                                        Enter 6-Digit Reset OTP
                                    </label>
                                    <input
                                        id="reset-otp"
                                        type="text"
                                        inputMode="numeric"
                                        maxLength={6}
                                        placeholder="123456"
                                        value={form.otp}
                                        onChange={(e) =>
                                            setForm((prev) => ({
                                                ...prev,
                                                otp: e.target.value.replace(/\D/g, "").slice(0, 6),
                                            }))
                                        }
                                        required
                                        className={`${inputClass} tracking-[0.45em] text-lg font-semibold max-w-xs`}
                                    />
                                </div>

                                <button
                                    type="button"
                                    disabled={resendCooldown > 0 || loading}
                                    onClick={handleRequestOtp}
                                    className="text-xs font-semibold text-white hover:underline disabled:text-zinc-600"
                                >
                                    {resendCooldown > 0
                                        ? `Resend OTP in ${resendCooldown}s`
                                        : "Resend OTP"}
                                </button>
                            </div>
                        )}

                        {step === 3 && (
                            <div className="space-y-5">
                                <div className="flex items-center gap-2.5 text-xs text-white border-l-2 border-white pl-3 py-0.5">
                                    <span className="font-bold tracking-wide uppercase text-[11px]">
                                        OTP Verified
                                    </span>
                                    <span className="text-white/40">&middot;</span>
                                    <span className="font-mono text-zinc-300">{form.email}</span>
                                </div>

                                <div className="space-y-1.5">
                                    <label className="inline-block px-2 py-0.5 rounded-md bg-zinc-900/70 text-zinc-400 text-xs font-medium tracking-wide">
                                        New Password
                                    </label>
                                    <div className="relative">
                                        <input
                                            type={showPassword ? "text" : "password"}
                                            autoComplete="new-password"
                                            placeholder="Minimum 8 characters"
                                            value={form.newPassword}
                                            onChange={(e) =>
                                                setForm((prev) => ({ ...prev, newPassword: e.target.value }))
                                            }
                                            required
                                            className={`${inputClass} pr-14`}
                                        />
                                        <button
                                            type="button"
                                            onClick={() => setShowPassword((prev) => !prev)}
                                            className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-medium text-zinc-400 hover:text-white"
                                        >
                                            {showPassword ? "Hide" : "Show"}
                                        </button>
                                    </div>
                                    {form.newPassword && (
                                        <div className="pt-1 space-y-1">
                                            <div className="flex gap-1.5 h-1.5">
                                                {[1, 2, 3].map((idx) => (
                                                    <div
                                                        key={idx}
                                                        className={`flex-1 rounded-full transition-all ${strength.bars >= idx ? strength.barColor : "bg-zinc-800"
                                                            }`}
                                                    />
                                                ))}
                                            </div>
                                            <p className="text-xs text-zinc-400">
                                                Password strength:{" "}
                                                <span className={`font-semibold ${strength.textColor}`}>
                                                    {strength.level}
                                                </span>
                                            </p>
                                        </div>
                                    )}
                                </div>

                                <div className="space-y-1.5">
                                    <label className="inline-block px-2 py-0.5 rounded-md bg-zinc-900/70 text-zinc-400 text-xs font-medium tracking-wide">
                                        Confirm New Password
                                    </label>
                                    <input
                                        type={showPassword ? "text" : "password"}
                                        autoComplete="new-password"
                                        placeholder="Re-enter new password"
                                        value={form.confirmPassword}
                                        onChange={(e) =>
                                            setForm((prev) => ({ ...prev, confirmPassword: e.target.value }))
                                        }
                                        required
                                        className={inputClass}
                                    />
                                    {form.confirmPassword && form.newPassword !== form.confirmPassword && (
                                        <p className="text-xs text-red-400 pt-0.5">Passwords do not match</p>
                                    )}
                                </div>
                            </div>
                        )}
                    </form>
                </div>

                {/* Bottom Footer Bar */}
                <div className="mt-12 pt-5 border-t border-zinc-800 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div className="flex items-center gap-4 text-xs text-white">
                        <span className="font-bold text-white">
                            {step}/{STEPS.length}
                        </span>
                        <span className="text-white/40">|</span>
                        <span className="text-white">
                            Remembered your password?{" "}
                            <Link to="/login" className="font-bold text-white underline underline-offset-4 hover:opacity-80">
                                Sign in
                            </Link>
                        </span>
                    </div>

                    <div className="flex items-center gap-3 self-end sm:self-auto">
                        {step > 1 && (
                            <button
                                type="button"
                                onClick={() => setStep((prev) => Math.max(1, prev - 1))}
                                disabled={loading}
                                className="px-4 py-2.5 rounded-lg text-sm font-bold text-white hover:opacity-80 transition-opacity"
                            >
                                &larr; Back
                            </button>
                        )}
                        <button
                            type="submit"
                            form="forgot-password-form"
                            disabled={loading}
                            className="px-6 py-2.5 rounded-lg bg-white text-black text-sm font-semibold hover:bg-zinc-200 active:scale-[0.98] transition-all disabled:bg-zinc-700 disabled:text-zinc-400"
                        >
                            {loading
                                ? "Please wait..."
                                : step === 1
                                    ? "Send Reset OTP"
                                    : step === 2
                                        ? "Verify OTP"
                                        : "Update Password"}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default ForgotPassword;
