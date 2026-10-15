PRODUCT REQUIREMENTS
DOCUMENT

College Admission Grievance Management Portal

Version 1.0  •  15 October 2026

| Purpose Define the product scope, users, workflows, functional requirements, data requirements, security expectations, and acceptance criteria for a web portal used to submit, review, assign, verify, and resolve admission-related grievances. |
| --- |

Prepared from the supplied requirements diagram and database schema. Items not explicitly defined in those materials are marked as proposed decisions or assumptions.

# 1. Document Overview

This PRD describes the first version of a College Admission Grievance Management Portal. The portal is intended to replace informal or fragmented grievance handling with a traceable workflow. Admission applicants can raise grievances and provide supporting evidence; authorized staff can review, verify, assign, approve, and resolve them; and the system maintains an auditable record of key actions.

| Item | Definition |
| --- | --- |
| Product | College Admission Grievance Management Portal |
| Document status | Initial requirements baseline; confirm open decisions before implementation |
| Primary users | Admission Applicant, Accountant, Admin Office, Backend / Software Team |
| Primary grievance types | Personal Detail Correction; Payment-Related Issue |
| Database | Supabase PostgreSQL (existing project/schema to be verified) |
| Application stack | JavaScript-based web application; proposed Next.js + Supabase |
| File storage | Proposed private Supabase Storage bucket for grievance evidence |

# 2. Problem Statement

Admission-related grievances may involve sensitive personal information, payment disputes, and supporting documents. Without a common workflow, applicants may have difficulty knowing the status of a request, staff may lack clear ownership, and the institution may find it difficult to establish what was reviewed, approved, changed, or resolved.

## 2.1 Product Goal

Provide a centralized, role-based system through which applicants can submit and track grievances and authorized college staff can process them with clear ownership, documented decisions, controlled access to evidence, and a history of status changes.

## 2.2 Success Outcomes

- Applicants can submit a grievance and receive a unique reference number.
- Applicants can see the current status and relevant updates for their own grievances.
- Every active grievance has a clear current department and, where applicable, a responsible assignee.
- Personal-detail corrections require review and approval before the approved value is implemented.
- Payment-related cases can be reviewed by the Accountant with supporting evidence and recorded remarks.
- Important actions and status changes are recorded for later audit.
- Users cannot access grievances, documents, or staff functions outside their permissions.
# 3. Scope

## 3.1 In Scope for Version 1

- Role-based login and access control for the four roles defined in the requirements diagram.
- Applicant grievance creation, listing, detail view, document upload, and status tracking.
- Two grievance types: Personal Detail Correction and Payment-Related Issue.
- Staff review queue, assignment, department routing, comments, remarks, and status updates.
- Document verification and verification outcomes.
- Approval/rejection workflow where required, with approver, decision, remarks, and timestamp.
- Structured capture of requested personal-detail changes, approved values, and implementation status.
- Status history and grievance activity/audit trail.
- Basic dashboards and filters to help staff find work by status, type, department, priority, and assignee.
- Supabase database integration and private evidence storage.
## 3.2 Out of Scope Unless Approved

- Automatic refunds, payment gateway integration, or direct modification of payment-provider records.
- Automatic modification of an admission applicant's source-of-truth personal record without an authorized, audited step.
- WhatsApp/SMS/email notifications beyond basic in-portal updates; notification channels need confirmation.
- AI-based grievance classification, fraud detection, or automatic decision-making.
- A public anonymous grievance submission flow.
- Multi-college / multi-tenant operation.
- Native Android or iOS applications.
# 4. User Roles and Permissions

| Role | Responsibilities from requirements | Proposed portal permissions |
| --- | --- | --- |
| Admission Applicant | Raises grievances; uploads documents or payment proof required for verification. | Create grievances; view own grievances and status; upload permitted evidence; add applicant-visible comments; view decisions and requests for more information. |
| Accountant | Handles transaction- or payment-related grievance issues. | View assigned/department payment cases; inspect relevant evidence; record findings and remarks; update allowed statuses; recommend or record resolution according to approved workflow. |
| Admin Office | Checks incoming grievances. | View incoming cases; perform initial review; route/assign cases; monitor queues and status; access audit logs and reports appropriate to the role. |
| Backend / Software Team | Handles correction-related grievances; verifies documents submitted by the user and updates grievance status. | Review personal-detail correction requests; verify supporting documents; record verification results; route for approval; implement only approved corrections where authorized; record implementation outcome. |

Important: The supplied diagram defines role responsibilities at a high level, but does not specify every permission boundary. The permission matrix above is a proposed implementation interpretation and should be confirmed with the project guide.

# 5. Grievance Types and Required Information

## 5.1 Personal Detail Correction

Used when an applicant requests correction of a personal or admission-related field. The requirements diagram gives examples such as name, phone number, email, 12th marks, 10th marks, category, and JEE/MHT-CET percentile. The final list of supported fields must be confirmed.

- Applicant identity and grievance reference.
- Field to be corrected.
- Current/old value (captured from the authoritative record where possible, rather than blindly trusted from user input).
- Requested value.
- Supporting document(s) where required.
- Verification status and reviewer remarks.
- Approval decision and approved value, if applicable.
- Implementation status and timestamp after the correction is applied.
## 5.2 Payment-Related Issue

Used for issues related to payment processing, refunds, or payment status. The supplied diagram explicitly mentions refund or payment-processing issues.

- Applicant identity and grievance reference.
- Payment context, such as transaction/reference ID, payment date, amount, and payment method, if available and approved for collection.
- Description of the issue and expected outcome.
- Payment proof or other supporting document, if required.
- Accountant review findings and remarks.
- Decision/resolution and status history.
The portal should not collect or store full card numbers, CVV values, banking passwords, or other payment credentials. The system should store only the minimum payment references needed to investigate a case.

# 6. Core User Journeys

## 6.1 Applicant Submits a Grievance

1. Applicant signs in.
1. Applicant selects Personal Detail Correction or Payment-Related Issue.
1. The portal displays a type-specific form and explains required evidence.
1. Applicant enters the grievance details and uploads permitted documents.
1. The portal validates required fields and file constraints, then creates the grievance.
1. The system assigns a unique reference number, records submission time, sets an initial status, and records the initial status-history event.
1. Applicant sees a confirmation page and the grievance in their dashboard.
## 6.2 Admin Office Reviews and Routes a Grievance

1. Admin Office opens the incoming-grievance queue.
1. Staff reviews the category, description, attachments metadata, and completeness.
1. Staff may request additional information, reject an invalid/duplicate request with a reason, or route it to the relevant department.
1. The system records the reviewer, action, remarks, timestamp, department, and assignment as applicable.
1. The applicant can see the updated status and any applicant-visible request for information.
## 6.3 Personal-Detail Correction Processing

1. The correction case is routed to the Backend / Software Team.
1. The team verifies supporting evidence and records the document verification result.
1. If information is missing or inconsistent, the case is returned for clarification or rejected with a reason.
1. If verification passes, the request proceeds through the configured approval step(s).
1. The approved value is recorded separately from the requested value.
1. An authorized user implements the correction in the relevant source system, then records implementation status and time.
1. The grievance is marked resolved only when the defined completion conditions are met.
## 6.4 Payment-Related Issue Processing

1. The case is routed to the Accountant or relevant payment-handling queue.
1. The Accountant reviews the grievance details and submitted payment proof.
1. The Accountant records findings, requests more information, or records a resolution recommendation/decision according to college policy.
1. Any refund or payment adjustment is performed in the relevant financial system, not assumed to be automatically executed by this portal.
1. The outcome, remarks, responsible staff member, and timestamps are recorded.
1. The applicant sees the final status and an appropriate explanation.
# 7. Functional Requirements

| ID | Feature | Requirement | Priority |
| --- | --- | --- | --- |
| FR-01 | Authentication | Users must sign in before accessing protected portal functionality. Authentication should use Supabase Auth unless a different institutional identity system is specified. | Must |
| FR-02 | Role assignment | Each user must have an assigned role; role changes must be restricted to authorized administrators. | Must |
| FR-03 | Applicant dashboard | Applicants must see a list of their own grievances with reference number, type, submitted date, current status, and last update. | Must |
| FR-04 | Create grievance | Applicants must be able to submit a grievance using a type-specific form with server-side validation. | Must |
| FR-05 | Unique reference | Each grievance must receive a unique, non-guessable identifier or reference suitable for tracking. | Must |
| FR-06 | Document upload | Applicants must be able to upload allowed evidence linked to a grievance, subject to file size/type checks and authorization. | Must |
| FR-07 | Staff queue | Authorized staff must see the grievances they are permitted to process, with filters for status, type, department, priority, and assignee. | Must |
| FR-08 | Assignment | Authorized staff must be able to assign or reassign a grievance and record who made the assignment and when. | Must |
| FR-09 | Department routing | A grievance must track its current department and current assignee when assigned. | Must |
| FR-10 | Document verification | Authorized staff must record verification status, verifier, verification time, and relevant remarks. | Must |
| FR-11 | Correction tracking | Correction cases must track field name, old value, requested value, approved value, approval details, and implementation details. | Must |
| FR-12 | Approvals | The system must record the grievance, approver, approval level, decision, remarks, and decision time. | Must |
| FR-13 | Comments | Authorized users must be able to add comments. Internal comments must not be visible to applicants. | Must |
| FR-14 | Status history | Every status transition must record old status, new status, actor, timestamp, and optional remarks. | Must |
| FR-15 | Resolution | A grievance may be marked resolved only when the applicable workflow's required steps are complete. | Must |
| FR-16 | Payment case handling | Accountants must be able to review payment-related cases and record findings and outcomes. | Must |
| FR-17 | Notifications | The portal must show in-app status and information-request updates. Email/SMS delivery is a later decision unless required for the first release. | Should |
| FR-18 | Audit visibility | Admin Office users with the required permission must be able to inspect relevant grievance history and audit events. | Must |
| FR-19 | Staff dashboard | Staff must be able to view workload summaries such as pending, assigned, awaiting information, and resolved cases. | Should |
| FR-20 | Search | Authorized users must be able to search by grievance reference and permitted applicant identifiers. | Should |
| FR-21 | Error handling | The system must display actionable validation and error messages without exposing secrets, SQL details, or internal stack traces. | Must |

# 8. Proposed Status Model

The supplied schema uses varchar status fields but does not define the allowed values. The following is a proposed initial status model; confirm the exact names and transitions before implementation.

| Status | Meaning | Typical next action |
| --- | --- | --- |
| Submitted | Applicant has submitted the grievance. | Admin review |
| Under Review | Initial review is in progress. | Route, request information, or reject |
| Awaiting Applicant | More information or evidence is required from the applicant. | Applicant responds |
| Assigned | The case has been routed to a responsible department/person. | Assigned staff begins review |
| In Progress | Assigned staff is actively investigating or processing the case. | Verify, decide, or request information |
| Awaiting Approval | Required verification is complete and an approval decision is pending. | Approver decides |
| Approved | The requested action has been approved but may not yet be implemented. | Implement correction / complete external action |
| Rejected | The request was rejected with a recorded reason. | Close, or allow resubmission/appeal if policy permits |
| Resolved | The required processing steps are complete and outcome is recorded. | Closed; reopen only if policy permits |
| Closed | The case is administratively closed. | No further action unless reopened by authorized staff |

Implementation note: avoid allowing arbitrary status strings from the client. Enforce an explicit status set and permitted transitions in trusted server-side logic and/or database constraints.

# 9. Data Model and Database Requirements

The supplied schema diagram includes the following entities. This section describes their intended product purpose; exact column types, constraints, foreign keys, indexes, and RLS policies must be checked against the actual Supabase database.

| Table | Purpose / key information |
| --- | --- |
| roles | Role identifiers, names, and descriptions. |
| users | User profile: name, email, phone, role, department, active flag, timestamps. |
| grievance_types | Configurable grievance categories and their department routing. |
| grievances | Main case record: raiser, type, subject, description, status, priority, current department/assignee, submission/resolution timestamps. |
| grievance_assignments | Assignment history: grievance, assigned person, assigning person, assignment/start/completion times, status, remarks. |
| grievance_approvals | Approval history: approver, approval level, decision, remarks, decision timestamp. |
| grievance_documents | Evidence metadata: type, filename, storage path, uploader, verification status/verifier/time. |
| grievance_corrections | Requested personal-field changes, old/requested/approved values, status, requester, approver, approval/implementation times, remarks. |
| grievance_comments | Comments linked to a grievance and user, including internal-versus-applicant-visible flag. |
| grievance_status_history | Old/new status, actor, remarks, timestamp for each transition. |

## 9.1 Data Integrity Requirements

- Use UUID primary keys consistently where the existing schema specifies UUID.
- Use foreign keys for relationships between users, roles, departments, grievance types, grievances, assignments, approvals, documents, corrections, comments, and status history.
- Add created/updated timestamps consistently and use database-generated timestamps where possible.
- Use database constraints or controlled values for roles, statuses, priority, decisions, verification status, and correction status.
- Index common queue filters and joins, including grievance status, type, current department, current assignee, raiser, and relevant timestamps.
- Preserve history records rather than overwriting assignment, approval, or status events.
- Consider whether old values and personal data need stricter access, retention, or redaction rules.
# 10. Security, Privacy, and Access Control

- Enable and test Row Level Security on every table exposed through Supabase APIs.
- Never expose the Supabase service-role key or other privileged secrets in browser JavaScript or public environment variables.
- Applicants may access only their own grievances, associated permitted documents, and applicant-visible comments.
- Staff access must be limited by role and, where applicable, department and assignment.
- Internal comments, staff-only remarks, and approval details must not be leaked through applicant APIs or UI.
- Store evidence in a private storage bucket; use short-lived signed URLs or authenticated server-side access where appropriate.
- Validate file extension, MIME type, file size, and upload authorization. Do not trust client-provided filenames or MIME values alone.
- Validate all inputs on the server, even when the browser performs client-side validation.
- Record sensitive workflow actions such as assignment, verification, approval, rejection, correction implementation, and resolution.
- Avoid putting unnecessary personal/payment details in logs. Apply reasonable retention and deletion policies.
- Use HTTPS in deployment and protect sessions/cookies using secure defaults.
Security acceptance is not achieved merely because the UI hides a button. Authorization must also be enforced by database RLS policies and/or trusted server-side checks.

# 11. Non-Functional Requirements

| Area | Requirement |
| --- | --- |
| Usability | Forms should use clear labels, explain required evidence, preserve entered data when validation fails where practical, and show clear status descriptions. |
| Accessibility | Use semantic controls, keyboard navigation, visible focus states, sufficient contrast, and accessible form errors. |
| Performance | Common dashboard and grievance-detail views should feel responsive under expected college-project usage; use pagination rather than loading all cases at once. |
| Reliability | A failed upload or submission should show an error and should not create a misleading success state. |
| Consistency | A status update, its history record, and relevant assignment/approval changes should be committed consistently, preferably in a database transaction or trusted database function. |
| Maintainability | Use modular JavaScript code, shared validation utilities, clear environment configuration, and documented setup instructions. |
| Compatibility | Support current versions of mainstream desktop and mobile browsers. |
| Privacy | Only collect information necessary to process a grievance and restrict access to sensitive evidence. |
| Auditability | Key actions must be attributable to a user and timestamp. |
| Deployment | Separate local development and production environment variables; do not commit secrets. |

# 12. UI / Page Requirements

| Page / area | Primary content and actions |
| --- | --- |
| Login | Sign in; validation errors; unauthorized-access handling. |
| Applicant dashboard | Grievance count/status summary, recent grievances, create-grievance action. |
| New grievance | Select type; type-specific fields; document upload; confirmation before submit. |
| Applicant grievance detail | Reference number, submitted details, current status, applicant-visible comments, evidence list, timeline, response/request-for-information action. |
| Staff dashboard | Workload summary, assigned queue, filters, search, overdue/pending indicators if due dates are defined. |
| Staff grievance detail | Case information, documents, verification controls, comments, assignment controls, status actions, approval panel where permitted, history timeline. |
| Admin Office queue | Incoming cases, triage, routing/assignment, audit/history access. |
| Accountant queue | Payment-related cases, evidence review, findings, remarks, resolution details. |
| Backend / Software queue | Correction cases, document verification, correction field review, approval and implementation tracking. |
| User/role administration | Proposed admin-only function for managing active users and roles; exact administrator authority must be confirmed. |

# 13. Acceptance Criteria

- An unauthenticated visitor cannot access protected dashboards, grievance details, or documents.
- An applicant can create a grievance of either supported type and receives a unique reference.
- An applicant cannot retrieve another applicant's grievance by changing a URL, ID, API request, or storage path.
- An authorized staff member can view and process cases allowed by their role and department.
- A staff member without permission cannot approve a grievance, implement a correction, or change a role by calling an API directly.
- Each status transition creates a status-history entry containing the actor and timestamp.
- Assignment changes preserve assignment history and update the current assignment fields correctly.
- An internal comment is never displayed to an applicant or returned through applicant-accessible queries.
- A document's verification result records the verifier and time; unauthorized users cannot access its file contents.
- A correction request keeps requested and approved values distinct, and records who approved and implemented it.
- A payment grievance can be investigated and resolved with recorded remarks without implying that the portal itself performed a refund.
- Invalid fields, unsupported file types, oversized files, and failed uploads produce understandable errors.
- The deployed application works with production environment variables and contains no client-exposed privileged keys.
# 14. Risks and Mitigations

| Risk | Mitigation |
| --- | --- |
| Sensitive personal or payment evidence is exposed. | Private storage, RLS, signed access, server-side authorization, and negative permission tests. |
| A grievance is marked resolved before work is actually complete. | Define allowed transitions and require correction implementation or documented payment outcome before resolution. |
| Staff do not know who owns a case. | Require assignment/department routing and maintain assignment history. |
| Personal data is changed based only on an unverified applicant claim. | Require evidence review and approval before implementation. |
| Schema status values become inconsistent. | Define controlled status/decision values and validate all transitions. |
| Applicant sees internal operational notes. | Separate internal and applicant-visible comments/remarks in queries and API responses. |
| Scope expands beyond a manageable college project. | Deliver the core grievance lifecycle first; defer external notifications, integrations, analytics, and automation. |

# 15. Suggested Implementation Milestones

| Milestone | Deliverable | Exit condition |
| --- | --- | --- |
| M1: Database verification | Verified tables, relationships, constraints, status values, indexes, and RLS plan. | Schema and permission model reviewed before UI work. |
| M2: Project foundation | JavaScript app, styling, Supabase clients, environment setup, basic layout. | App runs locally and connects securely to Supabase. |
| M3: Authentication and roles | Sign-in, profile/role retrieval, protected routes, role-based navigation. | Users see only the areas allowed for their role. |
| M4: Applicant workflow | Dashboard, create grievance, document upload, detail and tracking timeline. | Applicant flow passes acceptance tests. |
| M5: Staff workflow | Queues, review, assignment, comments, verification, approval, resolution. | End-to-end cases can be processed by permitted staff. |
| M6: Security and QA | RLS policies, file-access tests, status-transition tests, error handling. | Negative authorization tests pass. |
| M7: Deployment and handover | Production deployment, environment documentation, demo accounts/data plan. | A reproducible demo and setup guide are ready. |

# 16. Open Questions to Confirm Before Implementation

1. Can applicants sign up themselves, or are applicant accounts created/imported by the college?
1. Is there an existing admission system whose personal details must be updated, or will this portal only record an approved correction?
1. Who is the final approver for personal-detail corrections, and are multiple approval levels required?
1. Does the Admin Office review every grievance before it reaches the Accountant or Backend / Software Team?
1. What exact statuses and transitions does the college want?
1. Which personal fields can be corrected, and what evidence is required for each field?
1. For payment grievances, which payment fields are available, and who can authorize a refund or confirm a payment reversal?
1. What file types and maximum file size are allowed?
1. Should email notifications be included in the first release?
1. Who can create users, assign roles, deactivate accounts, and view audit history?
1. Should applicants be allowed to reopen a resolved grievance or appeal a rejection?
1. Are there defined response/resolution time limits (SLA) and escalation rules?
1. What retention policy applies to uploaded identity documents and payment proof?
# 17. Definition of Done for Version 1

- The applicant can submit, track, and respond to requests for information on a grievance.
- The four defined roles have tested, enforceable permissions.
- Both grievance types have an end-to-end workflow.
- Documents are stored privately and access is checked for each user.
- Assignment, approval, comment visibility, correction implementation, and status history work as specified.
- The acceptance criteria in Section 13 pass in manual or automated tests.
- The project includes setup instructions, environment-variable documentation, and a short demonstration script.
# Appendix A. Technology Decisions

The user has selected JavaScript rather than TypeScript. The proposed implementation is a Next.js application using JavaScript/JSX, Tailwind CSS and shadcn/ui for the interface, Supabase PostgreSQL for data, Supabase Auth for identity, and private Supabase Storage for evidence. These are proposed implementation choices, not constraints shown in the original requirements diagram.

# Appendix B. Source Basis and Interpretation

Source-derived requirements: the four roles (Accountant, Admin Office, Backend or Software Team, Admission Applicant); the two grievance types (Personal Detail Correction and Payment-Related Issue); the applicant's ability to raise grievances and upload documents/payment proof; staff review, document verification, and correction handling; and the database entities listed in Section 9.

Proposed additions for a complete product specification: detailed status model, UI pages, acceptance criteria, security controls, milestones, and open questions. These additions are recommendations to make the requirements implementable and should be validated with the project guide or intended college stakeholders.
