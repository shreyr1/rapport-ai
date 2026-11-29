import React from "react";

const WorkSection = ({ member }) => {
    return (
        <div>
            <h1 className="text-2xl sm:text-[28px] font-bold text-zinc-900 tracking-tight">
                Department Work
            </h1>
            <p className="text-xs sm:text-sm text-zinc-500 mt-1">
                Track active deliverables and milestones across {member?.department || "your department"}.
            </p>
        </div>
    );
};

export default WorkSection;
