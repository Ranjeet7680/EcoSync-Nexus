"""Authentication, email verification OTP, password recovery, Firebase exchange, and session routes."""
from __future__ import annotations

import secrets
from datetime import datetime, timedelta, timezone
from typing import Any

from fastapi import APIRouter, Depends, HTTPException, Request, Response
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.auth_service import (
    SESSION_COOKIE_NAME,
    default_expiry,
    generate_otp_code,
    hash_otp,
    hash_password,
    sign_session_token,
    utcnow,
    verify_password,
    verify_session_token,
)
from app.database import get_db
from app.models import ActivityLog, AuthOtpToken, UserAccount, UserSession

router = APIRouter(prefix="/api/auth", tags=["auth"])

MAX_OTP_ATTEMPTS = 5


class RegisterRequest(BaseModel):
    full_name: str = Field(min_length=2, max_length=128)
    email: str = Field(min_length=5, max_length=160, pattern=r"^[^@\s]+@[^@\s]+\.[^@\s]+$")
    password: str = Field(min_length=8, max_length=128)


class LoginRequest(BaseModel):
    email: str = Field(min_length=5, max_length=160, pattern=r"^[^@\s]+@[^@\s]+\.[^@\s]+$")
    password: str = Field(min_length=1, max_length=128)
    remember_me: bool = True


class VerifyEmailRequest(BaseModel):
    email: str = Field(min_length=5, max_length=160)
    code: str = Field(min_length=6, max_length=6, pattern=r"^\d{6}$")


class ForgotPasswordRequest(BaseModel):
    email: str = Field(min_length=5, max_length=160, pattern=r"^[^@\s]+@[^@\s]+\.[^@\s]+$")


class ResetPasswordRequest(BaseModel):
    email: str = Field(min_length=5, max_length=160)
    code: str = Field(min_length=6, max_length=6, pattern=r"^\d{6}$")
    new_password: str = Field(min_length=8, max_length=128)


class FirebaseExchangeRequest(BaseModel):
    email: str = Field(min_length=5, max_length=160)
    full_name: str = Field(default="EcoSync User", max_length=128)
    firebase_uid: str = Field(min_length=4, max_length=128)


def _issue_otp(db: Session, email: str, purpose: str) -> str:
    # Invalidate previous unused tokens for this email + purpose
    db.query(AuthOtpToken).filter(
        AuthOtpToken.email == email.lower(),
        AuthOtpToken.purpose == purpose,
        AuthOtpToken.used.is_(False),
    ).update({"used": True})
    code = generate_otp_code()
    db.add(
        AuthOtpToken(
            id=f"otp-{secrets.token_hex(8)}",
            email=email.lower(),
            purpose=purpose,
            code_hash=hash_otp(code),
            attempts=0,
            used=False,
            expires_utc=utcnow() + timedelta(minutes=10),
        )
    )
    return code


def _create_session(db: Session, response: Response, user: UserAccount, request: Request, remember_me: bool = True) -> dict[str, Any]:
    sess_id = f"sess-{secrets.token_hex(12)}"
    expires = default_expiry(remember_me)
    ua = (request.headers.get("User-Agent") or "Browser")[:250]
    sess = UserSession(id=sess_id, user_id=user.id, user_agent=ua, revoked=False, expires_utc=expires)
    db.add(sess)
    db.commit()

    token = sign_session_token(sess_id)
    max_age = int((expires - utcnow()).total_seconds())
    response.set_cookie(
        key=SESSION_COOKIE_NAME,
        value=token,
        httponly=True,
        samesite="lax",
        max_age=max_age,
        path="/",
    )
    return {
        "access_token": token,
        "session_id": sess_id,
        "expires_utc": expires.isoformat(),
        "user": {
            "id": user.id,
            "full_name": user.full_name,
            "email": user.email,
            "role": user.role,
            "is_verified": user.is_verified,
        },
    }


def _extract_session(request: Request, db: Session) -> tuple[UserSession | None, UserAccount | None]:
    auth_header = request.headers.get("Authorization", "")
    raw_token = ""
    if auth_header.startswith("Bearer "):
        raw_token = auth_header[7:].strip()
    if not raw_token:
        raw_token = request.cookies.get(SESSION_COOKIE_NAME, "")
    sess_id = verify_session_token(raw_token)
    if not sess_id:
        return None, None
    sess = db.query(UserSession).filter(UserSession.id == sess_id, UserSession.revoked.is_(False)).first()
    if not sess:
        return None, None
    exp = sess.expires_utc if sess.expires_utc.tzinfo else sess.expires_utc.replace(tzinfo=timezone.utc)
    if exp <= utcnow():
        return None, None
    user = db.query(UserAccount).filter(UserAccount.id == sess.user_id).first()
    return sess, user


@router.post("/register")
def register(payload: RegisterRequest, db: Session = Depends(get_db)) -> dict[str, Any]:
    email = payload.email.strip().lower()
    existing = db.query(UserAccount).filter(UserAccount.email == email).first()
    if existing and existing.is_verified:
        raise HTTPException(status_code=409, detail="An account with this email already exists.")

    if existing:
        existing.full_name = payload.full_name.strip()
        existing.password_hash = hash_password(payload.password)
        user = existing
    else:
        user = UserAccount(
            id=f"usr-{secrets.token_hex(8)}",
            full_name=payload.full_name.strip(),
            email=email,
            password_hash=hash_password(payload.password),
            role="operator",
            is_verified=False,
        )
        db.add(user)

    code = _issue_otp(db, email, "verify_email")
    db.add(ActivityLog(site_id="all", actor_role="auth", actor_name=user.full_name, action="USER_REGISTERED", target=email, details_json={}))
    db.commit()
    return {
        "status": "verification_required",
        "email": email,
        "message": "Account created. Enter the 6-digit verification code to activate.",
        "demo_otp_preview": code,
    }


@router.post("/verify-email")
def verify_email(payload: VerifyEmailRequest, request: Request, response: Response, db: Session = Depends(get_db)) -> dict[str, Any]:
    email = payload.email.strip().lower()
    user = db.query(UserAccount).filter(UserAccount.email == email).first()
    if not user:
        raise HTTPException(status_code=404, detail="Account not found.")

    token_row = (
        db.query(AuthOtpToken)
        .filter(AuthOtpToken.email == email, AuthOtpToken.purpose == "verify_email", AuthOtpToken.used.is_(False))
        .order_by(AuthOtpToken.created_utc.desc())
        .first()
    )
    if not token_row:
        raise HTTPException(status_code=400, detail="No active verification code. Please request a new code.")

    exp = token_row.expires_utc if token_row.expires_utc.tzinfo else token_row.expires_utc.replace(tzinfo=timezone.utc)
    if exp <= utcnow():
        token_row.used = True
        db.commit()
        raise HTTPException(status_code=400, detail="Verification code expired. Request a new code.")

    if token_row.attempts >= MAX_OTP_ATTEMPTS:
        token_row.used = True
        db.commit()
        raise HTTPException(status_code=429, detail="Too many failed attempts. Request a new verification code.")

    if token_row.code_hash != hash_otp(payload.code):
        token_row.attempts += 1
        db.commit()
        raise HTTPException(status_code=400, detail=f"Invalid 6-digit code ({MAX_OTP_ATTEMPTS - token_row.attempts} attempts left).")

    token_row.used = True
    user.is_verified = True
    db.add(ActivityLog(site_id="all", actor_role="auth", actor_name=user.full_name, action="EMAIL_VERIFIED", target=email, details_json={}))
    return _create_session(db, response, user, request, remember_me=True)


@router.post("/resend-otp")
def resend_otp(payload: ForgotPasswordRequest, db: Session = Depends(get_db)) -> dict[str, Any]:
    email = payload.email.strip().lower()
    user = db.query(UserAccount).filter(UserAccount.email == email).first()
    if not user:
        raise HTTPException(status_code=404, detail="Account not found.")
    code = _issue_otp(db, email, "verify_email")
    db.commit()
    return {"status": "sent", "email": email, "demo_otp_preview": code}


@router.post("/login")
def login(payload: LoginRequest, request: Request, response: Response, db: Session = Depends(get_db)) -> dict[str, Any]:
    email = payload.email.strip().lower()
    user = db.query(UserAccount).filter(UserAccount.email == email).first()
    if not user or not verify_password(payload.password, user.password_hash):
        raise HTTPException(status_code=401, detail="Invalid email or password.")
    if not user.is_verified:
        raise HTTPException(status_code=403, detail="Email not verified. Please complete verification first.")

    db.add(ActivityLog(site_id="all", actor_role=user.role, actor_name=user.full_name, action="USER_LOGIN", target=email, details_json={}))
    return _create_session(db, response, user, request, remember_me=payload.remember_me)


@router.post("/firebase-exchange")
def firebase_exchange(payload: FirebaseExchangeRequest, request: Request, response: Response, db: Session = Depends(get_db)) -> dict[str, Any]:
    email = payload.email.strip().lower()
    user = db.query(UserAccount).filter(UserAccount.email == email).first()
    if not user:
        user = UserAccount(
            id=f"usr-fb-{secrets.token_hex(6)}",
            full_name=payload.full_name,
            email=email,
            password_hash=hash_password(secrets.token_hex(24)),
            role="operator",
            is_verified=True,
            firebase_uid=payload.firebase_uid,
        )
        db.add(user)
    else:
        user.firebase_uid = payload.firebase_uid
        user.is_verified = True
    db.add(ActivityLog(site_id="all", actor_role=user.role, actor_name=user.full_name, action="FIREBASE_LOGIN", target=email, details_json={}))
    return _create_session(db, response, user, request, remember_me=True)


@router.post("/forgot-password")
def forgot_password(payload: ForgotPasswordRequest, db: Session = Depends(get_db)) -> dict[str, Any]:
    email = payload.email.strip().lower()
    user = db.query(UserAccount).filter(UserAccount.email == email).first()
    if not user:
        # Generic response avoids account enumeration while still allowing demo testing when user exists
        return {"status": "sent", "message": "If an account matches, a recovery code has been issued.", "demo_reset_code": None}
    code = _issue_otp(db, email, "reset_password")
    db.commit()
    return {
        "status": "sent",
        "message": "Recovery code issued. Valid for 10 minutes.",
        "demo_reset_code": code,
    }


@router.post("/reset-password")
def reset_password(payload: ResetPasswordRequest, db: Session = Depends(get_db)) -> dict[str, Any]:
    email = payload.email.strip().lower()
    user = db.query(UserAccount).filter(UserAccount.email == email).first()
    if not user:
        raise HTTPException(status_code=404, detail="Account not found.")

    token_row = (
        db.query(AuthOtpToken)
        .filter(AuthOtpToken.email == email, AuthOtpToken.purpose == "reset_password", AuthOtpToken.used.is_(False))
        .order_by(AuthOtpToken.created_utc.desc())
        .first()
    )
    if not token_row:
        raise HTTPException(status_code=400, detail="No active recovery code. Request password reset again.")

    exp = token_row.expires_utc if token_row.expires_utc.tzinfo else token_row.expires_utc.replace(tzinfo=timezone.utc)
    if exp <= utcnow():
        token_row.used = True
        db.commit()
        raise HTTPException(status_code=400, detail="Recovery code expired. Request a new one.")

    if token_row.attempts >= MAX_OTP_ATTEMPTS:
        token_row.used = True
        db.commit()
        raise HTTPException(status_code=429, detail="Maximum attempts exceeded. Request a new recovery code.")

    if token_row.code_hash != hash_otp(payload.code):
        token_row.attempts += 1
        db.commit()
        raise HTTPException(status_code=400, detail="Invalid recovery code.")

    token_row.used = True
    user.password_hash = hash_password(payload.new_password)
    # Revoke active sessions on password reset
    db.query(UserSession).filter(UserSession.user_id == user.id).update({"revoked": True})
    db.add(ActivityLog(site_id="all", actor_role="auth", actor_name=user.full_name, action="PASSWORD_RESET", target=email, details_json={}))
    db.commit()
    return {"status": "updated", "message": "Password updated successfully."}


@router.get("/me")
def get_me(request: Request, db: Session = Depends(get_db)) -> dict[str, Any]:
    sess, user = _extract_session(request, db)
    if not sess or not user:
        return {"authenticated": False, "user": None, "sessions": []}
    sessions = (
        db.query(UserSession)
        .filter(UserSession.user_id == user.id, UserSession.revoked.is_(False))
        .order_by(UserSession.created_utc.desc())
        .all()
    )
    return {
        "authenticated": True,
        "current_session_id": sess.id,
        "user": {
            "id": user.id,
            "full_name": user.full_name,
            "email": user.email,
            "role": user.role,
            "is_verified": user.is_verified,
        },
        "sessions": [
            {
                "id": s.id,
                "user_agent": s.user_agent,
                "created_utc": s.created_utc.isoformat(),
                "expires_utc": s.expires_utc.isoformat(),
                "is_current": s.id == sess.id,
            }
            for s in sessions
        ],
    }


@router.post("/logout")
def logout(request: Request, response: Response, db: Session = Depends(get_db)) -> dict[str, str]:
    sess, user = _extract_session(request, db)
    if sess:
        sess.revoked = True
        if user:
            db.add(ActivityLog(site_id="all", actor_role=user.role, actor_name=user.full_name, action="USER_LOGOUT", target=user.email, details_json={}))
        db.commit()
    response.delete_cookie(SESSION_COOKIE_NAME, path="/")
    return {"status": "logged_out"}


@router.post("/sessions/{session_id}/revoke")
def revoke_session(session_id: str, request: Request, db: Session = Depends(get_db)) -> dict[str, str]:
    sess, user = _extract_session(request, db)
    if not sess or not user:
        raise HTTPException(status_code=401, detail="Authentication required.")
    target = db.query(UserSession).filter(UserSession.id == session_id, UserSession.user_id == user.id).first()
    if not target:
        raise HTTPException(status_code=404, detail="Session not found.")
    target.revoked = True
    db.commit()
    return {"revoked": session_id}
