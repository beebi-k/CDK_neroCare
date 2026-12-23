import uuid

from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session, joinedload

from app.models.doctor import Doctor, VERIFY_APPROVED
from app.models.user import User


def get_by_user_id(db: Session, user_id: uuid.UUID) -> Doctor | None:
    return db.scalar(select(Doctor).where(Doctor.user_id == user_id))


def get_by_id(db: Session, doctor_id: uuid.UUID) -> Doctor | None:
    return db.scalar(select(Doctor).options(joinedload(Doctor.user)).where(Doctor.id == doctor_id))


def get_by_registration_number(db: Session, number: str) -> Doctor | None:
    return db.scalar(select(Doctor).where(func.lower(Doctor.registration_number) == number.lower()))


def create(db: Session, **fields) -> Doctor:
    d = Doctor(**fields)
    db.add(d)
    db.flush()
    return d


def search_approved(db: Session, q: str | None, specialization: str | None, city: str | None, skip: int, limit: int):
    stmt = (
        select(Doctor).join(User, Doctor.user_id == User.id).options(joinedload(Doctor.user))
        .where(Doctor.verification_status == VERIFY_APPROVED, User.is_active.is_(True))
    )
    if q:
        like = f"%{q.lower()}%"
        stmt = stmt.where(or_(func.lower(User.full_name).like(like), func.lower(Doctor.specialization).like(like),
                              func.lower(Doctor.hospital_affiliation).like(like)))
    if specialization:
        stmt = stmt.where(func.lower(Doctor.specialization).like(f"%{specialization.lower()}%"))
    if city:
        stmt = stmt.where(func.lower(Doctor.city).like(f"%{city.lower()}%"))
    return list(db.scalars(stmt.order_by(Doctor.experience_years.desc()).offset(skip).limit(limit)).unique())


def list_by_status(db: Session, status: str | None):
    stmt = select(Doctor).options(joinedload(Doctor.user)).order_by(Doctor.created_at.desc())
    if status:
        stmt = stmt.where(Doctor.verification_status == status)
    return list(db.scalars(stmt).unique())
