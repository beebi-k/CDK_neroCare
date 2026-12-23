from sqlalchemy.orm import Session

from app.core.exceptions import BadRequestError
from app.core.security import hash_password, utcnow, verify_password
from app.models.user import User
from app.repositories import user_repository
from app.schemas.user_schema import ChangePasswordRequest, UserUpdate
from app.services.admin_service import record_audit


def update_me(db: Session, user: User, data: UserUpdate) -> User:
    payload = data.model_dump(exclude_unset=True)
    if "full_name" in payload and payload["full_name"]:
        user.full_name = " ".join(payload["full_name"].split())
    if "phone" in payload:
        user.phone = payload["phone"]
    db.commit()
    return user_repository.get_by_id(db, user.id)


def change_password(db: Session, user: User, data: ChangePasswordRequest, ip: str | None) -> None:
    if not verify_password(data.current_password, user.password_hash):
        raise BadRequestError("Current password is incorrect")
    user.password_hash = hash_password(data.new_password)
    user_repository.revoke_all_sessions(db, user.id, utcnow())
    record_audit(db, user.id, "auth.password_changed", "user", user.id, ip)
    db.commit()
