import uuid
from datetime import datetime

from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session, joinedload

from app.models.refresh_session import AuthToken, RefreshSession
from app.models.user import User


def get_by_id(db: Session, user_id: uuid.UUID) -> User | None:
    return db.scalar(
        select(User).options(joinedload(User.patient), joinedload(User.doctor)).where(User.id == user_id)
    )


def get_by_email(db: Session, email: str) -> User | None:
    return db.scalar(
        select(User).options(joinedload(User.patient), joinedload(User.doctor)).where(User.email == email.lower())
    )


def create(db: Session, **fields) -> User:
    user = User(**fields)
    db.add(user)
    db.flush()
    return user


def list_users(db: Session, role: str | None, q: str | None, skip: int, limit: int) -> tuple[list[User], int]:
    stmt = select(User)
    if role:
        stmt = stmt.where(User.role == role)
    if q:
        like = f"%{q.lower()}%"
        stmt = stmt.where(or_(func.lower(User.full_name).like(like), func.lower(User.email).like(like)))
    total = db.scalar(select(func.count()).select_from(stmt.subquery())) or 0
    items = db.scalars(stmt.order_by(User.created_at.desc()).offset(skip).limit(limit)).all()
    return list(items), total


def count_by_role(db: Session) -> dict[str, int]:
    rows = db.execute(select(User.role, func.count()).group_by(User.role)).all()
    return {r: c for r, c in rows}


# ---- refresh sessions ----
def create_session(db: Session, user_id, token_hash: str, expires_at: datetime, user_agent: str | None, ip: str | None):
    s = RefreshSession(user_id=user_id, token_hash=token_hash, expires_at=expires_at, user_agent=user_agent, ip_address=ip)
    db.add(s)
    db.flush()
    return s


def get_session_by_hash(db: Session, token_hash: str) -> RefreshSession | None:
    return db.scalar(select(RefreshSession).where(RefreshSession.token_hash == token_hash))


def revoke_all_sessions(db: Session, user_id, now: datetime) -> None:
    for s in db.scalars(
        select(RefreshSession).where(RefreshSession.user_id == user_id, RefreshSession.revoked_at.is_(None))
    ):
        s.revoked_at = now


# ---- single-use tokens ----
def create_auth_token(db: Session, user_id, token_hash: str, purpose: str, expires_at: datetime) -> AuthToken:
    t = AuthToken(user_id=user_id, token_hash=token_hash, purpose=purpose, expires_at=expires_at)
    db.add(t)
    db.flush()
    return t


def get_auth_token(db: Session, token_hash: str, purpose: str) -> AuthToken | None:
    return db.scalar(select(AuthToken).where(AuthToken.token_hash == token_hash, AuthToken.purpose == purpose))
