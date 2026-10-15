# College Admission Grievance Management Portal

An institutional, auditable web application for managing admission-related grievances, personal detail corrections, and payment disputes.

Built strictly according to [`Grievance_Management_Portal_PRD.md`](./Grievance_Management_Portal_PRD.md) and [`db/schema.sql`](./db/schema.sql).

---

## Tech Stack & Architecture

- **Frontend / Framework**: Next.js 15 (App Router) using **JavaScript / JSX only** (no TypeScript).
- **Styling**: Tailwind CSS with a clean, restrained, professional institutional design system (no flashy gradients or excessive animations).
- **Database & Auth**: Supabase PostgreSQL with strict Row Level Security (RLS) on all tables.
- **Storage**: Private Supabase Storage bucket (`grievance-documents`) with time-limited signed URL access. The service-role key is never exposed to browser bundles.
- **Role-Based Access Control (RBAC)**: Database-driven via `public.roles`, `public.permissions`, and `public.role_permissions` mapping tables with explicit capability checks (`has_permission`), avoiding hardcoded role names in business logic.

---

## Staff Accounts & Applicant Model

1. **Only 4 Staff Accounts Managed**:
   - **Software Team**: Exactly 2 accounts (handles personal detail corrections, marksheet/certificate verification, and approved value implementation).
   - **Admin Office**: Exactly 1 account (handles incoming triage, department routing, audit monitoring, and staff management). Initial designated email: `saad.sayed.ssa@gmail.com`.
   - **Accountant**: Exactly 1 account (handles fee verification, payment disputes, transaction UTR audit, and financial resolution).
   - *No mock or seeded dummy users.*
2. **Applicants Automatically Onboarded**:
   - Applicants register self-service at `/register`.
   - An automated Supabase trigger (`on_auth_user_created`) inserts them into `public.users` with the default `Admission Applicant` role.
   - Applicants can submit grievances, upload evidence, track progress with a unique reference number (e.g. `GRV-202610-0001`), and communicate with staff.

---

## Setup & Local Installation

### 1. Database Setup in Supabase
When creating your project in [Supabase](https://supabase.com):
1. Navigate to **SQL Editor** in the Supabase Dashboard.
2. Open and copy the contents of [`db/complete_setup.sql`](./db/complete_setup.sql).
3. Run the SQL script. This executes:
   - Base schema tables (`departments`, `roles`, `permissions`, `role_permissions`, `users`, `grievance_types`, `grievances`, `grievance_documents`, `grievance_corrections`, `grievance_comments`, `grievance_status_history`).
   - Automated reference number generator (`GRV-YYYYMM-XXXX`).
   - Automated user onboarding trigger on `auth.users` (assigns initial Admin Office role to `saad.sayed.ssa@gmail.com` and Admission Applicant to all others).
   - Strict Row Level Security (RLS) policies on all tables.
   - Private storage bucket `grievance-documents` with access policies.

### 2. Environment Configuration
Create `.env.local` in the project root:

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key

# Initial Admin Email
INITIAL_ADMIN_EMAIL=saad.sayed.ssa@gmail.com
```

### 3. Run Locally
```bash
npm install
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## Workflows Implemented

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
- Chronologically records every status transition (`submitted` &rarr; `under_review` &rarr; `in_progress` &rarr; `resolved`), responsible actor, and mandatory transition remarks.

### 4. Staff Accounts Management
- Accessible at `/staff/team` by the Admin Office.
- Enforces the strict maximum quota of 4 staff members (2 Software Team, 1 Admin Office, 1 Accountant).

---

## Verifying Security Boundaries

- **Applicant Isolation**: Applicants cannot view grievances raised by other applicants or download documents belonging to other cases.
- **Internal Note Confidentiality**: Internal staff notes (`is_internal = true`) are filtered out on applicant pages and protected by RLS.
- **Private Storage**: Documents cannot be downloaded directly via public storage URLs; only short-lived signed URLs generated through server authorization are valid.
- **Zero Client Service Key**: The Supabase service role key is strictly isolated to server-side route handlers.
