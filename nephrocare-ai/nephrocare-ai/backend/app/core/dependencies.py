import time
import uuid
from collections import defaultdict, deque
from typing import Callable

import jwt
from fastapi import Depends, Header, Request
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.exceptions import AuthenticationError, PermissionDeniedError
from app.core.security import decode_access_token
from app.database.connection import get_db
from app.models.doctor import VERIFY_APPROVED, Doctor
from app.models.patient import Patient
from app.models.user import ROLE_ADMIN, ROLE_DOCTOR, ROLE_PATIENT, User
from app.repositories import doctor_repository, patient_repository, user_repository

bearer_scheme = HTTPBearer(auto_error=False)

__all__ = [
    "get_db", "get_current_user", "require_roles", "get_current_patient", "get_current_doctor",
    "get_verified_doctor", "get_current_admin", "rate_limit", "require_csrf_header", "client_ip",
]


def client_ip(request: Request) -> str:
    return request.client.host if request.client else "unknown"


def get_current_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
    db: Session = Depends(get_db),
) -> User:
    if credentials is None:
        raise AuthenticationError("Not authenticated")
    try:
        payload = decode_access_token(credentials.credentials)
        user_id = uuid.UUID(payload["sub"])
    except (jwt.PyJWTError, KeyError, ValueError):
        raise AuthenticationError("Invalid or expired token")
    user = user_repository.get_by_id(db, user_id)
    if user is None:
        raise AuthenticationError("User no longer exists")
    if not user.is_active:
        raise PermissionDeniedError("Your account has been deactivated")
    return user


def require_roles(*roles: str) -> Callable:
    def checker(user: User = Depends(get_current_user)) -> User:
        if user.role not in roles:
            raise PermissionDeniedError("You do not have permission to perform this action")
        return user

    return checker


def get_current_patient(user: User = Depends(require_roles(ROLE_PATIENT)), db: Session = Depends(get_db)) -> Patient:
    """Patient identity is ALWAYS derived from the token - never from a client-supplied patient id."""
    patient = patient_repository.get_by_user_id(db, user.id)
    if patient is None:
        raise PermissionDeniedError("Patient profile not found")
    return patient


def get_current_doctor(user: User = Depends(require_roles(ROLE_DOCTOR)), db: Session = Depends(get_db)) -> Doctor:
    doctor = doctor_repository.get_by_user_id(db, user.id)
    if doctor is None:
        raise PermissionDeniedError("Doctor profile not found")
    return doctor


def get_verified_doctor(doctor: Doctor = Depends(get_current_doctor)) -> Doctor:
    if doctor.verification_status != VERIFY_APPROVED:
        raise PermissionDeniedError("Your doctor account is not verified yet")
    return doctor


def get_current_admin(user: User = Depends(require_roles(ROLE_ADMIN))) -> User:
    return user


def require_csrf_header(x_requested_with: str | None = Header(default=None)) -> None:
    """Cookie-authenticated endpoints (refresh/logout) require a custom header.
    Browsers cannot attach it cross-site without a CORS preflight, which only our origin passes."""
    if x_requested_with != "XMLHttpRequest":
        raise PermissionDeniedError("Missing CSRF protection header")


_hits: dict[str, deque] = defaultdict(deque)


def rate_limit(name: str, max_calls: int, window_seconds: int) -> Callable:
    """Simple in-memory sliding-window limiter per client IP (use Redis for multi-instance deployments)."""

    def dependency(request: Request) -> None:
        if not settings.RATE_LIMIT_ENABLED:
            return
        key = f"{name}:{client_ip(request)}"
        now = time.monotonic()
        q = _hits[key]
        while q and now - q[0] > window_seconds:
            q.popleft()
        if len(q) >= max_calls:
            from fastapi import HTTPException

            raise HTTPException(status_code=429, detail="Too many requests. Please try again later.")
        q.append(now)

    return dependency
