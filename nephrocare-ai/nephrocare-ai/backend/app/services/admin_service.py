import uuid

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.exceptions import BadRequestError, NotFoundError
from app.core.security import utcnow
from app.models.appointment import Appointment
from app.models.audit_log import AuditLog
from app.models.doctor import VERIFY_APPROVED, VERIFY_PENDING, Doctor
from app.models.health_record import HealthRecord
from app.models.hospital import Hospital
from app.models.prediction import Prediction
from app.models.user import ROLE_ADMIN, User
from app.repositories import appointment_repository, doctor_repository, user_repository


def record_audit(db: Session, user_id, action: str, entity_type: str | None = None, entity_id=None,
                 ip: str | None = None, details: dict | None = None, commit: bool = False) -> None:
    db.add(AuditLog(user_id=user_id, action=action, entity_type=entity_type,
                    entity_id=str(entity_id) if entity_id else None, ip_address=ip, details=details))
    if commit:
        db.commit()


def stats(db: Session) -> dict:
    roles = user_repository.count_by_role(db)
    appts = appointment_repository.count_by_status(db)
    return {
        "users": {"total": sum(roles.values()), **roles},
        "active_users": db.scalar(select(func.count()).select_from(User).where(User.is_active.is_(True))) or 0,
        "pending_doctors": db.scalar(
            select(func.count()).select_from(Doctor).where(Doctor.verification_status == VERIFY_PENDING)) or 0,
        "approved_doctors": db.scalar(
            select(func.count()).select_from(Doctor).where(Doctor.verification_status == VERIFY_APPROVED)) or 0,
        "appointments": {"total": sum(appts.values()), **appts},
        "hospitals": db.scalar(select(func.count()).select_from(Hospital)) or 0,
        "health_records": db.scalar(select(func.count()).select_from(HealthRecord)) or 0,
        "predictions": db.scalar(select(func.count()).select_from(Prediction)) or 0,
    }


def set_user_active(db: Session, admin: User, user_id: uuid.UUID, is_active: bool, ip: str | None) -> User:
    user = user_repository.get_by_id(db, user_id)
    if not user:
        raise NotFoundError("User not found")
    if user.id == admin.id and not is_active:
        raise BadRequestError("You cannot deactivate your own account")
    user.is_active = is_active
    if not is_active:
        user_repository.revoke_all_sessions(db, user.id, utcnow())
    record_audit(db, admin.id, "user.activated" if is_active else "user.deactivated", "user", user.id, ip)
    db.commit()
    return user


def set_doctor_verification(db: Session, admin: User, doctor_id: uuid.UUID, status: str, note: str | None, ip: str | None) -> Doctor:
    doctor = doctor_repository.get_by_id(db, doctor_id)
    if not doctor:
        raise NotFoundError("Doctor not found")
    doctor.verification_status = status
    doctor.verification_note = note
    doctor.verified_at = utcnow() if status == VERIFY_APPROVED else None
    record_audit(db, admin.id, f"doctor.{status}", "doctor", doctor.id, ip, {"note": note})
    db.commit()
    return doctor


def list_audit_logs(db: Session, action: str | None, skip: int, limit: int):
    stmt = select(AuditLog, User.email).outerjoin(User, User.id == AuditLog.user_id)
    if action:
        stmt = stmt.where(AuditLog.action.like(f"{action}%"))
    rows = db.execute(stmt.order_by(AuditLog.created_at.desc()).offset(skip).limit(limit)).all()
    return [
        {"id": str(a.id), "action": a.action, "entity_type": a.entity_type, "entity_id": a.entity_id,
         "user_email": email, "ip_address": a.ip_address, "details": a.details, "created_at": a.created_at}
        for a, email in rows
    ]
