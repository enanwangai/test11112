# START HERE — JD OS Backend Runbook (Python)

Everything in this bundle in the order you actually touch it.

**Stack:** FastAPI + MySQL, frontend stays on SiteGround.
**Why Python:** the AI features — see `BUILD-STEPS.md` §6.

---

## Before anything: two decisions

### 1. Where does the API live?

Python needs a persistent process, which shared hosting isn't built for. So the frontend and API split:

```
yourdomain.com        → SiteGround (unchanged, static, no build step)
api.yourdomain.com    → Railway or Render (~$5–10/mo) + managed MySQL
```

A platform rather than a VPS, because a VPS is cheaper on paper and more expensive in reality: patching, SSL renewal, process supervision, backups, and a 2am outage that's entirely yours. You have no dedicated developer — don't buy a server to babysit.

Reasoning and the two costs (CORS, and the database moving off SiteGround) are in `BUILD-STEPS.md` §2.

### 2. Will JD OS ever host more than one company?

If the multi-vertical ERP builder is real, say yes. It costs one import step now (`db/03-optional-tenant.sql`) and one `WHERE` clause in code. Changing your mind later means migrating 63 tables with live company data in them. Everything defaults to `'jameela'`, so saying yes and ignoring it for two years is free.

**Recommendation: yes.**

---

## Stage 1 — Database (30 minutes, no coding)

1. Create the project on Railway or Render, add a **managed MySQL** database. Copy the `DATABASE_URL` it gives you.
2. Import `db/01-schema.sql` — via the platform's SQL console, or `mysql -h … < db/01-schema.sql`.
3. *(Only if you said yes to tenancy)* Import `db/03-optional-tenant.sql`. **Must come before the seed.**
4. Import `db/02-seed.sql`.
5. Spot-check: `clients` = 8 rows, `content` = 9, `employees` = 10, `settings` = 18.

The SQL is plain MySQL and imports anywhere — including phpMyAdmin if you'd rather stage it on SiteGround first and move it later.

---

## Stage 2 — Frontend and your login (30 minutes, no coding)

6. **SiteGround File Manager** → upload into `public_html/`: `JD OS.html`, the `jdos/` folder, the `assets/` folder.
7. Rename `JD OS.html` → **`index.html`**. Do it now; the space in the filename causes problems later.
8. **Site Tools → Security → SSL** — install the free certificate and force HTTPS. Sessions over plain HTTP aren't secure.
9. Create your admin account:
   ```
   pip install pymysql "passlib[bcrypt]"
   # set DATABASE_URL and ADMIN_PASSWORD, then:
   python db/03-first-user.py
   ```
   Run it locally against the database. It prints SUCCESS once, refuses to run twice, and flags the account to change its password at first login.

The frontend now loads in a browser and a real Director account exists. Nothing is wired together yet — that's Stage 3.

---

## Stage 3 — The build (Claude Code)

10. Install Claude Code. Put this whole bundle in a folder, `cd` into it.

11. **First prompt — make it argue before it writes.** Use the prompt supplied with this pack (or in the chat where you received it). It ends by asking Claude to restate the job, flag anything wrong, and list what it needs. If it has misread the architecture you find out for a few hundred tokens instead of after ten files.

12. Work through **`BUILD-STEPS.md` §7**, one numbered step per prompt. Not several at once — you'd get more code than you can review, and reviewing is how the security gaps get caught.

13. **Deploy at step 1, not at the end.** Get a bare `/health` endpoint live before writing anything else. Deployment problems are far easier to diagnose against 10 lines than 2,000.

14. After every step that touches data:

   > Show me only the permission checks you added in this step, and which of the five rules in BUILD-STEPS.md §5 each one enforces.

15. **Do not skip step 5** (the permission tests). It's the one step whose absence you cannot see by looking at the screen.

---

## The one thing that must not be got wrong

Permissions currently live in the browser. An Account Manager doesn't see other clients' revenue because the interface declines to draw it — **but the numbers are in the page**, readable by anyone who opens developer tools.

Harmless in a prototype. A salary-grade leak the moment real staff log in.

Python gives you a better fix than most languages: define two Pydantic response models, one containing revenue and one that structurally cannot, and pick by role. A future endpoint that forgets to redact still can't leak, because the serializer drops the field. The mistake becomes impossible rather than merely discouraged. `BUILD-STEPS.md` §5 has the code.

---

## What's in this bundle

| Path | What it is |
|---|---|
| `START-HERE.md` | This file |
| `BUILD-STEPS.md` | Hosting decision, stack, security pattern, AI features, 11-step build order |
| `README.md` | Full spec: schema reasoning, all 283 actions, roles and permissions, design tokens |
| `db/01-schema.sql` | 65 tables, structure only |
| `db/02-seed.sql` | All demo data |
| `db/03-optional-tenant.sql` | Adds `tenantId` to 63 tables (optional, before seed) |
| `db/03-first-user.py` | Creates your first login. Run once |
| `JD OS.html` + `jdos/` | The finished frontend — behavioural spec and the actual product |
| `JD OS Documentation.html` | Module-by-module functional docs, per-role capabilities |

The two main SQL files were **generated from `jdos/data.js`**, not hand-written, so columns cannot drift from what the app expects.

---

## Sequence at a glance

```
Decide API host + tenancy
     ↓
01-schema.sql  →  [03-optional-tenant.sql]  →  02-seed.sql
     ↓
Upload frontend to SiteGround · rename index.html · enable SSL
     ↓
python db/03-first-user.py   (once)
     ↓
Claude Code: read the docs, then BUILD-STEPS.md §7 steps 1–11
     ↓
Deploy /health at step 1 · guard.py before any route reads data
     ↓
Five permission tests before you ship · AI features last
```
