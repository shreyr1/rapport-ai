import nodemailer from "nodemailer";

let transporter = null;

const getTransporter = () => {
    if (transporter) return transporter;
    const smtpUser = process.env.SMTP_USER || "";
    const smtpPass = process.env.SMTP_PASS || "";
    if (!smtpUser || !smtpPass) return null;

    const smtpPort = Number(process.env.SMTP_PORT || 587);
    transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST || "smtp.gmail.com",
        port: smtpPort,
        secure: smtpPort === 465,
        auth: {
            user: smtpUser,
            pass: smtpPass,
        },
    });

    return transporter;
};

const escapeHtml = (str = "") =>
    String(str)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");

/**
 * Sends a 6-digit email verification OTP via Nodemailer.
 * In development without SMTP credentials configured, logs the OTP to stdout so testing never blocks.
 */
export const sendOtpEmail = async ({ to, companyName, otp }) => {
    const mailTransporter = getTransporter();
    const safeCompanyName = escapeHtml(companyName);

    const html = `
        <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 520px; margin: 0 auto; padding: 32px 24px; color: #18181b;">
            <h2 style="margin: 0 0 8px; font-size: 20px; font-weight: 700;">Verify your company email</h2>
            <p style="margin: 0 0 20px; font-size: 14px; color: #52525b; line-height: 1.6;">
                Hi <strong>${safeCompanyName}</strong>, use the one-time verification code below to continue setting up your Rapport-AI workspace.
            </p>
            <div style="background: #f4f4f5; border-radius: 10px; padding: 18px; text-align: center; letter-spacing: 8px; font-size: 28px; font-weight: 700; color: #09090b;">
                ${otp}
            </div>
            <p style="margin: 20px 0 0; font-size: 12px; color: #71717a;">
                This code expires in 10 minutes. If you did not request this, you can safely ignore this email.
            </p>
        </div>
    `;

    if (!mailTransporter) {
        if (process.env.NODE_ENV === "production") {
            throw new Error("SMTP credentials are not configured in production.");
        }
        console.log(`\n[DEV EMAIL FALLBACK] OTP for ${companyName} <${to}>: ${otp}\n`);
        return { delivered: false, devFallback: true };
    }

    await mailTransporter.sendMail({
        from: process.env.SMTP_FROM || '"Rapport-AI" <no-reply@rapport-ai.com>',
        to,
        subject: `${otp} is your Rapport-AI verification code`,
        text: `Your Rapport-AI verification code for ${companyName} is: ${otp}. It expires in 10 minutes.`,
        html,
    });

    return { delivered: true, devFallback: false };
};

/**
 * Sends a 6-digit password reset OTP via Nodemailer.
 */
export const sendPasswordResetOtpEmail = async ({ to, companyName, otp }) => {
    const mailTransporter = getTransporter();
    const safeCompanyName = escapeHtml(companyName);

    const html = `
        <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 520px; margin: 0 auto; padding: 32px 24px; color: #18181b;">
            <h2 style="margin: 0 0 8px; font-size: 20px; font-weight: 700;">Reset your Rapport-AI password</h2>
            <p style="margin: 0 0 20px; font-size: 14px; color: #52525b; line-height: 1.6;">
                We received a password reset request for <strong>${safeCompanyName}</strong>. Use the code below to set a new password.
            </p>
            <div style="background: #f4f4f5; border-radius: 10px; padding: 18px; text-align: center; letter-spacing: 8px; font-size: 28px; font-weight: 700; color: #09090b;">
                ${otp}
            </div>
            <p style="margin: 20px 0 0; font-size: 12px; color: #71717a;">
                This code expires in 10 minutes. All active sessions will be signed out once your password is changed.
            </p>
        </div>
    `;

    if (!mailTransporter) {
        if (process.env.NODE_ENV === "production") {
            throw new Error("SMTP credentials are not configured in production.");
        }
        console.log(`\n[DEV PASSWORD RESET OTP] ${companyName} <${to}>: ${otp}\n`);
        return { delivered: false, devFallback: true };
    }

    await mailTransporter.sendMail({
        from: process.env.SMTP_FROM || '"Rapport-AI" <no-reply@rapport-ai.com>',
        to,
        subject: `${otp} is your Rapport-AI password reset code`,
        text: `Your Rapport-AI password reset OTP for ${companyName} is: ${otp}. It expires in 10 minutes.`,
        html,
    });

    return { delivered: true, devFallback: false };
};

/**
 * Sends auto-generated Work Email & Temporary Password to a team member's Personal Email.
 */
export const sendMemberCredentialsEmail = async ({
    to,
    name,
    companyName,
    role,
    department,
    jobId,
    workEmail,
    temporaryPassword,
    roomPassword,
    loginUrl,
}) => {
    const mailTransporter = getTransporter();
    const safeName = escapeHtml(name);
    const safeCompany = escapeHtml(companyName);
    const safeRole = escapeHtml(role);
    const safeDept = escapeHtml(department);
    const safeJobId = escapeHtml(jobId);
    const safeWorkEmail = escapeHtml(workEmail);
    const safePassword = escapeHtml(temporaryPassword);
    const safeRoomPassword = escapeHtml(roomPassword || "");

    const html = `
        <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 560px; margin: 0 auto; padding: 32px 24px; color: #18181b;">
            <h2 style="margin: 0 0 8px; font-size: 20px; font-weight: 700;">Welcome to ${safeCompany} on Rapport-AI</h2>
            <p style="margin: 0 0 18px; font-size: 14px; color: #52525b; line-height: 1.6;">
                Hi <strong>${safeName}</strong>, your organisation has added you as <strong>${safeRole}</strong> in the <strong>${safeDept}</strong> department (Job ID: <code>${safeJobId}</code>).
            </p>
            <div style="background: #f4f4f5; border-radius: 12px; padding: 18px 20px; margin-bottom: 16px;">
                <p style="margin: 0 0 8px; font-size: 12px; color: #71717a; text-transform: uppercase; letter-spacing: 0.05em;">Your Workspace Credentials</p>
                <p style="margin: 0 0 6px; font-size: 14px;"><strong>Work Email:</strong> <code>${safeWorkEmail}</code></p>
                <p style="margin: 0; font-size: 14px;"><strong>Temporary Password:</strong> <code>${safePassword}</code></p>
            </div>
            <div style="background: #18181b; color: #ffffff; border-radius: 12px; padding: 18px 20px; margin-bottom: 20px; text-align: center;">
                <p style="margin: 0 0 6px; font-size: 11px; color: #a1a1aa; text-transform: uppercase; letter-spacing: 0.08em;">Your Unique Room Code</p>
                <p style="margin: 0; font-size: 26px; font-weight: 700; letter-spacing: 6px;">${safeRoomPassword}</p>
            </div>
            <p style="margin: 0 0 16px; font-size: 13px; color: #52525b;">
                Sign in &amp; enter your room here: <a href="${escapeHtml(loginUrl)}" style="color: #18181b; font-weight: 600;">${escapeHtml(loginUrl)}</a>
            </p>
            <p style="margin: 0; font-size: 12px; color: #71717a;">
                Keep your Room Code private — it uniquely identifies your workspace room inside Rapport-AI.
            </p>
        </div>
    `;

    if (!mailTransporter) {
        if (process.env.NODE_ENV === "production") {
            throw new Error("SMTP credentials are not configured in production.");
        }
        console.log(
            `\n[DEV MEMBER CREDENTIALS] To: ${to} | Name: ${name} | WorkEmail: ${workEmail} | TempPassword: ${temporaryPassword} | RoomPassword: ${roomPassword}\n`
        );
        return { delivered: false, devFallback: true };
    }

    await mailTransporter.sendMail({
        from: process.env.SMTP_FROM || '"Rapport-AI" <no-reply@rapport-ai.com>',
        to,
        subject: `Your ${companyName} Rapport-AI Workspace & Room Password`,
        text: `Hi ${name}, welcome to ${companyName} (${role} - ${department}). Work Email: ${workEmail} | Temporary Password: ${temporaryPassword} | Unique Room Password (OTP): ${roomPassword} | Login: ${loginUrl}`,
        html,
    });

    return { delivered: true, devFallback: false };
};
