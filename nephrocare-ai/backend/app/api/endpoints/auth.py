from fastapi import APIRouter, BackgroundTasks, Cookie, Depends, Request, Response
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.dependencies import client_ip, get_current_user, get_db, rate_limit, require_csrf_header
from app.models.user import User
from app.schemas.auth_schema import (
    ForgotPasswordRequest, LoginRequest, RegisterRequest, RegisterResponse, ResetPasswordRequest,
    TokenResponse, VerifyEmailRequest,
)
from app.schemas.user_schema import UserOut
from app.services import auth_service
from app.utils.response_utils import MessageResponse, message

router = APIRouter(prefix="/auth", tags=["Authentication"])


def _set_refresh_cookie(response: Response, token: str) -> None:
    response.set_cookie(
        key=settings.REFRESH_COOKIE_NAME, value=token, max_age=settings.REFRESH_TOKEN_EXPIRE_DAYS * 86400,
        httponly=True, secure=settings.COOKIE_SECURE, samesite=settings.COOKIE_SAMESITE,
        path=settings.refresh_cookie_path,
    )


def _clear_refresh_cookie(response: Response) -> None:
    response.delete_cookie(
        key=settings.REFRESH_COOKIE_NAME, path=settings.refresh_cookie_path,
        httponly=True, secure=settings.COOKIE_SECURE, samesite=settings.COOKIE_SAMESITE,
    )


@router.post("/register", response_model=RegisterResponse, status_code=201,
             dependencies=[Depends(rate_limit("register", 10, 3600))])
def register(payload: RegisterRequest, request: Request, background: BackgroundTasks, db: Session = Depends(get_db)):
    user, verify_token = auth_service.register(db, payload, client_ip(request))
    background.add_task(auth_service.send_verification_email, user, verify_token)
    if user.role == "doctor":
        msg = "Registration submitted. An administrator will verify your credentials before you can log in."
    else:
        msg = "Account created successfully. You can now log in."
    return {"message": msg, "user": user}


@router.post("/login", response_model=TokenResponse, dependencies=[Depends(rate_limit("login", 10, 300))])
def login(payload: LoginRequest, request: Request, response: Response, db: Session = Depends(get_db)):
    user, access, refresh = auth_service.login(
        db, payload.email, payload.password, client_ip(request), request.headers.get("user-agent")
    )
    _set_refresh_cookie(response, refresh)
    return {"access_token": access, "token_type": "bearer", "user": user}


@router.post("/refresh", response_model=TokenResponse, dependencies=[Depends(require_csrf_header)])
def refresh(
    request: Request, response: Response, db: Session = Depends(get_db),
    refresh_token: str | None = Cookie(default=None, alias=settings.REFRESH_COOKIE_NAME),
):
    try:
        user, access, new_refresh = auth_service.refresh(
            db, refresh_token, client_ip(request), request.headers.get("user-agent")
        )
    except Exception:
        _clear_refresh_cookie(response)
        raise
    _set_refresh_cookie(response, new_refresh)
    return {"access_token": access, "token_type": "bearer", "user": user}


@router.post("/logout", response_model=MessageResponse, dependencies=[Depends(require_csrf_header)])
def logout(
    request: Request, response: Response, db: Session = Depends(get_db),
    refresh_token: str | None = Cookie(default=None, alias=settings.REFRESH_COOKIE_NAME),
):
    auth_service.logout(db, refresh_token, client_ip(request))
    _clear_refresh_cookie(response)
    return message("Logged out")


@router.get("/me", response_model=UserOut)
def me(user: User = Depends(get_current_user)):
    return user


@router.post("/forgot-password", response_model=MessageResponse,
             dependencies=[Depends(rate_limit("forgot", 5, 3600))])
def forgot_password(payload: ForgotPasswordRequest, background: BackgroundTasks, db: Session = Depends(get_db)):
    result = auth_service.forgot_password(db, payload.email.lower())
    if result:
        background.add_task(auth_service.send_reset_email, *result)
    # identical response whether or not the account exists (prevents user enumeration)
    return message("If an account exists for that email, a password reset link has been sent.")


@router.post("/reset-password", response_model=MessageResponse, dependencies=[Depends(rate_limit("reset", 10, 3600))])
def reset_password(payload: ResetPasswordRequest, request: Request, db: Session = Depends(get_db)):
    auth_service.reset_password(db, payload.token, payload.new_password, client_ip(request))
    return message("Password updated. Please log in with your new password.")


@router.post("/verify-email", response_model=MessageResponse)
def verify_email(payload: VerifyEmailRequest, db: Session = Depends(get_db)):
    auth_service.verify_email(db, payload.token)
    return message("Email verified successfully.")
