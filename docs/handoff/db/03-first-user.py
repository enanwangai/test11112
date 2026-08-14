#!/usr/bin/env python3
"""
JD OS — create the first login account
───────────────────────────────────────────────────────────────────
The users table ships EMPTY on purpose: a password hash must be
generated in code, never pasted into a .sql file and never committed.

Run this ONCE, locally, against your database. Then delete it.

    pip install pymysql "passlib[bcrypt]"
    python 03-first-user.py

Reads connection details from the environment if present, otherwise
falls back to the CONFIG block below.
"""

import os
import secrets
import sys
from urllib.parse import urlparse

# ── CONFIG (or set DATABASE_URL instead) ───────────────────────────
DB_HOST = os.getenv("DB_HOST", "localhost")
DB_PORT = int(os.getenv("DB_PORT", "3306"))
DB_NAME = os.getenv("DB_NAME", "")
DB_USER = os.getenv("DB_USER", "")
DB_PASS = os.getenv("DB_PASS", "")

ADMIN_EMAIL = os.getenv("ADMIN_EMAIL", "director@jameeladigifirm.co.ke")
ADMIN_NAME = os.getenv("ADMIN_NAME", "Director")
ADMIN_PASSWORD = os.getenv("ADMIN_PASSWORD", "")  # 12+ characters
ADMIN_ROLE = os.getenv("ADMIN_ROLE", "md")        # 'md' = Director, 'owner' = Platform Owner
ADMIN_PERSON = os.getenv("ADMIN_PERSON", "Director")  # must match the roster name used in tasks/chat
# ───────────────────────────────────────────────────────────────────

# A single DATABASE_URL (what Railway/Render give you) overrides the above.
if os.getenv("DATABASE_URL"):
    u = urlparse(os.environ["DATABASE_URL"])
    DB_HOST, DB_PORT = u.hostname, u.port or 3306
    DB_USER, DB_PASS = u.username, u.password
    DB_NAME = (u.path or "").lstrip("/")

try:
    import pymysql
    from passlib.hash import bcrypt
except ImportError:
    sys.exit('STOPPED: run  pip install pymysql "passlib[bcrypt]"  first.')

if not DB_NAME:
    sys.exit("STOPPED: set DB_NAME (or DATABASE_URL) first.")
if len(ADMIN_PASSWORD) < 12:
    sys.exit("STOPPED: set ADMIN_PASSWORD to at least 12 characters first.")

try:
    conn = pymysql.connect(
        host=DB_HOST, port=DB_PORT, user=DB_USER,
        password=DB_PASS, database=DB_NAME, charset="utf8mb4",
    )
except Exception as e:
    sys.exit(
        f"FAILED to connect: {e}\n\n"
        "Likely causes: wrong credentials, or 01-schema.sql was not imported yet."
    )

with conn:
    with conn.cursor() as cur:
        cur.execute("SELECT COUNT(*) FROM users WHERE email = %s", (ADMIN_EMAIL,))
        if cur.fetchone()[0] > 0:
            sys.exit(
                "ALREADY EXISTS: a user with that email is in the database.\n"
                "Nothing changed."
            )

        cur.execute(
            """INSERT INTO users
               (id, email, passwordHash, name, roleKey, personName, active, mustChangePassword)
               VALUES (%s, %s, %s, %s, %s, %s, 1, 1)""",
            (
                "u-" + secrets.token_hex(5),
                ADMIN_EMAIL,
                bcrypt.hash(ADMIN_PASSWORD),
                ADMIN_NAME,
                ADMIN_ROLE,
                ADMIN_PERSON,
            ),
        )
        cur.execute(
            "INSERT INTO auditLog (actorLabel, action, detail) VALUES (%s, %s, %s)",
            (ADMIN_NAME, "First admin account created", f"{ADMIN_EMAIL} as {ADMIN_ROLE}"),
        )
    conn.commit()

print("SUCCESS\n")
print(f"Account : {ADMIN_EMAIL}")
print(f"Role    : {ADMIN_ROLE}\n")
print("This account is flagged mustChangePassword — change it at first login.")
print("Now delete this file, or at minimum clear ADMIN_PASSWORD from it.")
