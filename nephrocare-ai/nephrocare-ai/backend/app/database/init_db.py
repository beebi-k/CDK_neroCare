"""Database bootstrap helpers.

Usage (from backend/):
    python -m app.database.init_db --create-tables     # dev shortcut (prefer Alembic)
    python -m app.database.init_db --create-admin      # uses ADMIN_EMAIL / ADMIN_PASSWORD from .env
"""
import argparse

from sqlalchemy.orm import Session

import app.models  # noqa: F401  (registers all tables on Base.metadata)
from app.core.config import settings
from app.core.security import hash_password
from app.database.base import Base
from app.database.connection import SessionLocal, engine
from app.models.user import ROLE_ADMIN, User


def create_tables() -> None:
    Base.metadata.create_all(bind=engine)


def create_admin(db: Session, email: str, password: str, full_name: str = "System Administrator") -> User:
    """Admins can only be provisioned here (server side) - never through public registration."""
    email = email.strip().lower()
    existing = db.query(User).filter(User.email == email).first()
    if existing:
        if existing.role != ROLE_ADMIN:
            raise SystemExit(f"{email} already exists with role '{existing.role}'.")
        return existing
    if len(password) < 10:
        raise SystemExit("Admin password must be at least 10 characters.")
    user = User(
        full_name=full_name, email=email, password_hash=hash_password(password),
        role=ROLE_ADMIN, is_active=True, email_verified=True,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--create-tables", action="store_true")
    parser.add_argument("--create-admin", action="store_true")
    args = parser.parse_args()

    if args.create_tables:
        create_tables()
        print("Tables created.")
    if args.create_admin:
        if not settings.ADMIN_EMAIL or not settings.ADMIN_PASSWORD:
            raise SystemExit("Set ADMIN_EMAIL and ADMIN_PASSWORD in backend/.env first.")
        with SessionLocal() as db:
            user = create_admin(db, settings.ADMIN_EMAIL, settings.ADMIN_PASSWORD, settings.ADMIN_NAME)
        print(f"Admin ready: {user.email}")
    if not (args.create_tables or args.create_admin):
        parser.print_help()


if __name__ == "__main__":
    main()
