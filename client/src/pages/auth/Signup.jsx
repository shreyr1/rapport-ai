import React, { useState, useMemo, useEffect, useRef } from "react";
import { useNavigate, Link } from "react-router-dom";
import { Country, State, City } from "country-state-city";
import { useToast } from "../../context/ToastContext";
import { useAuth } from "../../context/AuthContext";
import authService from "../../services/authService";
import {
    validateAddress,
    validateCompanyName,
    validateEmail,
    validateLocationField,
    validatePhone,
    validateStrongPassword,
} from "../../lib/inputValidation";

const STEPS = [
    {
        id: 1,
        shortTitle: "Verify Email",
        heading: "Tell us about your company",
        description:
            "Enter your official company name and work email. We will send a 6-digit verification code to confirm ownership.",
        accentBg: "bg-rose-500/15",
        accentColor: "text-rose-400",
    },
    {
        id: 2,
        shortTitle: "Email OTP",
        heading: "Check your inbox for the code",
        description:
            "Enter the 6-digit verification OTP sent to your company email via Nodemailer to unlock account setup.",
        accentBg: "bg-sky-500/15",
        accentColor: "text-sky-400",
    },
    {
        id: 3,
        shortTitle: "Security & Phone",
        heading: "Secure your organisation account",
        description:
            "Your company email is verified. Set a strong password and add your primary contact number.",
        accentBg: "bg-amber-500/15",
        accentColor: "text-amber-400",
    },
    {
        id: 4,
        shortTitle: "Workspace Setup",
        heading: "Choose that suits you best",
        description:
            "Select your dashboard architecture, role, and company headquarters location to finish onboarding.",
        accentBg: "bg-emerald-500/15",
        accentColor: "text-emerald-400",
    },
];

const OCCUPATIONS = [
    "Organisation",
    "Department Teams",
    "Project Manager",
    "Team Head",
    "Developer",
];

const DASHBOARD_TYPES = [
    {
        value: "M1",
        title: "M1 — Standard Hierarchy",
        description:
            "Classic modular layout for Organisation, Departments, Product Managers, Team Heads, and Teams.",
    },
    {
        value: "M2",
        title: "M2 — AI-First Command",
        description:
            "Accelerated AI workspace prioritizing live LangGraph agents, Kanban telemetry, and automated escalations.",
    },
];

const formatDialCode = (phonecode = "") => {
    const clean = String(phonecode).trim().split(/[\s,]/)[0];
    if (!clean) return "+91";
    return clean.startsWith("+") ? clean : `+${clean}`;
};

const evaluatePasswordStrength = (password) => {
    if (!password) return { level: "", bars: 0, textColor: "text-zinc-500", barColor: "bg-zinc-800" };

    let score = 0;
    if (password.length >= 8) score++;
    if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score++;
    if (/\d/.test(password)) score++;
    if (/[^A-Za-z0-9]/.test(password)) score++;

    if (score <= 1) {
        return { level: "Easy", bars: 1, textColor: "text-red-400", barColor: "bg-red-500" };
    }
    if (score <= 3) {
        return { level: "Fair", bars: 2, textColor: "text-amber-400", barColor: "bg-amber-400" };
    }
    return { level: "Difficult", bars: 3, textColor: "text-emerald-400", barColor: "bg-emerald-400" };
};

const StepIcon = ({ stepId, className = "" }) => {
    if (stepId === 1) {
        return (
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
                <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
                <polyline points="22,6 12,13 2,6" />
            </svg>
        );
    }
    if (stepId === 2) {
        return (
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                <path d="m9 12 2 2 4-4" />
            </svg>
        );
    }
    if (stepId === 3) {
        return (
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
                <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                <path d="M7 11V7a5 5 0 0 1 10 0v4" />
            </svg>
        );
    }
    return (
        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
            <rect x="3" y="3" width="7" height="7" rx="1" />
            <rect x="14" y="3" width="7" height="7" rx="1" />
            <rect x="14" y="14" width="7" height="7" rx="1" />
            <rect x="3" y="14" width="7" height="7" rx="1" />
        </svg>
    );
};

const Signup = () => {
    const toast = useToast();
    const { setOrganization } = useAuth();
    const navigate = useNavigate();

    const countries = useMemo(() => Country.getAllCountries(), []);

    const [step, setStep] = useState(1);
    const [loading, setLoading] = useState(false);
    const inFlightRef = useRef(false);
    const [resendCooldown, setResendCooldown] = useState(0);
    const [showPassword, setShowPassword] = useState(false);

    const [form, setForm] = useState({
        companyName: "",
        email: "",
        otp: "",
        verificationToken: "",
        password: "",
        confirmPassword: "",
        phoneCode: "+91",
        phone: "",
        dashboardType: "M1",
        occupation: "Organisation",
        country: "",
        state: "",
        city: "",
        address: "",
    });

    const [selectedCountryCode, setSelectedCountryCode] = useState("");
    const [selectedStateCode, setSelectedStateCode] = useState("");
    const [isOtherCity, setIsOtherCity] = useState(false);

    const strength = evaluatePasswordStrength(form.password);
    const currentStepMeta = STEPS[step - 1];

    useEffect(() => {
        if (resendCooldown <= 0) return;
        const timer = setInterval(() => {
            setResendCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
        }, 1000);
        return () => clearInterval(timer);
    }, [resendCooldown]);

    const handleChange = (e) => {
        const { name, value } = e.target;
        setForm((prev) => ({ ...prev, [name]: value }));
    };

    const handleCountryChange = (e) => {
        const countryCode = e.target.value;
        setSelectedCountryCode(countryCode);
        const countryObj = Country.getCountryByCode(countryCode);
        const countryName = countryObj?.name || "";
        const dialCode = countryObj ? formatDialCode(countryObj.phonecode) : form.phoneCode;

        setForm((prev) => ({
            ...prev,
            country: countryName,
            phoneCode: dialCode,
            state: "",
            city: "",
        }));
        setSelectedStateCode("");
        setIsOtherCity(false);
    };

    const handleStateChange = (e) => {
        const stateCode = e.target.value;
        setSelectedStateCode(stateCode);
        const stateName =
            State.getStateByCodeAndCountry(stateCode, selectedCountryCode)?.name || "";
        setForm((prev) => ({ ...prev, state: stateName, city: "" }));
        setIsOtherCity(false);
    };

    const handleCityChange = (e) => {
        const value = e.target.value;
        if (value === "other") {
            setIsOtherCity(true);
            setForm((prev) => ({ ...prev, city: "" }));
        } else {
            setIsOtherCity(false);
            setForm((prev) => ({ ...prev, city: value }));
        }
    };

    const handleSendOtp = async (e) => {
        e.preventDefault();
        if (inFlightRef.current) return;
        const companyErr = validateCompanyName(form.companyName);
        if (companyErr) {
            toast.error(companyErr);
            return;
        }
        const emailErr = validateEmail(form.email);
        if (emailErr) {
            toast.error(emailErr);
            return;
        }
        inFlightRef.current = true;
        setLoading(true);
        try {
            const res = await authService.sendSignupOtp({
                companyName: form.companyName.trim(),
                email: form.email.trim().toLowerCase(),
            });
            toast.success(res.data?.message || "Verification OTP sent to your email!");
            setResendCooldown(30);
            setStep(2);
        } catch (err) {
            toast.error(err?.response?.data?.message || "Failed to send OTP. Please try again.");
        } finally {
            inFlightRef.current = false;
            setLoading(false);
        }
    };

    const handleVerifyOtp = async (e) => {
        e.preventDefault();
        if (inFlightRef.current) return;
        if (!/^\d{6}$/.test(form.otp.trim())) {
            toast.error("Please enter the 6-digit OTP sent to your email.");
            return;
        }
        inFlightRef.current = true;
        setLoading(true);
        try {
            const res = await authService.verifySignupOtp({
                email: form.email.trim().toLowerCase(),
                otp: form.otp.trim(),
            });
            setForm((prev) => ({
                ...prev,
                verificationToken: res.data?.verificationToken || "",
            }));
            toast.success("Email verified successfully!");
            setStep(3);
        } catch (err) {
            toast.error(err?.response?.data?.message || "Invalid or expired OTP.");
        } finally {
            inFlightRef.current = false;
            setLoading(false);
        }
    };

    const handleSecurityNext = (e) => {
        e.preventDefault();
        const passErr = validateStrongPassword(form.password);
        if (passErr) {
            toast.error(passErr);
            return;
        }
        if (form.password !== form.confirmPassword) {
            toast.error("Passwords do not match.");
            return;
        }
        const phoneErr = validatePhone(form.phone);
        if (phoneErr) {
            toast.error(phoneErr);
            return;
        }
        setStep(4);
    };

    const handleFinalSubmit = async (e) => {
        e.preventDefault();
        if (inFlightRef.current) return;
        const locErr =
            validateLocationField(form.country, "Country") ||
            validateLocationField(form.state, "State") ||
            validateLocationField(form.city, "City") ||
            validateAddress(form.address);
        if (locErr) {
            toast.error(locErr);
            return;
        }

        inFlightRef.current = true;
        setLoading(true);
        let succeeded = false;
        try {
            const payload = {
                companyName: form.companyName.trim(),
                email: form.email.trim().toLowerCase(),
                verificationToken: form.verificationToken,
                password: form.password,
                phoneCode: form.phoneCode,
                phone: form.phone.trim(),
                dashboardType: form.dashboardType,
                occupation: form.occupation,
                country: form.country,
                state: form.state,
                city: form.city.trim(),
                address: form.address.trim(),
            };

            const res = await authService.registerOrg(payload);
            const org = res.data?.organization;
            if (org) setOrganization(org);
            succeeded = true;
            toast.success(res.data?.message || "Organisation registered successfully!");
            const orgId = org?._id || org?.id;
            setTimeout(() => {
                navigate(orgId ? `/dashboard/${orgId}` : "/dashboard", { replace: true });
            }, 1500);
        } catch (err) {
            toast.error(err?.response?.data?.message || "Unable to complete registration.");
        } finally {
            if (!succeeded) {
                inFlightRef.current = false;
                setLoading(false);
            }
        }
    };

    const handleFormSubmit = (e) => {
        if (step === 1) return handleSendOtp(e);
        if (step === 2) return handleVerifyOtp(e);
        if (step === 3) return handleSecurityNext(e);
        return handleFinalSubmit(e);
    };

    const inputClass =
        "w-full border border-zinc-800 rounded-lg px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-white/10 focus:border-zinc-500 transition-all placeholder:text-zinc-500 text-white bg-zinc-950";

    return (
        <div
            className="w-full min-h-screen bg-black text-white flex flex-col justify-between px-6 sm:px-12 lg:px-20 py-8 pt-20"
            style={{ fontFamily: '"Plus Jakarta Sans", sans-serif', colorScheme: "dark" }}
        >
            <div className="w-full max-w-5xl mx-auto flex-1 flex flex-col justify-between">
                <div>
                    {/* Top Row: Left-aligned Caption + Title | Right-aligned Expandable Step Pills */}
                    <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-6">
                        <div className="space-y-2 max-w-xl text-left">
                            <div className="flex items-center gap-2 text-xs font-bold text-white mb-6">
                                <Link
                                    to="/"
                                    className="inline-flex items-center gap-1.5 text-white hover:underline transition-colors"
                                >
                                    <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                                        <path d="m12 19-7-7 7-7" />
                                        <path d="M19 12H5" />
                                    </svg>
                                    Back
                                </Link>
                                <span className="text-white/60">/</span>
                                <span className="font-bold text-white">Organisation Signup</span>
                            </div>

                            <h1 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
                                {currentStepMeta.heading}
                            </h1>
                            <p className="text-sm text-white leading-relaxed">
                                {currentStepMeta.description}
                            </p>
                        </div>

                        {/* Right-Aligned Step Pills */}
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
                                            className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 relative ${isDone
                                                ? "bg-zinc-900 text-white"
                                                : `${s.accentBg} ${s.accentColor}`
                                                }`}
                                        >
                                            <StepIcon stepId={s.id} />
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

                    {/* Open Left-Aligned Form Area */}
                    <form
                        id="org-signup-form"
                        onSubmit={handleFormSubmit}
                        className="mt-10 text-left"
                    >
                        {/* PAGE 1: Company Name & Company Email */}
                        {step === 1 && (
                            <div className="max-w-xl space-y-5">
                                <div className="space-y-1.5">
                                    <label className="inline-block px-2 py-0.5 rounded-md bg-zinc-900/70 text-zinc-400 text-xs font-medium tracking-wide">
                                        Company Name
                                    </label>
                                    <input
                                        type="text"
                                        name="companyName"
                                        placeholder="e.g., Acme Technologies"
                                        value={form.companyName}
                                        onChange={handleChange}
                                        required
                                        className={inputClass}
                                    />
                                </div>

                                <div className="space-y-1.5">
                                    <label className="inline-block px-2 py-0.5 rounded-md bg-zinc-900/70 text-zinc-400 text-xs font-medium tracking-wide">
                                        Company Email
                                    </label>
                                    <input
                                        type="email"
                                        name="email"
                                        autoComplete="email"
                                        placeholder="admin@acmetech.com"
                                        value={form.email}
                                        onChange={handleChange}
                                        required
                                        className={inputClass}
                                    />
                                </div>
                            </div>
                        )}

                        {/* PAGE 2: Email OTP Entry via Nodemailer */}
                        {step === 2 && (
                            <div className="max-w-xl space-y-5">
                                <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-zinc-900 border border-zinc-800 text-xs font-medium text-zinc-300">
                                    <span>OTP sent to:</span>
                                    <strong className="text-white">{form.email}</strong>
                                </div>

                                <div className="space-y-1.5">
                                    <label className="inline-block px-2 py-0.5 rounded-md bg-zinc-900/70 text-zinc-400 text-xs font-medium tracking-wide">
                                        Enter 6-Digit Email OTP
                                    </label>
                                    <input
                                        type="text"
                                        name="otp"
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

                                <div className="flex items-center gap-4 text-xs text-white">
                                    <button
                                        type="button"
                                        disabled={resendCooldown > 0 || loading}
                                        onClick={handleSendOtp}
                                        className="font-bold text-white hover:underline disabled:text-zinc-500 disabled:no-underline"
                                    >
                                        {resendCooldown > 0
                                            ? `Resend OTP in ${resendCooldown}s`
                                            : "Resend OTP"}
                                    </button>
                                    <span className="text-white/40">&bull;</span>
                                    <button
                                        type="button"
                                        onClick={() => setStep(1)}
                                        className="font-bold text-white hover:underline"
                                    >
                                        Change company email
                                    </button>
                                </div>
                            </div>
                        )}

                        {/* PAGE 3: Email Verified + Password (Easy/Fair/Difficult) + Confirm + Phone */}
                        {step === 3 && (
                            <div className="max-w-xl space-y-6">
                                <div className="flex items-center gap-2.5 text-xs text-white border-l-2 border-white pl-3 py-0.5">
                                    <span className="font-bold tracking-wide uppercase text-[11px]">
                                        Email Verified
                                    </span>
                                    <span className="text-white/40">&middot;</span>
                                    <span className="font-mono text-zinc-300">{form.email}</span>
                                </div>

                                <div className="flex flex-col space-y-5">
                                    {/* Enter Password */}
                                    <div className="space-y-1.5">
                                        <label className="inline-block px-2 py-0.5 rounded-md bg-zinc-900/70 text-zinc-400 text-xs font-medium tracking-wide">
                                            Enter Password
                                        </label>
                                        <div className="relative">
                                            <input
                                                type={showPassword ? "text" : "password"}
                                                name="password"
                                                autoComplete="new-password"
                                                placeholder="Minimum 8 characters"
                                                value={form.password}
                                                onChange={handleChange}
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

                                        {form.password && (
                                            <div className="pt-1 space-y-1">
                                                <div className="flex gap-1.5 h-1.5">
                                                    {[1, 2, 3].map((idx) => (
                                                        <div
                                                            key={idx}
                                                            className={`flex-1 rounded-full transition-all ${strength.bars >= idx
                                                                ? strength.barColor
                                                                : "bg-zinc-800"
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

                                    {/* Enter Password Again */}
                                    <div className="space-y-1.5">
                                        <label className="inline-block px-2 py-0.5 rounded-md bg-zinc-900/70 text-zinc-400 text-xs font-medium tracking-wide">
                                            Enter Password Again
                                        </label>
                                        <input
                                            type={showPassword ? "text" : "password"}
                                            name="confirmPassword"
                                            autoComplete="new-password"
                                            placeholder="Re-enter your password"
                                            value={form.confirmPassword}
                                            onChange={handleChange}
                                            required
                                            className={inputClass}
                                        />
                                        {form.confirmPassword &&
                                            form.password !== form.confirmPassword && (
                                                <p className="text-xs text-red-400 pt-0.5">
                                                    Passwords do not match
                                                </p>
                                            )}
                                    </div>

                                    {/* Enter Phone Number */}
                                    <div className="space-y-1.5">
                                        <label className="inline-block px-2 py-0.5 rounded-md bg-zinc-900/70 text-zinc-400 text-xs font-medium tracking-wide">
                                            Enter Your Phone Number
                                        </label>
                                        <div className="flex gap-2.5">
                                            <select
                                                name="phoneCode"
                                                value={form.phoneCode}
                                                onChange={handleChange}
                                                className="w-32 shrink-0 border border-zinc-800 rounded-lg px-2.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-white/10 focus:border-zinc-500 text-white bg-zinc-950"
                                            >
                                                {countries.map((country) => {
                                                    const code = formatDialCode(country.phonecode);
                                                    return (
                                                        <option key={country.isoCode} value={code} className="bg-zinc-950 text-white">
                                                            {country.flag} {country.isoCode} ({code})
                                                        </option>
                                                    );
                                                })}
                                            </select>
                                            <input
                                                type="tel"
                                                name="phone"
                                                placeholder="98765 43210"
                                                value={form.phone}
                                                onChange={handleChange}
                                                required
                                                className={inputClass}
                                            />
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* PAGE 4: Dashboard Type (M1/M2 Option Input with Hover Details), Occupation, Country, State, City, Address */}
                        {step === 4 && (
                            <div className="space-y-6 max-w-4xl">
                                {/* Dashboard Type Option Input (Hover over M1 / M2 for details) */}
                                <div className="space-y-2 max-w-sm">
                                    <label className="inline-block px-2 py-0.5 rounded-md bg-zinc-900/70 text-zinc-400 text-xs font-medium tracking-wide">
                                        Dashboard Type{" "}
                                        <span className="text-xs font-normal text-zinc-400">
                                            (Hover M1 / M2 for details)
                                        </span>
                                    </label>
                                    <div className="grid grid-cols-2 gap-2.5">
                                        {DASHBOARD_TYPES.map((item) => {
                                            const selected = form.dashboardType === item.value;
                                            return (
                                                <div key={item.value} className="relative group">
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            setForm((prev) => ({
                                                                ...prev,
                                                                dashboardType: item.value,
                                                            }))
                                                        }
                                                        className={`w-full flex items-center justify-between px-4 py-2.5 rounded-lg text-sm font-bold transition-all ${selected
                                                            ? "bg-white text-black border-2 border-white"
                                                            : "bg-zinc-950 text-white border border-zinc-800 hover:border-zinc-500"
                                                            }`}
                                                    >
                                                        <span>{item.value}</span>
                                                        <span
                                                            className={`w-2 h-2 rounded-full ${selected ? "bg-black" : "bg-zinc-600"
                                                                }`}
                                                        />
                                                    </button>

                                                    {/* Hover Details Tooltip */}
                                                    <div className="pointer-events-none opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 absolute left-0 bottom-full mb-2.5 z-30 w-72 rounded-xl bg-zinc-900 border border-zinc-700 p-3.5 shadow-2xl text-left">
                                                        <p className="text-xs font-bold text-white">
                                                            {item.title}
                                                        </p>
                                                        <p className="text-[11px] text-zinc-300 mt-1 leading-relaxed">
                                                            {item.description}
                                                        </p>
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                </div>

                                {/* Occupation + Location Grid */}
                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                                    <div className="space-y-1.5">
                                        <label className="inline-block px-2 py-0.5 rounded-md bg-zinc-900/70 text-zinc-400 text-xs font-medium tracking-wide">
                                            Occupation
                                        </label>
                                        <select
                                            name="occupation"
                                            value={form.occupation}
                                            onChange={handleChange}
                                            required
                                            className={inputClass}
                                        >
                                            {OCCUPATIONS.map((occ) => (
                                                <option key={occ} value={occ} className="bg-zinc-950 text-white">
                                                    {occ}
                                                </option>
                                            ))}
                                        </select>
                                    </div>

                                    <div className="space-y-1.5">
                                        <label className="inline-block px-2 py-0.5 rounded-md bg-zinc-900/70 text-zinc-400 text-xs font-medium tracking-wide">
                                            Country
                                        </label>
                                        <select
                                            name="country"
                                            value={selectedCountryCode}
                                            onChange={handleCountryChange}
                                            required
                                            className={inputClass}
                                        >
                                            <option value="" className="bg-zinc-950 text-zinc-400">Select country</option>
                                            {countries.map((country) => (
                                                <option key={country.isoCode} value={country.isoCode} className="bg-zinc-950 text-white">
                                                    {country.flag} {country.name}
                                                </option>
                                            ))}
                                        </select>
                                    </div>

                                    <div className="space-y-1.5">
                                        <label className="inline-block px-2 py-0.5 rounded-md bg-zinc-900/70 text-zinc-400 text-xs font-medium tracking-wide">
                                            State
                                        </label>
                                        <select
                                            name="state"
                                            value={selectedStateCode}
                                            onChange={handleStateChange}
                                            required
                                            disabled={!selectedCountryCode}
                                            className={`${inputClass} disabled:bg-zinc-900 disabled:text-zinc-600`}
                                        >
                                            <option value="" className="bg-zinc-950 text-zinc-400">Select state</option>
                                            {selectedCountryCode &&
                                                State.getStatesOfCountry(selectedCountryCode).map((state) => (
                                                    <option key={state.isoCode} value={state.isoCode} className="bg-zinc-950 text-white">
                                                        {state.name}
                                                    </option>
                                                ))}
                                        </select>
                                    </div>

                                    <div className="space-y-1.5">
                                        <label className="inline-block px-2 py-0.5 rounded-md bg-zinc-900/70 text-zinc-400 text-xs font-medium tracking-wide">
                                            City
                                        </label>
                                        {!isOtherCity ? (
                                            <select
                                                name="city"
                                                value={form.city}
                                                onChange={handleCityChange}
                                                required
                                                disabled={!selectedStateCode}
                                                className={`${inputClass} disabled:bg-zinc-900 disabled:text-zinc-600`}
                                            >
                                                <option value="" className="bg-zinc-950 text-zinc-400">Select city</option>
                                                {selectedStateCode &&
                                                    City.getCitiesOfState(
                                                        selectedCountryCode,
                                                        selectedStateCode
                                                    ).map((city) => (
                                                        <option key={city.name} value={city.name} className="bg-zinc-950 text-white">
                                                            {city.name}
                                                        </option>
                                                    ))}
                                                <option value="other" className="bg-zinc-950 text-white">Other (Type manually)</option>
                                            </select>
                                        ) : (
                                            <div className="relative">
                                                <input
                                                    type="text"
                                                    name="city"
                                                    placeholder="Enter your city"
                                                    value={form.city}
                                                    onChange={handleChange}
                                                    required
                                                    className={`${inputClass} pr-20`}
                                                />
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        setIsOtherCity(false);
                                                        setForm((prev) => ({ ...prev, city: "" }));
                                                    }}
                                                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs font-medium text-zinc-400 hover:text-white"
                                                >
                                                    List
                                                </button>
                                            </div>
                                        )}
                                    </div>

                                    <div className="space-y-1.5 md:col-span-2">
                                        <label className="inline-block px-2 py-0.5 rounded-md bg-zinc-900/70 text-zinc-400 text-xs font-medium tracking-wide">
                                            Address
                                        </label>
                                        <input
                                            type="text"
                                            name="address"
                                            placeholder="Building, Street, Area, Postal Code"
                                            value={form.address}
                                            onChange={handleChange}
                                            required
                                            className={inputClass}
                                        />
                                    </div>
                                </div>
                            </div>
                        )}
                    </form>
                </div>

                {/* Bottom Footer Bar */}
                <div className="mt-12 pt-5 border-t border-zinc-800 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div className="flex flex-wrap items-center gap-4 text-xs text-white">
                        <span className="font-bold text-white">
                            {step}/{STEPS.length}
                        </span>
                        <span className="text-white/40">|</span>
                        <span className="text-white">
                            Already have an organisation account?{" "}
                            <Link
                                to="/login"
                                className="font-bold text-white underline underline-offset-4 hover:opacity-80"
                            >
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
                            form="org-signup-form"
                            disabled={loading}
                            className="px-6 py-2.5 rounded-lg bg-white text-black text-sm font-semibold hover:bg-zinc-200 active:scale-[0.98] transition-all disabled:bg-zinc-700 disabled:text-zinc-400"
                        >
                            {loading
                                ? "Please wait..."
                                : step === 1
                                    ? "Verify Email"
                                    : step === 2
                                        ? "Verify OTP"
                                        : step === 3
                                            ? "Next Page"
                                            : "Final Submit"}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Signup;
