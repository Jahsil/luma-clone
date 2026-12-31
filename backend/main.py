from datetime import datetime, timezone
from pathlib import Path
import sqlite3
import secrets
import string
import hashlib
import hmac
import time
import json
import os
import urllib.parse
import urllib.request
import smtplib
from email.message import EmailMessage
from email.utils import formataddr
from io import BytesIO

import qrcode
from fastapi import FastAPI, Form, Header, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import RedirectResponse
from pydantic import BaseModel, EmailStr
from dotenv import load_dotenv

load_dotenv(Path(__file__).with_name(".env"))
load_dotenv(Path(__file__).resolve().parent.parent / ".env.local")

DB_PATH = Path(__file__).with_name("luma.db")
FRONTEND_URL = os.getenv("FRONTEND_URL", "http://localhost:3000").rstrip("/")
allowed_origins = {
    origin.strip().rstrip("/")
    for origin in os.getenv("CORS_ORIGINS", FRONTEND_URL).split(",")
    if origin.strip()
}
app = FastAPI(title="GW OSPO Luma API", version="1.0.0")
app.add_middleware(CORSMiddleware, allow_origins=sorted(allowed_origins), allow_credentials=True, allow_methods=["*"], allow_headers=["*"])

class AttendeeCreate(BaseModel):
    name: str
    email: EmailStr
    organization: str
    event_id: str = "open-source-summit"

class LoginRequest(BaseModel):
    email: EmailStr
    password: str

GOOGLE_CLIENT_ID = os.getenv("GOOGLE_CLIENT_ID") or os.getenv("NEXT_PUBLIC_GOOGLE_CLIENT_ID", "")
SMTP_HOST = os.getenv("SMTP_HOST", "")
SMTP_PORT = int(os.getenv("SMTP_PORT", "587"))
SMTP_USERNAME = os.getenv("SMTP_USERNAME", "")
SMTP_PASSWORD = os.getenv("SMTP_PASSWORD", "")
SMTP_FROM = os.getenv("SMTP_FROM", SMTP_USERNAME or "GW OSPO <noreply@gwu.edu>")
SMTP_TLS = os.getenv("SMTP_TLS", "true").lower() == "true"

def db() -> sqlite3.Connection:
    connection = sqlite3.connect(DB_PATH)
    connection.row_factory = sqlite3.Row
    return connection

def init_db() -> None:
    with db() as connection:
        connection.execute("""CREATE TABLE IF NOT EXISTS attendees (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, email TEXT NOT NULL, organization TEXT NOT NULL, event_id TEXT NOT NULL, code TEXT UNIQUE NOT NULL, status TEXT NOT NULL DEFAULT 'registered', registered_at TEXT NOT NULL, checked_in_at TEXT)""")
        connection.execute("""CREATE TABLE IF NOT EXISTS users (id INTEGER PRIMARY KEY AUTOINCREMENT, email TEXT UNIQUE NOT NULL, name TEXT NOT NULL, role TEXT NOT NULL, password_hash TEXT NOT NULL)""")
        connection.execute("""CREATE TABLE IF NOT EXISTS sessions (token TEXT PRIMARY KEY, user_id INTEGER NOT NULL, expires_at INTEGER NOT NULL)""")
        columns = {row[1] for row in connection.execute("PRAGMA table_info(users)").fetchall()}
        if "google_sub" not in columns:
            connection.execute("ALTER TABLE users ADD COLUMN google_sub TEXT")
        if not connection.execute("SELECT id FROM users WHERE email = ?", ("staff@gwu.edu",)).fetchone():
            connection.execute("INSERT INTO users (email, name, role, password_hash) VALUES (?, ?, ?, ?)", ("staff@gwu.edu", "Alex Morgan", "Event staff", password_hash("gwuospo2025")))

def password_hash(password: str) -> str:
    return hashlib.sha256(password.encode("utf-8")).hexdigest()

def current_user(authorization: str | None) -> sqlite3.Row:
    if not authorization or not authorization.lower().startswith("bearer "):
        raise HTTPException(status_code=401, detail="Authentication required")
    token = authorization.split(" ", 1)[1].strip()
    with db() as connection:
        row = connection.execute("SELECT users.* FROM sessions JOIN users ON users.id = sessions.user_id WHERE sessions.token = ? AND sessions.expires_at > ?", (token, int(time.time()))).fetchone()
    if not row:
        raise HTTPException(status_code=401, detail="Session expired")
    return row

def code() -> str:
    alphabet = string.ascii_uppercase + string.digits
    return "GW-OSPO-" + "".join(secrets.choice(alphabet) for _ in range(6))

def serialize(row: sqlite3.Row) -> dict:
    item = dict(row)
    event_id = item.pop("event_id")
    item["event"] = event_name(event_id)
    return item

def event_name(event_id: str) -> str:
    return {"open-source-summit": "Open Source Summit", "oscon-2027": "OSCON 2027"}.get(event_id, event_id)

def send_registration_email(attendee: dict) -> bool:
    if not SMTP_HOST:
        return False
    event = event_name(attendee["event"])
    qr = qrcode.QRCode(version=3, box_size=8, border=4)
    qr.add_data(attendee["code"])
    qr.make(fit=True)
    image = BytesIO()
    qr.make_image(fill_color="#17243c", back_color="white").save(image, format="PNG")
    message = EmailMessage()
    message["Subject"] = f"Your {event} registration and QR pass"
    message["From"] = SMTP_FROM
    message["To"] = attendee["email"]
    message.set_content(f"You are registered for {event}. Your pass code is {attendee['code']}. Bring the attached QR pass to check-in.")
    message.add_alternative(f"<h2>You&apos;re registered for {event}</h2><p>Hi {attendee['name']},</p><p>Bring the attached QR pass to the check-in desk.</p><p><strong>Pass code:</strong> {attendee['code']}</p>", subtype="html")
    message.add_attachment(image.getvalue(), maintype="image", subtype="png", filename=f"{attendee['code']}.png")
    try:
        with smtplib.SMTP(SMTP_HOST, SMTP_PORT, timeout=10) as server:
            if SMTP_TLS:
                server.starttls()
            if SMTP_USERNAME:
                server.login(SMTP_USERNAME, SMTP_PASSWORD)
            server.send_message(message)
        return True
    except Exception:
        return False

@app.on_event("startup")
def startup() -> None:
    init_db()

@app.get("/api/health")
def health() -> dict[str, str]:
    return {"status": "ok"}

@app.post("/api/auth/login")
def login(payload: LoginRequest) -> dict:
    with db() as connection:
        user = connection.execute("SELECT * FROM users WHERE lower(email) = lower(?)", (str(payload.email),)).fetchone()
    if not user or not hmac.compare_digest(user["password_hash"], password_hash(payload.password)):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    token = secrets.token_urlsafe(32)
    with db() as connection:
        connection.execute("INSERT INTO sessions (token, user_id, expires_at) VALUES (?, ?, ?)", (token, user["id"], int(time.time()) + 60 * 60 * 12))
    return {"token": token, "user": {"name": user["name"], "email": user["email"], "role": user["role"]}}

@app.post("/api/auth/google/callback")
def google_callback(credential: str = Form(...)) -> RedirectResponse:
    if not GOOGLE_CLIENT_ID:
        return RedirectResponse(f"{FRONTEND_URL}?auth_error=Google%20sign-in%20is%20not%20configured")
    try:
        request = urllib.request.Request(f"https://oauth2.googleapis.com/tokeninfo?id_token={urllib.parse.quote(credential)}")
        with urllib.request.urlopen(request, timeout=8) as response:
            claims = json.loads(response.read().decode("utf-8"))
    except Exception:
        return RedirectResponse(f"{FRONTEND_URL}?auth_error=Google%20could%20not%20verify%20this%20sign-in")
    audience_matches = str(claims.get("aud", "")).strip() == GOOGLE_CLIENT_ID.strip()
    email_is_verified = claims.get("email_verified") is True or str(claims.get("email_verified", "")).lower() == "true"
    if not audience_matches or not email_is_verified:
        return RedirectResponse(f"{FRONTEND_URL}?auth_error=Google%20account%20verification%20failed")
    email = str(claims.get("email", "")).lower()
    name = claims.get("name") or email.split("@", 1)[0]
    with db() as connection:
        user = connection.execute("SELECT * FROM users WHERE lower(email) = lower(?)", (email,)).fetchone()
        if user:
            connection.execute("UPDATE users SET name = ?, google_sub = ? WHERE id = ?", (name, claims.get("sub", ""), user["id"]))
            user_id = user["id"]
        else:
            cursor = connection.execute("INSERT INTO users (email, name, role, password_hash, google_sub) VALUES (?, ?, ?, ?, ?)", (email, name, "Event staff", "", claims.get("sub", "")))
            user_id = cursor.lastrowid
        token = secrets.token_urlsafe(32)
        connection.execute("INSERT INTO sessions (token, user_id, expires_at) VALUES (?, ?, ?)", (token, user_id, int(time.time()) + 60 * 60 * 12))
    return RedirectResponse(f"{FRONTEND_URL}#auth_token={urllib.parse.quote(token)}")

@app.get("/api/auth/google/callback")
def google_callback_fallback() -> RedirectResponse:
    return RedirectResponse(f"{FRONTEND_URL}?auth_error=Please%20start%20Google%20sign-in%20from%20the%20app")

@app.get("/api/auth/me")
def me(authorization: str | None = Header(default=None)) -> dict:
    user = current_user(authorization)
    return {"name": user["name"], "email": user["email"], "role": user["role"]}

@app.post("/api/auth/logout")
def logout(authorization: str | None = Header(default=None)) -> dict[str, str]:
    if authorization and authorization.lower().startswith("bearer "):
        with db() as connection:
            connection.execute("DELETE FROM sessions WHERE token = ?", (authorization.split(" ", 1)[1].strip(),))
    return {"status": "ok"}

@app.get("/api/attendees")
def list_attendees(event_id: str = "open-source-summit", authorization: str | None = Header(default=None)) -> list[dict]:
    current_user(authorization)
    with db() as connection:
        if event_id == "all":
            rows = connection.execute("SELECT * FROM attendees ORDER BY registered_at DESC").fetchall()
        else:
            rows = connection.execute("SELECT * FROM attendees WHERE event_id = ? ORDER BY registered_at DESC", (event_id,)).fetchall()
    return [serialize(row) for row in rows]

@app.post("/api/public/registrations", status_code=201)
def public_registration(payload: AttendeeCreate) -> dict:
    if payload.event_id != "oscon-2027":
        raise HTTPException(status_code=400, detail="This registration form is for OSCON 2027")
    now = datetime.now(timezone.utc).isoformat()
    with db() as connection:
        existing = connection.execute("SELECT id FROM attendees WHERE email = ? AND event_id = ?", (str(payload.email).lower(), payload.event_id)).fetchone()
        if existing:
            raise HTTPException(status_code=409, detail="This email is already registered for OSCON 2027")
        attendee_code = code()
        cursor = connection.execute("INSERT INTO attendees (name, email, organization, event_id, code, registered_at) VALUES (?, ?, ?, ?, ?, ?)", (payload.name.strip(), str(payload.email).lower(), payload.organization.strip(), payload.event_id, attendee_code, now))
        attendee = serialize(connection.execute("SELECT * FROM attendees WHERE id = ?", (cursor.lastrowid,)).fetchone())
    attendee["email_sent"] = send_registration_email(attendee)
    return attendee

@app.post("/api/attendees", status_code=201)
def create_attendee(payload: AttendeeCreate, authorization: str | None = Header(default=None)) -> dict:
    current_user(authorization)
    now = datetime.now(timezone.utc).isoformat()
    with db() as connection:
        existing = connection.execute("SELECT id FROM attendees WHERE email = ? AND event_id = ?", (payload.email, payload.event_id)).fetchone()
        if existing:
            raise HTTPException(status_code=409, detail="This email is already registered for the event")
        attendee_code = code()
        cursor = connection.execute("INSERT INTO attendees (name, email, organization, event_id, code, registered_at) VALUES (?, ?, ?, ?, ?, ?)", (payload.name.strip(), str(payload.email).lower(), payload.organization.strip(), payload.event_id, attendee_code, now))
        attendee = serialize(connection.execute("SELECT * FROM attendees WHERE id = ?", (cursor.lastrowid,)).fetchone())
    attendee["email_sent"] = send_registration_email(attendee)
    return attendee

@app.post("/api/check-in/{attendee_code}")
def check_in(attendee_code: str, authorization: str | None = Header(default=None)) -> dict:
    current_user(authorization)
    with db() as connection:
        row = connection.execute("SELECT * FROM attendees WHERE lower(code) = lower(?)", (attendee_code.strip(),)).fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="Pass not found")
        if row["status"] == "checked-in":
            raise HTTPException(status_code=409, detail="Attendee is already checked in")
        connection.execute("UPDATE attendees SET status = 'checked-in', checked_in_at = ? WHERE id = ?", (datetime.now(timezone.utc).isoformat(), row["id"]))
        return serialize(connection.execute("SELECT * FROM attendees WHERE id = ?", (row["id"],)).fetchone())
