# Handoff: JD OS — Backend Implementation

**Target audience:** a developer using Claude Code to build the backend for an existing, complete frontend.
**Prepared from:** the JD OS design project (React + Babel prototype, 20 view modules, ~1,300-line central store).

---

## 1. Overview

JD OS is an ERP for Jameela DigiFirm, a healthcare-focused digital marketing agency in Kenya. It covers client management, content production, reporting, finance (including Kenyan statutory payroll), HR, sales pipeline, operations controls, internal chat, a client portal, and a BI/analytics layer — with a full role-based permission system and a whitelabel theming layer.

**The frontend is complete and is not the work being commissioned here.** It exists as a high-fidelity, fully interactive prototype driven entirely by mocked seed data persisted in `localStorage`.

**The work is:** design and build the backend (database, API, auth, file storage), then replace the prototype's `localStorage` persistence with real API calls.

### Why this is a smaller job than it looks

Every mutation in the entire application flows through **one object**: `actions` inside `jdos/store.jsx`. No view file writes to state directly — they all call `actions.something(...)`. There are 283 such actions and they are the complete write surface of the app.

That means the persistence swap is a contained refactor of a single file, not a rewrite of 20 view modules. Treat `store.jsx` as the seam.

---

## 2. About the files in this bundle

These are **design and specification references**, not production code to ship as-is:

- `JD OS.html` + `jdos/` — the working frontend prototype. Run it by opening `JD OS.html`. Use it as the behavioural spec: if you're unsure what an endpoint should do, drive the UI and watch what the action does.
- `jdos/store.jsx` — **the single most important file.** Its state tree is the schema; its `actions` object is the API surface; its `BASE_ROLE_DEFS` is the authorization model.
- `jdos/data.js` — seed data. Doubles as realistic fixture data and as documentation of each entity's field shape.
- `JD OS Documentation.html` — module-by-module functional documentation and a per-role capability breakdown.

The frontend is **high-fidelity**. Do not restyle it. Keep the design system in `jdos/styles.css` and the theming layer in `jdos/theme.js` intact — the theming layer is a product feature (whitelabel), not scaffolding.

---

## 3. Recommended stack

> **⚠️ SUPERSEDED — read `START-HERE.md` then `BUILD-STEPS.md` first.**
> The actual stack is **Python 3.11+ / FastAPI / SQLAlchemy Core / MySQL**, chosen for the AI features. The frontend stays on SiteGround as static files; the API deploys separately (Railway or Render) with managed MySQL. The database is already built — `db/01-schema.sql`, `db/02-seed.sql`.
> This section is retained only for its reasoning about *what* the backend must provide. Note especially: MySQL has no row-level security, so the rules in §6.4 are enforced in a single `api/guard.py` plus paired Pydantic response models — see `BUILD-STEPS.md` §5.

<details>
<summary>Original cloud-Postgres recommendation (not being used)</summary>

**Supabase (Postgres + Auth + Row-Level Security + Storage).**

This is a cost-driven recommendation, and three of the hardest requirements come free:

1. **Auth** — the prototype has a login screen with a role switcher. Real auth replaces the switcher; roles come from the user's record.
2. **Row-Level Security** — the permission model maps almost one-to-one onto RLS policies. `ownOnly` (an Account Manager seeing only their own clients) becomes a policy, not application logic. This matters: enforcing it in the client is not enforcement.
3. **Storage** — the app handles receipts, signed contracts, brand assets, content attachments, leave documents and doctor's notes. All are currently base64 data URLs in `localStorage`, which will not survive production.

If Supabase is rejected, the equivalent is Postgres + an auth provider + S3-compatible storage + a hand-written policy layer. Budget considerably more time for the policy layer.

</details>

---

## 4. Data model

### 4.1 Critical first task: normalisation

The prototype state is **one large nested JSON object**. It must be normalised into relational tables before anything else is built. Everything else sits on this, so do it carefully and do it first.

Specific denormalisations to fix:

| Prototype shape | Problem | Target |
|---|---|---|
| `state.clients[].ratings[]` | array-in-row | `client_ratings` table, FK to client |
| `state.clientKPITemplates{clientId: [...]}` | keyed object | `client_kpi_templates` join table |
| `state.clientAssets{clientId: [...]}` | keyed object + base64 blobs | `client_assets` table + Storage refs |
| `state.chatReadState` / `chatTyping` | ephemeral UI state | do not persist typing; read-state → own table |
| `attachments[].dataUrl` (everywhere) | base64 in the row | Storage object + `storage_path` column |
| `state.team.accountManagers` / `.production` | nested under `team` | flatten into `staff` with a `department` column |
| `signOff:{signedBy, cosignedBy}` on reports | embedded approvals | `report_signoffs` table (auditable) |

**Rule:** no base64 anywhere in the database. Every attachment becomes a Storage object plus a metadata row.

### 4.2 Collections to model (74)

Grouped by domain. Each maps to one or more tables.

**Clients & commercial**
`clients`, `client_ratings`, `client_recommendations`, `client_assets`, `client_kpi_templates`, `client_custom_kpis`, `client_report_sections`, `package_journeys`, `contracts`, `subscriptions`

**Sales pipeline**
`leads`, `lost_deals`, lead contacts / activities / attachments (currently nested arrays on `leads`)

**Content production**
`content`, `content_templates`, content checklists / comments / attachments / approvals (nested today)

**Reporting & analytics**
`kpi_entries`, `kpi_catalog`, `report_config`, `report_requests`, `report_signoffs`, `client_kpi_template_history`, `bi_dashboards` (+ widgets)

**Finance**
`invoices`, `revenue_entries`, `expense_entries`, `receipts`, `budgets`, `chart_of_accounts`, `journal_entries`, `recurring_invoice_templates`, `bank_transactions`, `forecast_scenarios`, `reimbursements`, `contractor_payables`, `payslip_log`, `payroll_tax_model` (+ PAYE bands)

**HR**
`employees`, `leave_requests`, `appraisals`, `onboarding_items`, `onboarding_templates`, `assets`, `goals`, `talent_pool`, `recognition_log`, `policy_acknowledgments`, `employee_pulse`

**Operations & governance**
`qa_checklist`, `qa_checklist_runs`, `compliance_notes`, `compliance_acks`, `incidents`, `decisions_log`, `checklist_history`, `audit_log`

**Documents & contracts**
`contract_templates` (+ sections, subsections, variables, signatories), `clause_library`, `variable_library`, `generated_contracts`, `documents`

**Work & communication**
`tasks` (+ subtasks, comments, blockers, templates), `task_templates`, `service_requests` (+ messages, internal notes, attachments, CSAT), `canned_replies`, `chat_channels`, `chat_messages`, `chat_read_state`, `chat_starred`

**Platform & config**
`staff_directory`, `custom_roles`, `role_templates`, `role_overrides`, `company_settings`, brand/theme config

### 4.3 Notes on specific entities

- **`audit_log`** is append-only. Enforce that at the database level — no UPDATE, no DELETE, ever. It currently records actor, action, detail and timestamp.
- **`payroll_tax_model`** holds Kenyan PAYE bands, SHA, NSSF, housing levy and 5% WHT for contractors. These are **user-editable by design** (rates change). Version them — a payslip must reproduce with the rates in force when it was generated, not today's.
- **`payslip_log`** entries are immutable once generated, for the same reason.
- **`generated_contracts`** carry a status lifecycle (Draft → Sent → Signed → Active → Expired) plus an approval step and a signed-file attachment.
- **`company_settings`** holds the letterhead source of truth (logo, phone, email, website, address) used by every generated PDF/Word document.

---

## 5. API surface

The 283 actions in `store.jsx` are the complete write surface. They are already named as intent-revealing operations, so most map directly to endpoints.

### 5.1 Mostly-CRUD (thin endpoints)

`addClient`, `updateClient`, `deleteClient`, `addLead`, `addContent`, `addInvoice`, `addTask`, `addEmployee`, `addBudget`, `addAccount`, `addJournalEntry`, `addDocument` … and their update/delete siblings across every domain.

### 5.2 Operations with real business logic — implement server-side

These must **not** be left as client-side state mutations. Each has rules, side effects, or authorization implications:

**Approval chains**
- `submitReportForApproval` → `approveReport` → `signReport` → `cosignReport` → `markReportSent`
  A report requires a Director/HOO signature **and** a Strategy Lead cosign before PDF export unlocks.
- `submitContractForApproval` → `approveGeneratedContract` / `rejectGeneratedContract`
- `approveReimbursement` / `rejectReimbursement` / `recommendReimbursement` — HOO recommends, Director approves. Approved reimbursements post into finance as expenses.
- `approveLeave` / `rejectLeave` — HOO-only for sick leave, with a required doctor's-note attachment.
- `approveReportRequest` / `rejectReportRequest` — client-requested KPIs joining their template.

**Cross-module side effects (transactional — wrap these)**
- `createContentTask` — creates a task *and* a linked content pipeline item, bidirectionally referenced.
- `moveContentStage` — advancing to Published auto-logs a `contentPublished` KPI entry and syncs the linked task's status.
- `convertRequestToTask` / `convertRequestToContent` — spawns linked records from a service request.
- `convertIncidentToTask`
- `generateFromTemplate` — recurring invoices.
- `spawnDueContentTemplates` — recurring content. **Move this to a scheduled job**; it currently runs opportunistically on view mount.
- `generatePayslipFromPayroll` — applies the versioned tax model.
- `recordPayment` — mutates invoice status and posts to the ledger.

**Computed, not stored**
These are derived in the prototype and should stay derived (a view or an RPC, not a column):
`computeHealthScoreV2` (client health from payment/communication/performance/ratings/journey adherence), `computeJourneyAdherence`, `computeClientKPIForecast`, `computeLeaveBalance` (Kenyan monthly accrual), `percentileFor` (anonymised cross-client benchmarking), SLA state on service requests, RAG status on tasks.

**Bulk operations** — `bulkReassignAM`, `bulkTag`, `bulkUpdateTasks`, `bulkDeleteTasks`, `bulkUpdateServiceRequests`, `bulkDeleteServiceRequests`, `addLeadsBulk`. Single transactional endpoints, not N calls.

**Realtime candidates** — `chatMessages`, `chatTyping`, `chatReadState`, notification counts. Supabase Realtime handles these; typing indicators should never touch the database.

### 5.3 Every write must audit

The prototype calls an `audit(...)` helper inside most mutating actions. On the backend this belongs in a trigger or a shared write wrapper, not in each endpoint — it is a compliance surface and must not depend on the caller remembering.

---

## 6. Authorization

### 6.1 Roles

Seven base roles in `BASE_ROLE_DEFS` (`jdos/store.jsx`):

| Key | Role |
|---|---|
| `owner` | Platform Owner (licensing/branding tier) |
| `md` | Director |
| `ops` | Head of Operations |
| `strategy` | Strategy Lead |
| `am-derrick`, `am-annabel`, `am-mitch` | Account Managers |

Plus client-portal roles, and **runtime-created roles**: `custom_roles`, `role_templates` (department-level, e.g. "Content Garage") and `role_overrides`. The role system is user-extensible at runtime — the backend cannot hardcode a role enum.

### 6.2 Permission flags

Per role: `modules` (array of accessible module ids), `landing`, `kind` (`staff` | `client`), plus booleans:

`ownOnly`, `canEditFinance`, `canEditTeam`, `canForecast`, `canViewRevenue`, `canManageReportTemplates`, `canApproveReimbursements`, `canRecommendReimbursements`, `canSubmitReimbursements`, `canApproveLeave`, `canApproveSickLeave`, `canManageHR`, `canManageAdmin`, `canSignReports`, `canCosignReports`, `canRecommend`, `canBrand`, `reimbursementLevel`

### 6.3 Sub-module permissions

There is a second, finer layer: a **feature registry** gating tabs and sections within a module (e.g. Renewal Pipeline inside Clients, individual Finance sections, Team tabs, Reporting tabs), checked via `hasFeature(role, module, feature)`. Editable in Admin. Model it as a `role_feature_flags` table.

### 6.4 Rules that must be enforced server-side

The client enforces these today for UX. The server must enforce them for real:

- **`ownOnly`** — Account Managers see only clients where they are the assigned AM, and only content/tasks/requests belonging to those clients.
- **`canViewRevenue`** — off by default for AMs and production staff. Client monthly fees and revenue figures must be **omitted from the API response**, not hidden in the UI.
- **`canForecast`** — financial forecasting is Director-only; the Head of Operations sees all other finance.
- **Client role** — a client sees only their own portal data: their content, approvals, reports, requests, ratings. This is the highest-risk boundary in the system.
- **Reimbursements** — anyone below Director may submit and view *their own* only.

Map each of these to an RLS policy and write a test per rule.

---

## 7. Frontend integration

### 7.1 The seam

`jdos/store.jsx` currently:
1. builds `defaultState` from `jdos/data.js` seed
2. hydrates from `localStorage` with a `SEED_VERSION` migration guard
3. exposes `{state, actions, role, ...}` via React context
4. writes the whole state object back to `localStorage` on every change

Replace steps 2 and 4. Keep 1 as a fallback/demo mode and keep the context shape **identical** — if `actions.addClient(...)` still resolves, no view file needs touching.

### 7.2 Recommended sequence

1. **Normalise the schema** and get seed data loading into Postgres.
2. **Auth** — real login replacing the demo role switcher; users carry roles.
3. **RLS policies** for §6.4, with a test per rule.
4. **Read path** — swap `state` hydration for queries. App becomes read-only-correct.
5. **Write path** — convert actions to API calls, domain by domain. Suggested order: Clients → Tasks → Content → Reporting → Finance → HR → Ops.
6. **Storage** — migrate attachments off base64.
7. **Business-logic endpoints** (§5.2) — approvals and cross-module side effects.
8. **Scheduled jobs** — recurring content/invoices, statutory due-date reminders, overdue-task notifications, contract/document expiry alerts.
9. **Realtime** — chat and notifications.
10. **Email** — the app promises overdue-task and reminder emails; nothing sends today.

Add optimistic updates at step 5 or the UI will feel slower than the prototype, which is instant.

### 7.3 Things the prototype fakes

Be aware these are UI-only today: email sending, PDF/Word generation (currently browser print + an HTML-as-`.doc` blob — consider server-side rendering for fidelity), any AI-generated suggestion text in reports and forecasting, and cross-client percentile benchmarking (computed over seed data).

---

## 8. Design tokens & theming

Do not hand-pick colours from screenshots. Everything derives from CSS custom properties in `jdos/styles.css`, driven at runtime by `jdos/theme.js`.

- **Brand:** `--brand` `#164E45` (teal), `--brand-2` `#B25A36` (terracotta)
- **Backgrounds:** five presets — stone (default), slate, porcelain, archive, graphite
- **Modes:** light + dark, both generated from the brand
- **Module accents:** derived from `--brand` via `color-mix()` in oklch against per-module hue anchors — never hardcoded
- **Type:** Newsreader (display), Figtree (body), JetBrains Mono (numeric/labels)
- **Terminology:** 11 configurable strings resolved through `jdT(key, fallback)` — "Client" can become "Matter", "Package" → "Plan", and role labels rename throughout

**This is a product feature.** A licensee rebrands by overriding the brand token block; module accents, dark mode and letterhead follow automatically. Preserve it — it is also the foundation of the multi-vertical ERP-builder direction.

---

## 9. Assets

- `assets/logo.png` — Jameela DigiFirm logo. Also uploadable at runtime via Admin → Company Settings (`logoDataUrl`), which overrides it and feeds every generated document's letterhead.
- Fonts load from Google Fonts. Self-host for production.
- No icon library — glyphs are Unicode characters.

---

## 10. Open questions for the client

1. Is Supabase acceptable, or is there an existing infrastructure preference?
2. Single-tenant (Jameela only) or multi-tenant from day one? This materially changes the schema — the ERP-builder direction implies multi-tenant eventually.
3. Which statutory rates need locking to a specific effective date on launch?
4. Does the client portal need its own auth flow and invitation process, or magic-link access?
5. Email provider for reminders and notifications?
6. Data-residency requirement for Kenyan health-adjacent client data?
