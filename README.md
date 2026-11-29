# Rapport-AI

**AI-Ready Enterprise Project & Hierarchy Management Platform for Engineering Organisations**

Rapport-AI unifies organisation onboarding, team provisioning, visual 4-tier hierarchy building, Jira-style work management with automatic escalation, and isolated role-based dashboards inside a single web application.

---

## Core Capabilities

### 1. Organisation Authentication & Security
- **4-Step Organisation Signup** with Email OTP verification, password strength enforcement, and workspace configuration (`M1` / `M2`).
- **Audited Organisation Login** recording operator name, Job ID, and timestamp (`OrgLoginLog`).
- **HttpOnly JWT Cookie Sessions** with refresh token rotation, family-based reuse detection, Helmet headers, strict CORS, rate limiting, and global input sanitization.
- **3-Step Password Reset** via Email OTP.

### 2. Team Onboarding (Form & Secure CSV Import)
- Add **Department Heads**, **Product Managers**, **Tech Leads**, and **Developers** individually via form or in bulk via CSV.
- **OWASP-Hardened CSV Ingestion:** Blocks formula injection (`=`, `+`, `-`, `@`), null bytes, duplicate headers, oversized payloads, and duplicate file replays (SHA-256 checksum audit).
- **Automated Credential & Room Code Dispatch:** Generates a unique 6-digit **Room Code** per member (stored hashed in MongoDB) and dispatches workspace credentials via an asynchronous rate-limited email queue.

### 3. Visual Hierarchy Management
- **Drag-and-Drop Ticket Board:** Drag a **Department Head** onto the board to create a team ticket, then drag **Product Managers**, **Tech Leads**, and **Developers** onto any ticket.
- **Automatic 4-Tier Tree Resolution:** Automatically structures reporting lines (`Department Head → Product Managers → Tech Leads → Developers`) with balanced assignment and automatic re-linking when middle layers are added.
- **Full-Screen Interactive Org Tree:** Click any team ticket to inspect the complete reporting tree, drag members onto higher-level leads to reparent, switch ticket themes, or remove members.

### 4. Jira-Style Work Management & Accountability Escalation
- Assign deliverables to any role with auto-generated Jira-style keys (e.g., `FRN-101`), priority (`LOW`, `MEDIUM`, `HIGH`, `CRITICAL`), due date, and blocker notes.
- **Automatic Escalation Chain:** Each task automatically resolves its `accountableHeadId` from the Hierarchy tree (`Developer → Tech Lead → Product Manager → Department Head → Org Admin`).
- **5-Status Workflow:** `Pending`, `In Process`, `Completed`, `Due` (auto-flagged when past due date), and `Problem` (with blocker notes).
- **Full-Screen Department Kanban Board:** Click any department ticket to drag tasks across the 5 Jira status columns.

### 5. Unified Member Room Access & 4 Role Dashboards
- Every member signs in at `/member-login` using their **Post**, **Email**, and unique **Room Code** from their invite email.
- **Mandatory First-Time Password Change:** First-time logins verify the temporary password, require setting a new password, and prompt a fresh sign-in before unlocking the member's role-locked dashboard:
  - `/dept-dashboard/:memberId` — Department Head Dashboard
  - `/pm-dashboard/:memberId` — Product Manager Dashboard
  - `/tech-lead-dashboard/:memberId` — Tech Lead Dashboard
  - `/dev-dashboard/:memberId` — Developer Dashboard

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 19, Vite 7, Tailwind CSS v4, React Router v7, Axios, React Hot Toast |
| **Backend** | Node.js 22 (ESM), Express 5, Mongoose, Zod v4, bcryptjs, JSON Web Tokens, Helmet, Nodemailer |
| **Database** | MongoDB |

---

## Project Structure

```text
rapport-ai/
├── client/
│   └── src/
│       ├── components/dashboard/          # DashboardLayout, Sidebar, RoleDashboardLayout
│       ├── context/                       # AuthContext, ToastContext
│       ├── lib/                           # Client-side validation helpers
│       ├── pages/
│       │   ├── auth/                      # Signup, Login, ForgotPassword, MemberLogin
│       │   └── dashboards/                # OrgDashboard, DeptDashboard, PMDashboard, TeamHeadDashboard, TeamDashboard
│       ├── routes/                        # ProtectedRoute (Org), MemberProtectedRoute (Roles)
│       ├── section/
│       │   ├── dashboard/                 # Primary dashboard sections per role
│       │   └── dashboardOtherSection/     # Sub-panels, ticket cards, and full-screen modals
│       └── services/                      # api.js, authService.js, teamService.js, memberAuthService.js
└── server/
    └── src/
        ├── configs/                       # MongoDB connection
        ├── modules/
        │   ├── orgAuth/                   # Organisation auth, OTP, sessions, login logs
        │   ├── orgTeams/                  # Team provisioning, CSV import, Hierarchy, Work Management
        │   └── memberAuth/                # Room Code verification, member login, first-time password change
        └── shared/
            ├── middlewares/               # Auth guards, Zod validation, rate limiters, sanitization, error handler
            ├── models/                    # Organization, OrgSession, OrgLoginLog, EmailOtp, Department, EmployeeDataSave, CsvImportAudit, HierarchyTicket, WorkTask
            └── utils/                     # JWT helpers, SMTP mailer, async email queue, CSV security
```

---

## Getting Started

### Prerequisites
- **Node.js** `>= 22.x`
- **MongoDB** (Local instance or MongoDB Atlas)
- **SMTP Provider** (e.g., Resend, Brevo, or Gmail App Password) for OTP and member credential emails

### 1. Clone the Repository
```bash
git clone https://github.com/shreyr1/rapport-ai.git
cd rapport-ai
```

### 2. Configure Backend (`server/`)
```bash
cd server
npm install
```

Create `server/.env` from `server/.env.example`:
```env
PORT=5000
NODE_ENV=development
MONGO_URI=mongodb://127.0.0.1:27017/rapport-ai
CLIENT_URL=http://localhost:5173

JWT_ACCESS_SECRET=replace_with_64_char_random_secret
JWT_REFRESH_SECRET=replace_with_another_64_char_random_secret

SMTP_HOST=smtp.resend.com
SMTP_PORT=465
SMTP_USER=resend
SMTP_PASS=your_smtp_password_or_api_key
SMTP_FROM="Rapport-AI <onboarding@yourdomain.com>"
```

Start the backend server:
```bash
npm run dev
```

### 3. Configure Frontend (`client/`)
```bash
cd ../client
npm install
```

Create `client/.env` from `client/.env.example`:
```env
VITE_API_URL=http://localhost:5000/api
```

Start the frontend development server:
```bash
npm run dev
```

### 4. Application URLs
- **Landing & Org Auth:** `http://localhost:5173/` (`/` · `/signup` · `/login` · `/forgot-password`)
- **Organisation Dashboard:** `http://localhost:5173/dashboard/:orgId`
- **Member Room Login:** `http://localhost:5173/member-login`

---

## API Overview

| Prefix | Purpose |
| :--- | :--- |
| `/api/health` | Service health check |
| `/api/auth/*` | Organisation OTP signup, login, refresh, logout, password reset, login audit logs |
| `/api/org/teams/*` | Member creation (form & CSV), departments list, credential resend |
| `/api/org/teams/hierarchy/*` | Team ticket CRUD, auto-hierarchy member assignment, reparenting |
| `/api/org/teams/work/*` | Jira-style work tasks CRUD, status updates, automatic accountability resolution |
| `/api/member-auth/*` | Room Code verification, member password login, mandatory first-time password change, member session refresh/logout |

---

## Production Deployment Checklist
1. Set `NODE_ENV=production` on the backend so `HttpOnly` auth cookies use `Secure` and `SameSite=None`.
2. Set `CLIENT_URL` on the backend to your deployed frontend origin and `VITE_API_URL` on the frontend to your deployed backend `/api` URL.
3. Point `MONGO_URI` to a production MongoDB Atlas cluster with IP/network restrictions enabled.
4. Verify your sending domain in your SMTP provider so credential & Room Code emails deliver to all member email addresses.
5. Never commit `.env` files or secrets to version control.
