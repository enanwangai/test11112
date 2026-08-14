# JD OS — Build Guide (Python)

**Read this before `README.md`.** It supersedes the README's stack section (§3), which assumed a cloud Postgres platform. You're building in **Python**, and that changes the hosting shape — read §2 carefully, because it's the only part of this decision that costs you anything.

---

## 1. Claude Code or Claude chat?

**Claude Code**, and for a specific reason: `jdos/store.jsx` is ~1,300 lines and is the actual specification. In a chat you'd paste it repeatedly, which is the single largest token cost in the project, incurred dozens of times. Claude Code reads it off disk and writes files directly, so you're not paying to shuttle your own code back and forth.

It also removes the step where mistakes actually happen — you saving snippets by hand and hoping nothing got truncated.

The cost is an afternoon of terminal discomfort. You don't need to code; you need to open a terminal and paste a folder path.

---

## 2. The hosting decision — read this first

Here's the honest trade-off you accepted by choosing Python.

**PHP would have run on SiteGround with zero setup** — upload a file, visit the URL, done. Python doesn't work that way on shared hosting. It needs a persistent process, and shared hosting is built to run short-lived scripts. SiteGround technically supports Python apps on some plans, but it's fragile in a way PHP isn't.

So Python means the API lives somewhere else. That's fine — it just needs deciding once.

### Recommended: split hosting

```
yourdomain.com          → SiteGround (unchanged)
                          Static frontend. No build step, no process.
                          Upload via File Manager exactly as before.

api.yourdomain.com      → Railway or Render (~$5–10/mo)
                          FastAPI app + managed MySQL.
                          Deploys from git. SSL, restarts and process
                          supervision handled for you.
```

**Why a platform rather than a VPS:** a VPS is cheaper on paper and more expensive in reality — OS patching, SSL renewal, process supervision, backups, and a 2am outage that is entirely your problem. Railway and Render do all of that. You have no dedicated developer; don't buy yourself a server to babysit.

**Two things this costs you:**

1. **CORS.** Frontend and API on different subdomains means the API must explicitly allow requests from `yourdomain.com`. One config line, but it's the classic first-day blocker — if the app loads and every request fails silently, this is why.
2. **The database moves.** Your MySQL goes to the API's platform rather than SiteGround. Same import, different tool. You *can* keep MySQL on SiteGround and connect remotely, but every single query then crosses the public internet — noticeably slower and needlessly exposed. Co-locate the database with the API.

**If you'd rather keep everything on SiteGround:** the honest answer is to build in PHP. That's not a criticism of Python — it's that fighting shared hosting for a month is worse than either option.

---

## 3. Stack

| Layer | Choice | Why |
|---|---|---|
| Framework | **FastAPI** | Auto-generates interactive API docs at `/docs`, which matters when you're not a developer — you can click every endpoint and see what it returns. Async, well-typed, minimal ceremony. |
| Database access | **SQLAlchemy Core** (not the ORM) | Your 65 tables already exist. The ORM wants to own the schema through migrations; Core just runs safe parameterised SQL against tables as they are. Skipping the ORM avoids defining 65 model classes for no benefit. |
| Driver | **PyMySQL** | Pure Python, no compilation, works everywhere. |
| Validation | **Pydantic** | This is doing real security work — see §5. |
| Auth | **python-jose** + **passlib[bcrypt]** | JWT sessions, proper password hashing. |
| AI | **anthropic** | §6. |
| Python | **3.11+** | |

**Do not add Django.** It's excellent, but its value is the ORM, admin and migrations — and you already have a schema and an entire finished frontend. You'd be paying for machinery you'd have to work around.

### Project layout

```
api/
  main.py                 FastAPI app, CORS, router registration
  config.py               env vars — never hardcode credentials
  db.py                   engine + connection dependency
  auth.py                 login, JWT, password hashing
  guard.py                ALL permission logic. One file. (§5)
  audit.py                append-only logging
  schemas/                Pydantic models — including the redacted variants
  routes/                 clients.py, tasks.py, content.py, finance.py, hr.py…
  ai/                     suggestions.py, forecasting.py, lead_triage.py (§6)
  tests/                  test_permissions.py ← the ones that matter
requirements.txt
```

### One naming rule that will save you a day

The database columns are deliberately `camelCase` (`clientId`, `dueDate`, `monthlyFee`) to match the frontend's field names exactly. **Do not convert them to `snake_case` in API responses.** Python convention says snake_case; the finished frontend says otherwise, and the frontend is not being rewritten. Return rows as they come out of the database.

Use snake_case for your own Python variables and function names. Just don't touch the JSON keys.

---

## 4. Database — already built

Three files in `db/`:

| File | Purpose |
|---|---|
| `01-schema.sql` | 65 tables, structure only |
| `02-seed.sql` | All demo data as INSERTs |
| `03-optional-tenant.sql` | Adds `tenantId` to 63 tables — run **between** the two above, or not at all |

Both main files were **generated from `jdos/data.js`**, not hand-written, so columns cannot drift from what the app expects. They're plain MySQL and import anywhere — Railway, Render, PlanetScale or phpMyAdmin.

### Design decisions worth knowing

- **IDs stay text** (`"eyecare"`, `"tsk1"`). All the seed cross-references keep working. Renumbering to integers would be a week of avoidable bugs.
- **Nested leaf data stays JSON** — a content item's checklist, a lead's activity log, a task's subtasks. Fully normalising these would roughly double the table count for data you only read alongside its parent. Things you filter, sort or join on are real indexed columns.
- **`auditLog` is append-only.** Grant the app's database user `INSERT` and `SELECT` on it and nothing more. Then a bug cannot rewrite history.
- **`payrollTaxModelVersions` is versioned deliberately.** PAYE, SHA, NSSF and the housing levy change. A payslip must reproduce with the rates in force when issued. Never `UPDATE` — insert a new row with a new `effectiveFrom`.
- **No base64 in the database.** The prototype stores uploads as data-URL strings. The `attachments` table holds metadata and a path; files go to object storage or a disk volume, never inside the web root.

---

## 5. Security — the part that must be right

Everything else is recoverable. This isn't.

Permissions currently live in the browser. An Account Manager doesn't see other clients' revenue because the interface declines to draw it — **but the numbers are in the page**, readable by anyone who opens developer tools. Harmless in a prototype. A salary-grade leak the moment real staff log in.

### Python gives you a genuinely better answer than PHP here

In PHP you'd `unset()` restricted fields and hope every endpoint remembers. In Python, **make the type system enforce it.** Define two response models — one that contains revenue and one that structurally cannot:

```python
# schemas/clients.py

class ClientBase(BaseModel):
    id: str
    name: str
    package: str
    health: str
    am: str
    renewal: date | None

class ClientFull(ClientBase):
    value: Decimal | None          # annual value
    monthlyFee: Decimal | None     # camelCase on purpose — frontend contract

class ClientRestricted(ClientBase):
    pass                            # revenue fields cannot appear. Not hidden — absent.
```

```python
# routes/clients.py

@router.get("/clients")
def list_clients(me: User = Depends(current_user), db=Depends(get_db)):
    rows = guard.scoped_clients(db, me)
    model = ClientFull if me.can_view_revenue else ClientRestricted
    return [model(**row) for row in rows]
```

If a future endpoint forgets to redact, the serializer drops the field anyway. The mistake becomes impossible rather than merely discouraged. This is the single best reason to have chosen Python.

### One file owns the rules

```python
# api/guard.py — the ONLY file containing role logic.
# No route file writes its own SELECT.

def scoped_clients(db, me: User) -> list[dict]:
    if me.own_only:                                  # Account Manager
        q = text("SELECT * FROM clients WHERE am = :who")
        rows = db.execute(q, {"who": me.person_name})
    else:
        rows = db.execute(text("SELECT * FROM clients"))
    return [dict(r) for r in rows.mappings()]
```

Role comes from the **verified JWT**, never from the request body. A client that can send its own `roleKey` has no security at all.

### The five rules that must be server-side

1. **`ownOnly`** — an AM sees only clients where `am` matches their own name, and only the content, tasks and requests belonging to those clients.
2. **`canViewRevenue`** — off by default for AMs and production staff. Use `ClientRestricted`.
3. **`canForecast`** — Director only. The Head of Operations sees all other finance but not forecasting.
4. **Client portal** — a client sees only their own content, reports, approvals and requests. Highest-risk boundary in the system; a leak here is between two paying customers.
5. **Reimbursements** — below Director, submit and view **own only**.

### Prove it

`tests/test_permissions.py`, one test per rule. Log in as the restricted role, call the endpoint, assert the forbidden key is **not in the response JSON**. Not hidden. Absent.

```python
def test_am_cannot_see_revenue(client, login_as):
    token = login_as("am-derrick")
    r = client.get("/clients", headers={"Authorization": f"Bearer {token}"})
    assert all("monthlyFee" not in c for c in r.json())
    assert all("value" not in c for c in r.json())
```

Skip this and you'll believe it works because the UI looks right — which is exactly the bug.

---

## 6. AI features — the reason you chose Python

The prototype **displays** AI output but generates none. Four features are designed and empty. Build them in `api/ai/`, each as a normal endpoint the frontend calls.

### 6.1 Report suggestions
`POST /ai/report-suggestions` — given a client's KPI entries for a month plus their package's expected trajectory, return 3–5 specific observations and recommended actions. Currently a placeholder in the monthly report, sitting beside the human commentary.

The prompt needs the client's package tier and what that tier is *supposed* to achieve (Mwanga = awareness, Momentum = leads, Scale = bookings, Signature = authority) — otherwise the output is generic. That mapping is in `settings.packageJourneys`.

### 6.2 Financial forecast narrative
`POST /ai/forecast-commentary` — the rolling 12-month projection and saved scenarios exist and compute correctly. This turns the numbers into a paragraph a Director can act on: what's driving the trend, what breaks it, which scenario is riskiest.

### 6.3 Lead triage
`POST /ai/triage-leads` — the Pipeline module lets you upload a list of prospects. This classifies each into a package tier and suggests a stage, so a 200-row spreadsheet arrives pre-sorted. The highest-value AI feature in the system, because it does something a person would otherwise spend a day on.

### 6.4 Ask JD OS
`POST /ai/ask` — natural-language questions over the user's own data ("which clients are at renewal risk this quarter?"). Was removed from the prototype for being a stub; worth rebuilding properly.

### Rules for all of it

- **Permission-scope the input.** An AI endpoint that reads data the caller can't see, then summarises it back to them, is a data leak with extra steps. Pass AI helpers the output of `guard.py`, never a raw query.
- **Never send more than the question needs.** Aggregate KPI values, not client contact details.
- **Cache by input hash.** Monthly report suggestions don't change between page loads; without caching you'll pay for identical calls all day.
- **Always degrade gracefully.** If the AI call fails or times out, the report must still render. Never let a suggestion block a deliverable.
- **Log every call** to `auditLog` with the actor, feature and token count. You want cost attribution before the bill, not after.
- **Label AI output in the UI.** Client-facing reports that mix machine suggestions with human commentary must say which is which.

---

## 7. Build order

One step per prompt. Don't ask for several at once — you'll get more code than you can review, and reviewing is how the security gaps get caught.

1. **Skeleton.** `main.py`, `config.py` (env vars), `db.py`, CORS allowing your SiteGround domain, one `/health` endpoint. Deploy it and load it in a browser before writing anything else — deployment problems are much easier to diagnose against 10 lines than 2,000.
2. **Auth.** Login, JWT issue/verify, bcrypt hashing, lockout after repeated failures. `current_user` as a FastAPI dependency.
3. **`guard.py` + the restricted Pydantic models.** Before any route reads data. Build the fence before letting anything into the field.
4. **Read path, domain by domain:** Clients → Tasks → Content → Reporting → Finance → HR → Ops. After each, point the frontend at it and confirm the screen looks identical.
5. **`tests/test_permissions.py`** — all five rules. Do not defer this.
6. **Write path**, same order. Convert the `actions` in `store.jsx` to `fetch` calls. Add optimistic updates or the app will feel slower than the prototype, which is instant.
7. **File uploads.** Replace base64 with real uploads. Validate MIME and size, random filenames, and serve through a permission-checking endpoint — never a public URL.
8. **Business logic endpoints** — the approval chains and cross-module side effects in `README.md` §5.2. Wrap multi-table ones in transactions: `createContentTask` writing a task but not its content item leaves orphaned data.
9. **Scheduled jobs.** Recurring invoices, recurring content, overdue-task reminders, contract and document expiry, statutory due dates. Platform cron, or APScheduler in-process.
10. **Email.** The app promises reminder emails and sends nothing.
11. **AI features** (§6), in the order listed there. Last on purpose — they're the most fun and the least load-bearing.

### Ask this after every data-touching step

> Show me only the permission checks you added in this step, and which of the five rules in BUILD-STEPS.md §5 each one enforces.

It keeps the part that matters visible instead of buried in a diff you'll skim.

---

## 8. Deployment

**Frontend (SiteGround, unchanged):** upload `JD OS.html` + `jdos/` + `assets/` to `public_html/`. Rename to `index.html` — the space in the filename causes problems. Enable free SSL and force HTTPS.

**API (Railway or Render):** connect the repo, add a managed MySQL database, import the three SQL files, set environment variables (`DATABASE_URL`, `JWT_SECRET`, `ANTHROPIC_API_KEY`, `ALLOWED_ORIGINS`), point `api.yourdomain.com` at it via a CNAME.

**Never commit** `.env`, credentials or API keys. Add `.env` to `.gitignore` before the first commit, not after.

---

## 9. Two things to decide before you start

**Single-tenant or multi-tenant?** Right now this is Jameela's ERP. If the multi-vertical ERP builder is real, every table eventually needs a `tenantId`. Adding it now costs a column and a `WHERE` clause; adding it after two years of live data is a migration project. Run `db/03-optional-tenant.sql` and default everything to `'jameela'` — then ignore it until you need it.

**Which statutory rates are in force on launch day?** Pin them to an explicit `effectiveFrom` on the first `payrollTaxModelVersions` row rather than inheriting whatever the seed happens to say.
