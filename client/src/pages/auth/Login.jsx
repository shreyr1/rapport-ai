import { useState, useRef } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useToast } from "../../context/ToastContext";
import { useAuth } from "../../context/AuthContext";
import authService from "../../services/authService";
import {
    validateEmail,
    validateJobId,
    validatePersonName,
} from "../../lib/inputValidation";

const Login = () => {
    const toast = useToast();
    const { setOrganization } = useAuth();
    const navigate = useNavigate();

    const [formData, setFormData] = useState({
        name: "",
        jobId: "",
        email: "",
        password: "",
    });
    const [showPassword, setShowPassword] = useState(false);
    const [loading, setLoading] = useState(false);
    const inFlightRef = useRef(false);

    const handleChange = (e) => {
        setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (inFlightRef.current) return;
        const validationErr =
            validatePersonName(formData.name) ||
            validateJobId(formData.jobId) ||
            validateEmail(formData.email) ||
            (!formData.password || formData.password.length > 128
                ? "Enter a valid password."
                : null);
        if (validationErr) {
            toast.error(validationErr);
            return;
        }

        inFlightRef.current = true;
        setLoading(true);
        let succeeded = false;
        try {
            const res = await authService.loginOrg({
                name: formData.name.trim(),
                jobId: formData.jobId.trim(),
                email: formData.email.trim().toLowerCase(),
                password: formData.password,
            });
            const org = res.data?.organization;
            if (org) setOrganization(org);
            succeeded = true;
            toast.success(res.data?.message || "Logged in successfully!");
            const orgId = org?._id || org?.id;
            setTimeout(() => {
                navigate(orgId ? `/dashboard/${orgId}` : "/dashboard", { replace: true });
            }, 1000);
        } catch (err) {
            toast.error(err?.response?.data?.message || "Invalid Credentials!");
        } finally {
            if (!succeeded) {
                inFlightRef.current = false;
                setLoading(false);
            }
        }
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
                    {/* Top Header — Left-Aligned, Open Black Style */}
                    <div className="space-y-2 max-w-xl text-left">
                        <div className="flex items-center gap-2 text-xs font-bold text-white mb-6">
                            <Link
                                to="/"
                                className="inline-flex items-center gap-1.5 text-white hover:underline transition-colors"
                            >
                                <svg
                                    xmlns="http://www.w3.org/2000/svg"
                                    width="14"
                                    height="14"
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="2.2"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                >
                                    <path d="m12 19-7-7 7-7" />
                                    <path d="M19 12H5" />
                                </svg>
                                Back
                            </Link>
                            <span className="text-white/60">/</span>
                            <span className="font-bold text-white">Organisation Sign In</span>
                        </div>

                        <h1 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
                            Welcome back to your workspace
                        </h1>
                        <p className="text-sm text-white leading-relaxed">
                            Enter your <strong className="font-bold text-white">Name</strong> and <strong className="font-bold text-white">Job ID</strong> for the organisation access log, along with your company email and password.
                        </p>
                    </div>

                    {/* Open Left-Aligned Form */}
                    <form
                        id="org-login-form"
                        onSubmit={handleSubmit}
                        className="mt-10 max-w-2xl text-left space-y-5"
                    >
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                            <div className="space-y-1.5">
                                <label
                                    htmlFor="name"
                                    className="inline-block px-2 py-0.5 rounded-md bg-zinc-900/70 text-zinc-400 text-xs font-medium tracking-wide"
                                >
                                    Your Name
                                </label>
                                <input
                                    id="name"
                                    type="text"
                                    name="name"
                                    autoComplete="name"
                                    value={formData.name}
                                    onChange={handleChange}
                                    placeholder="e.g., Sanjay Singh Rajawat"
                                    required
                                    className={inputClass}
                                />
                            </div>

                            <div className="space-y-1.5">
                                <label
                                    htmlFor="jobId"
                                    className="inline-block px-2 py-0.5 rounded-md bg-zinc-900/70 text-zinc-400 text-xs font-medium tracking-wide"
                                >
                                    Job ID
                                </label>
                                <input
                                    id="jobId"
                                    type="text"
                                    name="jobId"
                                    value={formData.jobId}
                                    onChange={handleChange}
                                    placeholder="e.g., EMP-2041"
                                    required
                                    className={inputClass}
                                />
                            </div>

                            <div className="space-y-1.5 md:col-span-2">
                                <label
                                    htmlFor="email"
                                    className="inline-block px-2 py-0.5 rounded-md bg-zinc-900/70 text-zinc-400 text-xs font-medium tracking-wide"
                                >
                                    Company Email Address
                                </label>
                                <input
                                    id="email"
                                    type="email"
                                    name="email"
                                    autoComplete="email"
                                    value={formData.email}
                                    onChange={handleChange}
                                    placeholder="admin@company.com"
                                    required
                                    className={inputClass}
                                />
                            </div>

                            <div className="space-y-1.5 md:col-span-2">
                                <div className="flex justify-between items-center">
                                    <label
                                        htmlFor="password"
                                        className="inline-block px-2 py-0.5 rounded-md bg-zinc-900/70 text-zinc-400 text-xs font-medium tracking-wide"
                                    >
                                        Password
                                    </label>
                                    <Link
                                        to="/forgot-password"
                                        className="text-xs font-bold text-white hover:underline underline-offset-4 transition-colors"
                                    >
                                        Forgot password?
                                    </Link>
                                </div>
                                <div className="relative">
                                    <input
                                        id="password"
                                        type={showPassword ? "text" : "password"}
                                        name="password"
                                        autoComplete="current-password"
                                        value={formData.password}
                                        onChange={handleChange}
                                        placeholder="Enter your password"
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
                            </div>
                        </div>
                    </form>
                </div>

                {/* Bottom Footer Bar */}
                <div className="mt-12 pt-5 border-t border-zinc-800 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div className="flex items-center gap-3 text-xs text-white">
                        <span className="inline-flex items-center gap-1.5 font-semibold text-white">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                            Rapport-AI &amp; Dashboard Access
                        </span>
                        <span className="text-white/40">|</span>
                        <span className="text-white">
                            New organisation?{" "}
                            <Link
                                to="/signup"
                                className="font-bold text-white underline underline-offset-4 hover:opacity-80"
                            >
                                Create workspace
                            </Link>
                        </span>
                    </div>

                    <button
                        type="submit"
                        form="org-login-form"
                        disabled={loading}
                        className="px-7 py-2.5 rounded-lg bg-white text-black text-sm font-semibold hover:bg-zinc-200 active:scale-[0.98] transition-all disabled:bg-zinc-700 disabled:text-zinc-400 self-end sm:self-auto"
                    >
                        {loading ? "Transferring to Dashboard..." : "Sign in to Dashboard"}
                    </button>
                </div>
            </div>
        </div>
    );
};

export default Login;
