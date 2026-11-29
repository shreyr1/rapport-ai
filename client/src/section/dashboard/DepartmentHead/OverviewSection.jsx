import React from "react";

const OverviewSection = ({ member, organization }) => {
    return (
        <div>
            <h1 className="text-2xl sm:text-[28px] font-bold text-zinc-900 tracking-tight">
                Department Overview
            </h1>
            <p className="text-xs sm:text-sm text-zinc-500 mt-1">
                Welcome, {member?.name || "Department Head"} · {member?.department || "Department"} ({organization?.companyName || "Rapport-AI"})
            </p>
        </div>
    );
};

export default OverviewSection;
