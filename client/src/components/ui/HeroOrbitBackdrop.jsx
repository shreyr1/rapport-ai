import React from "react";

const FLOATING_TOOLS = [
    {
        name: "GitHub",
        position: "top-[10%] left-[11%]",
        tilt: "-rotate-12",
        anim: "animate-float-slow",
        icon: (
            <svg viewBox="0 0 24 24" className="w-7 h-7 fill-[#181717]">
                <path d="M12 2C6.48 2 2 6.58 2 12.26c0 4.54 2.87 8.39 6.84 9.75.5.1.68-.22.68-.48 0-.24-.01-.87-.01-1.71-2.78.62-3.37-1.37-3.37-1.37-.45-1.18-1.11-1.5-1.11-1.5-.91-.64.07-.63.07-.63 1 .07 1.53 1.06 1.53 1.06.89 1.57 2.34 1.12 2.91.85.09-.66.35-1.12.63-1.38-2.22-.26-4.55-1.14-4.55-5.08 0-1.12.39-2.04 1.03-2.76-.1-.26-.45-1.3.1-2.71 0 0 .84-.28 2.75 1.05A9.3 9.3 0 0112 6.84c.85 0 1.71.12 2.51.35 1.91-1.33 2.75-1.05 2.75-1.05.55 1.41.2 2.45.1 2.71.64.72 1.03 1.64 1.03 2.76 0 3.95-2.34 4.82-4.57 5.07.36.32.68.94.68 1.9 0 1.37-.01 2.48-.01 2.82 0 .27.18.59.69.48A10.27 10.27 0 0022 12.26C22 6.58 17.52 2 12 2z" />
            </svg>
        ),
    },
    {
        name: "Google Calendar",
        position: "top-[54%] left-[5%]",
        tilt: "rotate-12",
        anim: "animate-float-delayed",
        icon: (
            <svg viewBox="0 0 24 24" className="w-7 h-7">
                <rect x="3" y="3" width="18" height="18" rx="3" fill="#FFFFFF" stroke="#4285F4" strokeWidth="1.8" />
                <path fill="#34A853" d="M3 17h13v4H6a3 3 0 01-3-3v-1z" />
                <path fill="#1967D2" d="M3 6a3 3 0 013-3h11v4H3V6z" />
                <text x="11" y="15.2" textAnchor="middle" fontSize="8" fontWeight="700" fill="#1967D2">31</text>
            </svg>
        ),
    },
    {
        name: "Google Meet",
        position: "top-[13%] right-[16%]",
        tilt: "rotate-6",
        anim: "animate-float-delayed",
        icon: (
            <svg viewBox="0 0 24 24" className="w-7 h-7">
                <rect x="3" y="6" width="12" height="12" rx="2" fill="#00AC47" />
                <path fill="#0066DA" d="M3 14v2a2 2 0 002 2h3v-4H3z" />
                <path fill="#EA4335" d="M3 8a2 2 0 012-2h3v4H3V8z" />
                <path fill="#00832D" d="M15 10l5-3.5v11L15 14v-4z" />
            </svg>
        ),
    },
    {
        name: "Email",
        position: "top-[40%] right-[5%]",
        tilt: "-rotate-12",
        anim: "animate-float-slow",
        icon: (
            <svg viewBox="0 0 24 24" className="w-7 h-7">
                <rect x="2.5" y="5" width="19" height="14" rx="2.5" fill="#FFFFFF" stroke="#EA4335" strokeWidth="1.8" />
                <path d="M3.5 6.5L12 13l8.5-6.5" fill="none" stroke="#EA4335" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
        ),
    },
    {
        name: "Feedback PDFs",
        position: "bottom-[21%] right-[19%]",
        tilt: "rotate-12",
        anim: "animate-float-delayed",
        icon: (
            <svg viewBox="0 0 24 24" className="w-7 h-7">
                <path fill="#E11D48" d="M6 2h8l5 5v13a2 2 0 01-2 2H6a2 2 0 01-2-2V4a2 2 0 012-2z" />
                <path fill="#FDA4AF" d="M14 2v5h5z" />
                <text x="11.5" y="16.5" textAnchor="middle" fontSize="6" fontWeight="700" fill="#FFFFFF">PDF</text>
            </svg>
        ),
    },
];

const HeroOrbitBackdrop = () => {
    return (
        <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-0 overflow-hidden"
        >
            {/* Concentric Rotating Semi-Circle Rings rising from bottom center */}
            <div className="absolute bottom-0 left-1/2 -translate-x-1/2 translate-y-1/2 flex items-center justify-center">
                {/* Inner Semi-Circle Ring */}
                <div className="w-[380px] h-[380px] sm:w-[540px] sm:h-[540px] rounded-full border-[1.5px] border-dashed border-zinc-900/20 animate-orbit-cw relative">
                    <span className="absolute -top-1.5 left-1/2 -translate-x-1/2 w-3 h-3 rounded-full bg-sky-500/80 ring-4 ring-sky-400/20" />
                    <span className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-2.5 h-2.5 rounded-full bg-rose-400/80" />
                </div>

                {/* Middle Semi-Circle Ring */}
                <div className="absolute w-[620px] h-[620px] sm:w-[840px] sm:h-[840px] rounded-full border-[1.5px] border-zinc-900/15 animate-orbit-ccw">
                    <span className="absolute top-1/2 -left-1.5 -translate-y-1/2 w-3 h-3 rounded-full bg-rose-500/75 ring-4 ring-rose-400/20" />
                    <span className="absolute top-1/2 -right-1.5 -translate-y-1/2 w-2.5 h-2.5 rounded-full bg-zinc-800/60" />
                </div>

                {/* Outer Semi-Circle Ring */}
                <div className="absolute w-[880px] h-[880px] sm:w-[1160px] sm:h-[1160px] rounded-full border-[1.5px] border-dashed border-zinc-900/15 animate-orbit-cw-slow">
                    <span className="absolute -top-1.5 left-1/2 -translate-x-1/2 w-3 h-3 rounded-full bg-teal-500/75 ring-4 ring-teal-400/20" />
                    <span className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-2.5 h-2.5 rounded-full bg-pink-500/75" />
                </div>
            </div>

            {/* Crisp White Rounded Tilted Floating Tool Boxes */}
            {FLOATING_TOOLS.map((item) => (
                <div
                    key={item.name}
                    className={`hidden md:flex absolute ${item.position} ${item.anim}`}
                >
                    <div
                        className={`${item.tilt} w-14 h-14 rounded-2xl bg-white border border-zinc-200/80 shadow-[0_8px_22px_rgba(15,23,42,0.08)] flex items-center justify-center`}
                    >
                        {item.icon}
                    </div>
                </div>
            ))}
        </div>
    );
};

export default HeroOrbitBackdrop;
