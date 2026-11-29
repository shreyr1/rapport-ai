import React from "react";

const TOOL_ITEMS = [
    {
        name: "Google OAuth",
        icon: (
            <svg viewBox="0 0 24 24" className="w-5 h-5">
                <path fill="#4285F4" d="M21.8 12.2c0-.7-.1-1.4-.2-2H12v3.8h5.5c-.2 1.2-.9 2.3-2 3v2.5h3.2c1.9-1.7 3.1-4.3 3.1-7.3z" />
                <path fill="#34A853" d="M12 22c2.7 0 5-.9 6.7-2.4l-3.2-2.5c-.9.6-2.1 1-3.5 1-2.7 0-5-1.8-5.8-4.3H2.9v2.6C4.6 19.8 8 22 12 22z" />
                <path fill="#FBBC05" d="M6.2 13.8c-.2-.6-.3-1.2-.3-1.8s.1-1.2.3-1.8V7.6H2.9C2.3 8.9 2 10.4 2 12s.3 3.1.9 4.4l3.3-2.6z" />
                <path fill="#EA4335" d="M12 5.9c1.5 0 2.8.5 3.9 1.5l2.9-2.9C17 2.9 14.7 2 12 2 8 2 4.6 4.2 2.9 7.6l3.3 2.6C7 7.7 9.3 5.9 12 5.9z" />
            </svg>
        ),
    },
    {
        name: "Google Calendar",
        icon: (
            <svg viewBox="0 0 24 24" className="w-5 h-5">
                <rect x="3" y="3" width="18" height="18" rx="3" fill="#FFFFFF" stroke="#4285F4" strokeWidth="1.8" />
                <path fill="#EA4335" d="M16 17h5v4h-5z" opacity="0.9" />
                <path fill="#34A853" d="M3 17h13v4H6a3 3 0 01-3-3v-1z" />
                <path fill="#FBBC05" d="M17 3h4v14h-4z" />
                <path fill="#1967D2" d="M3 6a3 3 0 013-3h11v4H3V6z" />
                <text x="11" y="15.2" textAnchor="middle" fontSize="8" fontWeight="700" fill="#1967D2">31</text>
            </svg>
        ),
    },
    {
        name: "Google Meet",
        icon: (
            <svg viewBox="0 0 24 24" className="w-5 h-5">
                <rect x="3" y="6" width="12" height="12" rx="2" fill="#00AC47" />
                <path fill="#0066DA" d="M3 14v2a2 2 0 002 2h3v-4H3z" />
                <path fill="#EA4335" d="M3 8a2 2 0 012-2h3v4H3V8z" />
                <path fill="#FFBA00" d="M15 6h-4v4h4V6z" />
                <path fill="#00832D" d="M15 10l5-3.5v11L15 14v-4z" />
            </svg>
        ),
    },
    {
        name: "GitHub",
        icon: (
            <svg viewBox="0 0 24 24" className="w-5 h-5 fill-[#181717]">
                <path d="M12 2C6.48 2 2 6.58 2 12.26c0 4.54 2.87 8.39 6.84 9.75.5.1.68-.22.68-.48 0-.24-.01-.87-.01-1.71-2.78.62-3.37-1.37-3.37-1.37-.45-1.18-1.11-1.5-1.11-1.5-.91-.64.07-.63.07-.63 1 .07 1.53 1.06 1.53 1.06.89 1.57 2.34 1.12 2.91.85.09-.66.35-1.12.63-1.38-2.22-.26-4.55-1.14-4.55-5.08 0-1.12.39-2.04 1.03-2.76-.1-.26-.45-1.3.1-2.71 0 0 .84-.28 2.75 1.05A9.3 9.3 0 0112 6.84c.85 0 1.71.12 2.51.35 1.91-1.33 2.75-1.05 2.75-1.05.55 1.41.2 2.45.1 2.71.64.72 1.03 1.64 1.03 2.76 0 3.95-2.34 4.82-4.57 5.07.36.32.68.94.68 1.9 0 1.37-.01 2.48-.01 2.82 0 .27.18.59.69.48A10.27 10.27 0 0022 12.26C22 6.58 17.52 2 12 2z" />
            </svg>
        ),
    },
    {
        name: "GitHub Actions",
        icon: (
            <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none">
                <circle cx="12" cy="12" r="9" stroke="#2088FF" strokeWidth="2" />
                <polygon points="10,8.5 16.5,12 10,15.5" fill="#2088FF" />
            </svg>
        ),
    },
    {
        name: "Email & Room Codes",
        icon: (
            <svg viewBox="0 0 24 24" className="w-5 h-5">
                <rect x="2.5" y="5" width="19" height="14" rx="2.5" fill="#FFFFFF" stroke="#EA4335" strokeWidth="1.8" />
                <path d="M3.5 6.5L12 13l8.5-6.5" fill="none" stroke="#EA4335" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
        ),
    },
    {
        name: "CSV & Spreadsheets",
        icon: (
            <svg viewBox="0 0 24 24" className="w-5 h-5">
                <path fill="#0F9D58" d="M6 2h8l5 5v13a2 2 0 01-2 2H6a2 2 0 01-2-2V4a2 2 0 012-2z" />
                <path fill="#87CEAC" d="M14 2v5h5z" />
                <rect x="7.5" y="11" width="9" height="7" rx="0.8" fill="none" stroke="#FFF" strokeWidth="1.4" />
                <path stroke="#FFF" strokeWidth="1.2" d="M7.5 14.5h9M12 11v7" />
            </svg>
        ),
    },
    {
        name: "Feedback PDFs",
        icon: (
            <svg viewBox="0 0 24 24" className="w-5 h-5">
                <path fill="#E11D48" d="M6 2h8l5 5v13a2 2 0 01-2 2H6a2 2 0 01-2-2V4a2 2 0 012-2z" />
                <path fill="#FDA4AF" d="M14 2v5h5z" />
                <text x="11.5" y="16.5" textAnchor="middle" fontSize="6" fontWeight="700" fill="#FFFFFF">PDF</text>
            </svg>
        ),
    },
    {
        name: "LangGraph AI Agents",
        icon: (
            <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="#18181B" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="6" cy="6" r="2.5" fill="#18181B" />
                <circle cx="18" cy="6" r="2.5" fill="#18181B" />
                <circle cx="12" cy="18" r="2.5" fill="#18181B" />
                <path d="M8 7.5L11 15.5M16 7.5L13 15.5M8.5 6h7" />
            </svg>
        ),
    },
];

const ToolsCarousel = () => {
    // 3x items per half keeps each half wide enough for seamless infinite looping on all screens
    const trackHalf = [...TOOL_ITEMS, ...TOOL_ITEMS, ...TOOL_ITEMS];

    const renderHalf = (prefix) => (
        <div className="flex items-center gap-3 pr-3 shrink-0">
            {trackHalf.map((tool, idx) => (
                <div
                    key={`${prefix}-${tool.name}-${idx}`}
                    title={tool.name}
                    className="w-11 h-11 rounded-xl bg-white/55 border border-white/70 flex items-center justify-center shrink-0 transition-transform duration-150 hover:scale-105"
                >
                    {tool.icon}
                </div>
            ))}
        </div>
    );

    return (
        <div
            className="w-full flex items-center"
            style={{ fontFamily: '"Plus Jakarta Sans", sans-serif' }}
        >
            {/* Left Label — sits in the left margin so the | divider aligns straight down from "AI Based" */}
            <div className="flex items-center justify-end gap-5 shrink-0 pl-4 md:w-[max(13rem,calc(50%-31.5rem))] backdrop-blur-sm bg-white/10 ">
                <span className=" p-2 text-xs sm:text-sm font-semibold text-zinc-900 whitespace-nowrap tracking-tight">
                    Works with your tools
                </span>
                <span className="h-5 w-px bg-zinc-900/25 shrink-0 " />
            </div>

            {/* Infinite Marquee with Faded Left & Right Edges */}
            <div
                className="flex-1 min-w-0 overflow-hidden ml-5"
                style={{
                    WebkitMaskImage:
                        "linear-gradient(to right, transparent 0%, black 7%, black 93%, transparent 100%)",
                    maskImage:
                        "linear-gradient(to right, transparent 0%, black 7%, black 93%, transparent 100%)",
                }}
            >
                <div className="animate-tools-marquee py-1">
                    {renderHalf("a")}
                    {renderHalf("b")}
                </div>
            </div>
        </div>
    );
};

export default ToolsCarousel;
