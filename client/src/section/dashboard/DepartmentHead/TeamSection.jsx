import React from "react";

const TeamSection = ({ member }) => {
    return (
        <div>
            <h1 className="text-2xl sm:text-[28px] font-bold text-zinc-900 tracking-tight">
                Department Team
            </h1>
            <p className="text-xs sm:text-sm text-zinc-500 mt-1">
                Product Managers, Tech Leads, and Developers under {member?.department || "your department"}.
            </p>
        </div>
    );
};

export default TeamSection;
