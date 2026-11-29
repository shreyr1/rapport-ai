import { EmployeeDataSave } from "../models/EmployeeDataSave.js";
import { sendMemberCredentialsEmail } from "./sendEmail.js";

/**
 * Production-style Rate-Limited Producer-Consumer Email Queue:
 * - Prevents SMTP 429 bursts during bulk CSV imports (processes ~1.5 emails/sec).
 * - Automatic exponential backoff retries (up to 3 attempts).
 * - Updates each TeamMember's inviteStatus in MongoDB: QUEUED -> SENT | FAILED.
 * - Drop-in replaceable with Redis + BullMQ when horizontally scaling.
 */
const queue = [];
let isProcessing = false;

const RATE_LIMIT_DELAY_MS = 650;
const MAX_ATTEMPTS = 3;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const processQueue = async () => {
    if (isProcessing) return;
    isProcessing = true;

    while (queue.length > 0) {
        const job = queue.shift();
        try {
            await sendMemberCredentialsEmail(job.payload);
            await EmployeeDataSave.findByIdAndUpdate(job.memberId, {
                $set: {
                    inviteStatus: "SENT",
                    inviteError: null,
                    lastEmailSentAt: new Date(),
                },
            });
        } catch (err) {
            job.attempts += 1;
            if (job.attempts < MAX_ATTEMPTS) {
                const backoffMs = job.attempts * 2000;
                setTimeout(() => {
                    queue.push(job);
                    processQueue();
                }, backoffMs);
            } else {
                console.error(
                    `[EMAIL QUEUE] Failed to deliver credentials for member ${job.memberId}:`,
                    err.message
                );
                await EmployeeDataSave.findByIdAndUpdate(job.memberId, {
                    $set: {
                        inviteStatus: "FAILED",
                        inviteError: "Email delivery failed. Click Resend to retry.",
                    },
                });
            }
        }

        if (queue.length > 0) {
            await sleep(RATE_LIMIT_DELAY_MS);
        }
    }

    isProcessing = false;
};

export const enqueueMemberCredentialsEmail = ({ memberId, payload }) => {
    queue.push({
        memberId,
        payload,
        attempts: 0,
    });
    // Kick off worker asynchronously without blocking the HTTP response
    setImmediate(() => {
        processQueue();
    });
};

export const getEmailQueueLength = () => queue.length;
