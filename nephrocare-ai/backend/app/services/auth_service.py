from datetime import timedelta

from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.exceptions import AuthenticationError, BadRequestError, ConflictError, PermissionDeniedError
from app.core.security import (
    create_access_token, ensure_aware, generate_opaque_token, hash_password, hash_token,
    password_needs_rehash, utcnow, verify_password,
)
from app.integrations.email_client import send_email
from app.models.doctor import VERIFY_APPROVED, VERIFY_PENDING, VERIFY_REJECTED
from app.models.user import ROLE_DOCTOR, ROLE_PATIENT, User
from app.repositories import doctor_repository, patient_repository, user_repository
from app.schemas.auth_schema import RegisterRequest
from app.services.admin_service import record_audit

# Constant-time-ish defence against user enumeration on login
_DUMMY_HASH = hash_password("dummy-password-for-timing-1")


def register(db: Session, data: RegisterRequest, ip: str | None) -> tuple[User, str]:
    if user_repository.get_by_email(db, data.email):
        raise ConflictError("An account with this email already exists")
    if data.role == ROLE_DOCTOR and doctor_repository.get_by_registration_number(db, data.registration_number):
        raise ConflictError("This medical registration number is already registered")

    user = user_repository.create(
        db, full_name=data.full_name, email=data.email, password_hash=hash_password(data.password),
        phone=data.phone, role=data.role, is_active=True, email_verified=False,
    )
    if data.role == ROLE_PATIENT:
        patient_repository.create(
            db, user_id=user.id, date_of_birth=data.date_of_birth, gender=data.gender,
            blood_group=data.blood_group, medical_history=data.medical_history,
        )
    else:
        doctor_repository.create(
            db, user_id=user.id, specialization=data.specialization, qualifications=data.qualifications,
            registration_number=data.registration_number, experience_years=data.experience_years or 0,
            hospital_affiliation=data.hospital_affiliation, city=data.city, verification_status=VERIFY_PENDING,
        )
    verify_token = generate_opaque_token()
    user_repository.create_auth_token(
        db, user.id, hash_token(verify_token), "verify", utcnow() + timedelta(hours=settings.EMAIL_VERIFY_EXPIRE_HOURS)
    )
    record_audit(db, user.id, "auth.register", "user", user.id, ip, {"role": data.role})
    db.commit()
    db.refresh(user)
    return user_repository.get_by_id(db, user.id), verify_token


def send_verification_email(user: User, token: str) -> None:
    link = f"{settings.FRONTEND_URL}/verify-email?token={token}"
    send_email(user.email, "Verify your NephroCare AI email", f"Hello {user.full_name},\n\nConfirm your email:\n{link}\n")


def login(db: Session, email: str, password: str, ip: str | None, user_agent: str | None) -> tuple[User, str, str]:
    user = user_repository.get_by_email(db, email)
    if user is None:
        verify_password(password, _DUMMY_HASH)
        record_audit(db, None, "auth.login_failed", None, None, ip, {"email": email}, commit=True)
        raise AuthenticationError("Invalid email or password")
    if not verify_password(password, user.password_hash):
        record_audit(db, user.id, "auth.login_failed", "user", user.id, ip, commit=True)
        raise AuthenticationError("Invalid email or password")
    if not user.is_active:
        raise PermissionDeniedError("Your account has been deactivated. Please contact support.")
    if user.role == ROLE_DOCTOR:
        status = user.doctor.verification_status if user.doctor else VERIFY_PENDING
        if status == VERIFY_PENDING:
            raise PermissionDeniedError("Your doctor registration is awaiting administrator verification")
        if status == VERIFY_REJECTED:
            raise PermissionDeniedError("Your doctor registration was not approved. Please contact support.")

    if password_needs_rehash(user.password_hash):
        user.password_hash = hash_password(password)
    refresh_token = _new_session(db, user, ip, user_agent)
    record_audit(db, user.id, "auth.login", "user", user.id, ip)
    db.commit()
    return user, create_access_token(str(user.id), user.role), refresh_token


def _new_session(db: Session, user: User, ip: str | None, user_agent: str | None) -> str:
    token = generate_opaque_token()
    user_repository.create_session(
        db, user.id, hash_token(token), utcnow() + timedelta(days=settings.REFRESH_TOKEN_EXPIRE_DAYS),
        (user_agent or "")[:300] or None, ip,
    )
    return token


def refresh(db: Session, refresh_token: str | None, ip: str | None, user_agent: str | None) -> tuple[User, str, str]:
    """Rotate the refresh token. Re-use of an already-rotated token revokes every session of that user."""
    if not refresh_token:
        raise AuthenticationError("No active session")
    session = user_repository.get_session_by_hash(db, hash_token(refresh_token))
    if session is None:
        raise AuthenticationError("Invalid session")
    now = utcnow()
    if session.revoked_at is not None:
        user_repository.revoke_all_sessions(db, session.user_id, now)
        record_audit(db, session.user_id, "auth.refresh_reuse_detected", "user", session.user_id, ip)
        db.commit()
        raise AuthenticationError("Session is no longer valid. Please log in again.")
    if ensure_aware(session.expires_at) < now:
        raise AuthenticationError("Session expired. Please log in again.")
    user = user_repository.get_by_id(db, session.user_id)
    if user is None or not user.is_active:
        raise AuthenticationError("Account unavailable")
    if user.role == ROLE_DOCTOR and (not user.doctor or user.doctor.verification_status != VERIFY_APPROVED):
        raise PermissionDeniedError("Doctor account is not verified")
    session.revoked_at = now
    new_token = _new_session(db, user, ip, user_agent)
    db.commit()
    return user, create_access_token(str(user.id), user.role), new_token


def logout(db: Session, refresh_token: str | None, ip: str | None) -> None:
    if not refresh_token:
        return
    session = user_repository.get_session_by_hash(db, hash_token(refresh_token))
    if session and session.revoked_at is None:
        session.revoked_at = utcnow()
        record_audit(db, session.user_id, "auth.logout", "user", session.user_id, ip)
        db.commit()


def forgot_password(db: Session, email: str) -> tuple[User, str] | None:
    """Returns (user, token) when an active account exists; callers must respond identically either way."""
    user = user_repository.get_by_email(db, email)
    if user is None or not user.is_active:
        return None
    token = generate_opaque_token()
    user_repository.create_auth_token(
        db, user.id, hash_token(token), "reset", utcnow() + timedelta(minutes=settings.PASSWORD_RESET_EXPIRE_MINUTES)
    )
    db.commit()
    return user, token


def send_reset_email(user: User, token: str) -> None:
    link = f"{settings.FRONTEND_URL}/reset-password?token={token}"
    send_email(
        user.email, "Reset your NephroCare AI password",
        f"Hello {user.full_name},\n\nUse this link to reset your password (valid {settings.PASSWORD_RESET_EXPIRE_MINUTES} minutes):\n{link}\n\n"
        "If you did not request this, ignore this email.\n",
    )


def reset_password(db: Session, token: str, new_password: str, ip: str | None) -> None:
    t = user_repository.get_auth_token(db, hash_token(token), "reset")
    now = utcnow()
    if t is None or t.used_at is not None or ensure_aware(t.expires_at) < now:
        raise BadRequestError("This reset link is invalid or has expired")
    user = user_repository.get_by_id(db, t.user_id)
    user.password_hash = hash_password(new_password)
    t.used_at = now
    user_repository.revoke_all_sessions(db, user.id, now)  # log out everywhere
    record_audit(db, user.id, "auth.password_reset", "user", user.id, ip)
    db.commit()


def verify_email(db: Session, token: str) -> None:
    t = user_repository.get_auth_token(db, hash_token(token), "verify")
    if t is None or t.used_at is not None or ensure_aware(t.expires_at) < utcnow():
        raise BadRequestError("This verification link is invalid or has expired")
    user = user_repository.get_by_id(db, t.user_id)
    user.email_verified = True
    t.used_at = utcnow()
    db.commit()
