import React from "react";

const OverviewSection = ({ member, organization }) => {
    return (
        <div>
            <h1 className="text-2xl sm:text-[28px] font-bold text-zinc-900 tracking-tight">
                Product Manager Dashboard
            </h1>
            <p className="text-xs sm:text-sm text-zinc-500 mt-1">
                Welcome, {member?.name || "Product Manager"} · {member?.department || "Department"} ({organization?.companyName || "Rapport-AI"})
            </p>
        </div>
    );
};

export default OverviewSection;
