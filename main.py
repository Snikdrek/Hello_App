"""
Hello World app with signup / login.

Backend  = FastAPI (this file)
Frontend = static/index.html (served by this same app)
Database = SQLite (a single file, users.db)
"""

import hashlib
import os
import secrets
import sqlite3
import time
from pathlib import Path

import jwt  # PyJWT
from fastapi import Depends, FastAPI, HTTPException
from fastapi.responses import FileResponse
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from pydantic import BaseModel, Field

BASE_DIR = Path(__file__).parent
DB_PATH = os.environ.get("DB_PATH", str(BASE_DIR / "users.db"))
# On the hosting site, set SECRET_KEY to a long random value.
SECRET_KEY = os.environ.get("SECRET_KEY", "dev-only-secret-change-me")
TOKEN_HOURS = 24

app = FastAPI(title="Hello App")
bearer = HTTPBearer(auto_error=False)


# ---------- database ----------
def db():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


with db() as conn:
    conn.execute(
        """CREATE TABLE IF NOT EXISTS users (
               id INTEGER PRIMARY KEY AUTOINCREMENT,
               username TEXT UNIQUE NOT NULL,
               password_hash TEXT NOT NULL,
               salt TEXT NOT NULL,
               created_at INTEGER NOT NULL
           )"""
    )


# ---------- password helpers (never store plain passwords) ----------
def hash_password(password: str, salt: str) -> str:
    return hashlib.pbkdf2_hmac("sha256", password.encode(), salt.encode(), 200_000).hex()


# ---------- token helpers ----------
def make_token(username: str) -> str:
    payload = {"sub": username, "exp": int(time.time()) + TOKEN_HOURS * 3600}
    return jwt.encode(payload, SECRET_KEY, algorithm="HS256")


def current_user(creds: HTTPAuthorizationCredentials = Depends(bearer)) -> str:
    if creds is None:
        raise HTTPException(401, "Not logged in")
    try:
        return jwt.decode(creds.credentials, SECRET_KEY, algorithms=["HS256"])["sub"]
    except jwt.PyJWTError:
        raise HTTPException(401, "Invalid or expired token")


# ---------- request shapes ----------
class Credentials(BaseModel):
    username: str = Field(min_length=3, max_length=30)
    password: str = Field(min_length=6, max_length=100)


# ---------- API ----------
@app.get("/health")
def health():
    return {"status": "ok"}


@app.post("/api/signup", status_code=201)
def signup(body: Credentials):
    salt = secrets.token_hex(16)
    try:
        with db() as conn:
            conn.execute(
                "INSERT INTO users (username, password_hash, salt, created_at) VALUES (?, ?, ?, ?)",
                (body.username, hash_password(body.password, salt), salt, int(time.time())),
            )
    except sqlite3.IntegrityError:
        raise HTTPException(409, "Username already taken")
    return {"token": make_token(body.username), "username": body.username}


@app.post("/api/login")
def login(body: Credentials):
    with db() as conn:
        row = conn.execute("SELECT * FROM users WHERE username = ?", (body.username,)).fetchone()
    if row is None or not secrets.compare_digest(
        row["password_hash"], hash_password(body.password, row["salt"])
    ):
        raise HTTPException(401, "Wrong username or password")
    return {"token": make_token(body.username), "username": body.username}


@app.get("/api/hello")
def hello(username: str = Depends(current_user)):
    return {"message": f"Hello, {username}! You are logged in."}


# ---------- frontend ----------
@app.get("/")
def home():
    return FileResponse(BASE_DIR / "static" / "index.html")
