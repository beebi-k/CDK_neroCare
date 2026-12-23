import uuid
from datetime import datetime, timedelta

from sqlalchemy import and_, func, or_, select
from sqlalchemy.orm import Session, joinedload

from app.models.appointment import ACTIVE_STATUSES, STATUS_ACCEPTED, STATUS_COMPLETED, Appointment, Consultation
from app.models.doctor import Doctor
from app.models.patient import Patient

_OPTS = (
    joinedload(Appointment.patient).joinedload(Patient.user),
    joinedload(Appointment.doctor).joinedload(Doctor.user),
    joinedload(Appointment.consultation),
)


def create(db: Session, **fields) -> Appointment:
    a = Appointment(**fields)
    db.add(a)
    db.flush()
    return a


def get(db: Session, appointment_id: uuid.UUID) -> Appointment | None:
    return db.scalar(select(Appointment).options(*_OPTS).where(Appointment.id == appointment_id))


def list_for_patient(db: Session, patient_id, status: str | None = None) -> list[Appointment]:
    stmt = select(Appointment).options(*_OPTS).where(Appointment.patient_id == patient_id)
    if status:
        stmt = stmt.where(Appointment.status == status)
    return list(db.scalars(stmt.order_by(Appointment.scheduled_at.desc())).unique())


def list_for_doctor(db: Session, doctor_id, status: str | None = None) -> list[Appointment]:
    stmt = select(Appointment).options(*_OPTS).where(Appointment.doctor_id == doctor_id)
    if status:
        stmt = stmt.where(Appointment.status == status)
    return list(db.scalars(stmt.order_by(Appointment.scheduled_at.desc())).unique())


def list_all(db: Session, status: str | None = None, limit: int = 200) -> list[Appointment]:
    stmt = select(Appointment).options(*_OPTS)
    if status:
        stmt = stmt.where(Appointment.status == status)
    return list(db.scalars(stmt.order_by(Appointment.scheduled_at.desc()).limit(limit)).unique())


def has_conflict(db: Session, *, doctor_id=None, patient_id=None, start: datetime, minutes: int, exclude_id=None) -> bool:
    """True if an active appointment for the doctor/patient overlaps [start, start+minutes)."""
    window_start = start - timedelta(minutes=minutes)
    window_end = start + timedelta(minutes=minutes)
    stmt = select(func.count()).select_from(Appointment).where(
        Appointment.status.in_(ACTIVE_STATUSES),
        Appointment.scheduled_at > window_start,
        Appointment.scheduled_at < window_end,
    )
    if doctor_id is not None:
        stmt = stmt.where(Appointment.doctor_id == doctor_id)
    if patient_id is not None:
        stmt = stmt.where(Appointment.patient_id == patient_id)
    if exclude_id is not None:
        stmt = stmt.where(Appointment.id != exclude_id)
    return (db.scalar(stmt) or 0) > 0


def doctor_has_shared_access(db: Session, doctor_id, patient_id) -> bool:
    """A doctor may see a patient's data only if an accepted/completed appointment has share_records=True."""
    stmt = select(func.count()).select_from(Appointment).where(
        Appointment.doctor_id == doctor_id,
        Appointment.patient_id == patient_id,
        Appointment.share_records.is_(True),
        Appointment.status.in_((STATUS_ACCEPTED, STATUS_COMPLETED)),
    )
    return (db.scalar(stmt) or 0) > 0


def authorized_patients_for_doctor(db: Session, doctor_id):
    """Returns [(Patient, last_appointment_at)] for patients who shared records with this doctor."""
    stmt = (
        select(Patient, func.max(Appointment.scheduled_at))
        .join(Appointment, Appointment.patient_id == Patient.id)
        .options(joinedload(Patient.user))
        .where(
            Appointment.doctor_id == doctor_id,
            Appointment.share_records.is_(True),
            Appointment.status.in_((STATUS_ACCEPTED, STATUS_COMPLETED)),
        )
        .group_by(Patient.id)
    )
    return db.execute(stmt).unique().all()


def upcoming_for_patient(db: Session, patient_id, now: datetime, limit: int = 5):
    stmt = (
        select(Appointment).options(*_OPTS)
        .where(Appointment.patient_id == patient_id, Appointment.status.in_(ACTIVE_STATUSES), Appointment.scheduled_at >= now)
        .order_by(Appointment.scheduled_at).limit(limit)
    )
    return list(db.scalars(stmt).unique())


def count_by_status(db: Session, **where) -> dict[str, int]:
    stmt = select(Appointment.status, func.count()).group_by(Appointment.status)
    for k, v in where.items():
        stmt = stmt.where(getattr(Appointment, k) == v)
    return {s: c for s, c in db.execute(stmt).all()}


def create_consultation(db: Session, **fields) -> Consultation:
    c = Consultation(**fields)
    db.add(c)
    db.flush()
    return c


def get_consultation(db: Session, appointment_id) -> Consultation | None:
    return db.scalar(select(Consultation).where(Consultation.appointment_id == appointment_id))
