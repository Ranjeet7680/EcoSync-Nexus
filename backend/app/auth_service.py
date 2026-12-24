"""Password hashing (scrypt), OTP generation, and signed session management."""
from __future__ import annotations

import hashlib
import hmac
import os
import secrets
from datetime import datetime, timedelta, timezone

AUTH_SECRET = os.getenv("AUTH_SECRET", "ecosync-nexus-local-dev-signing-key-change-in-prod")
SESSION_COOKIE_NAME = "ecosync_session"


def hash_password(password: str, salt: str | None = None) -> str:
    salt_hex = salt or secrets.token_hex(16)
    dk = hashlib.scrypt(password.encode("utf-8"), salt=bytes.fromhex(salt_hex), n=16384, r=8, p=1)
    return f"scrypt${salt_hex}${dk.hex()}"


def verify_password(password: str, stored: str) -> bool:
    try:
        scheme, salt_hex, hash_hex = stored.split("$", 2)
        if scheme != "scrypt":
            return False
        candidate = hash_password(password, salt=salt_hex)
        return hmac.compare_digest(candidate, stored)
    except Exception:
        return False


def generate_otp_code() -> str:
    return f"{secrets.randbelow(900000) + 100000}"


def hash_otp(code: str) -> str:
    return hashlib.sha256(f"{AUTH_SECRET}:{code}".encode("utf-8")).hexdigest()


def sign_session_token(session_id: str) -> str:
    sig = hmac.new(AUTH_SECRET.encode("utf-8"), session_id.encode("utf-8"), hashlib.sha256).hexdigest()
    return f"{session_id}.{sig}"


def verify_session_token(token: str) -> str | None:
    if not token or "." not in token:
        return None
    session_id, sig = token.rsplit(".", 1)
    expected = hmac.new(AUTH_SECRET.encode("utf-8"), session_id.encode("utf-8"), hashlib.sha256).hexdigest()
    if hmac.compare_digest(sig, expected):
        return session_id
    return None


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


def default_expiry(remember_me: bool) -> datetime:
    return utcnow() + timedelta(days=30 if remember_me else 1)
