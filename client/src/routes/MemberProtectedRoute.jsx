import React, { useEffect, useState } from "react";
import { Navigate, useParams } from "react-router-dom";
import memberAuthService from "../services/memberAuthService";

const MemberProtectedRoute = ({ allowedRole, children }) => {
    const { memberId } = useParams();
    const [status, setStatus] = useState("loading"); // loading | ok | redirect
    const [redirectTo, setRedirectTo] = useState("/member-login");
    const [sessionData, setSessionData] = useState(null);

    useEffect(() => {
        let active = true;
        const verify = async () => {
            try {
                let res;
                try {
                    res = await memberAuthService.me();
                } catch (err) {
                    if (err?.response?.status === 401) {
                        await memberAuthService.refresh();
                        res = await memberAuthService.me();
                    } else {
                        throw err;
                    }
                }

                if (!active) return;

                const member = res.data?.member;
                const organization = res.data?.organization;
                const dashboardPath = res.data?.dashboardPath;

                if (!member) {
                    setRedirectTo("/member-login");
                    setStatus("redirect");
                    return;
                }

                if (allowedRole && member.role !== allowedRole) {
                    setRedirectTo(dashboardPath || "/member-login");
                    setStatus("redirect");
                    return;
                }

                if (memberId && String(member._id) !== String(memberId)) {
                    setRedirectTo(dashboardPath || "/member-login");
                    setStatus("redirect");
                    return;
                }

                setSessionData({ member, organization, dashboardPath });
                setStatus("ok");
            } catch {
                if (!active) return;
                setRedirectTo("/member-login");
                setStatus("redirect");
            }
        };

        verify();
        return () => {
            active = false;
        };
    }, [allowedRole, memberId]);

    if (status === "loading") {
        return (
            <div className="min-h-screen w-full flex items-center justify-center bg-white text-xs text-zinc-500">
                Verifying your room session...
            </div>
        );
    }

    if (status === "redirect") {
        return <Navigate to={redirectTo} replace />;
    }

    return React.cloneElement(children, {
        member: sessionData.member,
        organization: sessionData.organization,
    });
};

export default MemberProtectedRoute;
