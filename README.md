# College Admission Grievance Management Portal

An institutional, auditable web application for managing admission-related grievances, personal detail corrections, and payment disputes at **Dwarkadas J. Sanghvi College of Engineering (DJSCE)**.

Built strictly according to [`Grievance_Management_Portal_PRD.md`](./Grievance_Management_Portal_PRD.md) and [`db/complete_setup.sql`](./db/complete_setup.sql).

---

## Tech Stack & Architecture

- **Frontend / Framework**: Next.js 15 (App Router) using **JavaScript / JSX only** (no TypeScript).
- **Styling**: Tailwind CSS with an institutional design system (DJSCE Navy `#073B78`, Slate `#343A40`, clean borders, and accessible badge contrasts).
- **Database & Auth**: Supabase PostgreSQL with strict Row Level Security (RLS) on all tables.
- **Storage**: Private Supabase Storage bucket (`grievance-documents`) with time-limited signed URL access. The service-role key is never exposed to browser bundles.
- **Email Delivery (Phase 2)**: [Resend](https://resend.com) with bespoke DJSCE navy-blue and white responsive HTML email templates, automatic recipient routing, multi-layer deduplication, and non-blocking asynchronous dispatch.
- **Role-Based Access Control (RBAC)**: Database-driven via `public.roles`, `public.permissions`, and `public.role_permissions` mapping tables with explicit capability checks, avoiding hardcoded role names in business logic.
- **Audit & Timeline Integrity**: Guaranteed chronological status history sequencing and audit trail tracing transitions, actors, and remarks.

---

## Role & Permission Boundaries

The portal strictly enforces separation of concerns across four defined roles:

| Role | Quota | Key Permissions & Responsibilities | Document Verification Rights |
| :--- | :---: | :--- | :--- |
| **Admin Office** | Exactly 1 | Institutional triage, department routing, queue oversight, staff management (`/staff/team`), and audit log inspection (`/staff/audit-logs`). | **View Securely Only** (Cannot verify documents; verification buttons and actions are restricted). |
| **Software Team** | Exactly 2 | Personal detail corrections, marksheet/certificate evidence review, approved value decision, and admission database implementation. | **Full Verification** (`grievances:verify_docs`, approve/implement corrections). |
| **Accountant** | Exactly 1 | Payment dispute triage, fee receipt reconciliation, UTR transaction audit, and financial resolution. | **Full Verification** (`grievances:verify_docs`, review payment proof). |
| **Admission Applicant** | Dynamic | Self-service registration, grievance filing, proof upload, and real-time status tracking via unique reference number (`GRV-YYYYMM-XXXX`). | N/A (Submits evidence documents). |

> [!NOTE]
> **Admin Verification Boundary**: Admin Office staff have full visibility to inspect submitted evidence documents via secure signed URLs for triage and routing purposes, but are strictly prohibited from performing verification decisions. Verification is reserved for designated departmental reviewers (Software Team and Accounts).

---

## Chronological Status History & Audited Actions

Every grievance maintains an immutable, sequentially ordered timeline of lifecycle events:

1. **Submission Phase (`submitted`)**:
   - Initial event recorded upon applicant grievance submission (`old_status: null` &rarr; `new_status: submitted`).
   - Supporting evidence documents and correction requests are linked to the case.
2. **Review & Triage Phase (`under_review`)**:
   - Transitioned either automatically via the workload-balancing engine or manually by Admin Office triage.
   - Records assigning actor, assigned staff member, and routing remarks.
3. **Investigation & Action Phase (`in_progress` / `awaiting_information`)**:
   - Internal staff notes and applicant communication threads allow iterative case handling.
4. **Resolution Phase (`resolved` / `rejected` / `closed`)**:
   - Final disposition requiring mandatory remarks and recording the resolving staff actor and resolution timestamp.

> [!TIP]
> Status histories are sequenced via `sortStatusHistory()` in both the Staff Portal (`/staff/[id]`) and Applicant Portal (`/applicant/[id]`), ensuring that initial submissions always anchor the timeline regardless of asynchronous database trigger microsecond variations.

---

## Automated Workload-Balanced Auto-Assignment

The system includes a least-loaded round-robin assignment engine (`src/lib/grievances/autoAssign.js`):
- **Intelligent Routing**: Automatically inspects the grievance category (e.g., Personal Detail Correction &rarr; Software Team, Fee Disputes &rarr; Accountant).
- **Balanced Workload**: Evaluates active, unresolved cases across eligible staff accounts and assigns new cases to the staff member with the lowest current workload.
- **Audit Logging**: Inserts an entry into `public.grievance_assignments` and records the status transition into `public.grievance_status_history`.

---

## Phase 2: Email Notifications System

### 1. Delivery Architecture & Principles
- **Delivery Provider**: Resend (`resend` npm package).
- **Branded HTML Templates**: DJSCE institutional navy-blue (`#073B78`) and white theme matching college aesthetic, completely responsive and email-client compatible.
- **Non-Blocking Execution**: Email dispatches run asynchronously after database mutations succeed. Network or provider errors are safely logged and will **never undo or fail** grievance submissions or status updates.
- **Duplicate Prevention**: Dual-layer deduplication (in-memory short-window TTL cache plus persistent database deduplication keys in `public.notification_logs`).

### 2. Notification Triggers & Scenarios
1. **On Grievance Submission**:
   - **To Applicant**: Official registration confirmation, unique tracking reference number (`GRV-YYYYMM-XXXX`), grievance summary, next steps, and online tracking link.
   - **To Admin Office**: Triage & queue alert with applicant details, priority level, department destination, and direct link to case file.
   - **To Respective Department**: Department action alert notifying staff to review submitted evidence.
2. **On Status Change**:
   - **To Applicant**: Notifies applicant whenever status transitions (`submitted` &rarr; `under_review`, `under_review` &rarr; `resolved`, `awaiting_information`, etc.) with previous status, new status, reference number, recorded staff remarks, and case deep link.

### 3. Testing & Diagnostics Panel
An interactive test panel is available in the Staff Portal at `/staff/audit-logs`. Staff can:
1. Verify if `RESEND_API_KEY` is detected and configured.
2. Select any of the 4 notification scenarios to test.
3. Enter any recipient email address and trigger an immediate test dispatch.

---

## Setup & Local Installation

### 1. Database Setup in Supabase
1. Navigate to **SQL Editor** in your [Supabase Dashboard](https://supabase.com).
2. Open and run the contents of [`db/complete_setup.sql`](./db/complete_setup.sql). This executes:
   - Base schema tables (`departments`, `roles`, `permissions`, `role_permissions`, `users`, `grievance_types`, `grievances`, `grievance_documents`, `grievance_corrections`, `grievance_comments`, `grievance_status_history`, and `notification_logs`).
   - Automated reference number generator (`GRV-YYYYMM-XXXX`).
   - Automated user onboarding trigger on `auth.users` (assigns initial Admin Office role to `saad.sayed.ssa@gmail.com` and Admission Applicant to all others).
   - Strict Row Level Security (RLS) policies on all tables.
   - Private storage bucket `grievance-documents` with access policies.

### 2. Environment Configuration
Create `.env.local` in the project root:

```env
# Supabase Project Credentials
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key

# Initial Admin Office Email
INITIAL_ADMIN_EMAIL=saad.sayed.ssa@gmail.com

# Phase 2: Resend Email Delivery
RESEND_API_KEY=re_your_api_key_here
EMAIL_FROM="DJSCE Grievance Portal <onboarding@resend.dev>"
ADMIN_OFFICE_EMAIL=saad.sayed.ssa@gmail.com
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

### 3. Run Locally
```bash
npm install
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## Core Workflows

### 1. Personal Detail Correction Workflow
- **Applicant**: Selects field (Name, 10th Marks, 12th Marks, CET Percentile, JEE Percentile, Category), provides current recorded value vs. requested correction, and attaches proof.
- **Admin Office**: Inspects incoming case at `/staff` and routes to Software Team.
- **Software Team**:
  1. Opens attached evidence securely via authenticated signed URL.
  2. Marks document as **Verified** or **Rejected** with notes.
  3. Records **Approval Decision** and enters the authoritative approved value.
  4. Marks **Implemented** once applied to the college admission database.
  5. Updates status to **Resolved**.

### 2. Payment Dispute Workflow
- **Applicant**: Provides Bank Transaction Reference / UTR, Payment Date, Amount, Payment Method, and attaches payment receipt.
- **Admin Office / Accountant**:
  1. Inspects transaction proof and reconciles with bank records.
  2. Documents findings in **Internal Staff Notes** (confidential from applicant) or requests additional statements via **Public Communication**.
  3. Updates case status to **Resolved** or **Rejected** with audit remarks.

### 3. Institutional Audit Trail
- Accessible at `/staff/audit-logs` by the Admin Office.
- Chronologically records every status transition across all cases, responsible actor, and mandatory transition remarks.

### 4. Staff Accounts Management
- Accessible at `/staff/team` by the Admin Office.
- Enforces the strict institutional quota of 4 staff members (2 Software Team, 1 Admin Office, 1 Accountant).

---

## Security Boundaries & Verification

- **Applicant Isolation**: Applicants can only view their own grievances and documents. Other cases are completely blocked by PostgreSQL RLS.
- **Internal Note Confidentiality**: Staff internal notes (`is_internal = true`) are strictly filtered out on applicant pages and protected by RLS.
- **Private Storage**: Documents cannot be accessed through public bucket URLs; only short-lived signed URLs generated via server authorization are valid.
- **Admin Verification Lock**: Admin Office cannot verify/reject documents or approve corrections, preserving departmental separation of duties.
- **Zero Client Service Key**: The Supabase service role key is strictly isolated to server-side route handlers.
