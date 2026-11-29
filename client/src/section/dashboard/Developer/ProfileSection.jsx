import React from "react";

const ProfileSection = ({ member, organization }) => {
    return (
        <div>
            <h1 className="text-2xl sm:text-[28px] font-bold text-zinc-900 tracking-tight">
                Workspace Info
            </h1>
            <p className="text-xs sm:text-sm text-zinc-500 mt-1">
                {member?.workEmail || "—"} · {member?.jobId || "—"} · {organization?.companyName || "Rapport-AI"}
            </p>
        </div>
    );
};

export default ProfileSection;
