import uuid

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.patient import Patient


def get_by_user_id(db: Session, user_id: uuid.UUID) -> Patient | None:
    return db.scalar(select(Patient).where(Patient.user_id == user_id))


def get_by_id(db: Session, patient_id: uuid.UUID) -> Patient | None:
    return db.get(Patient, patient_id)


def create(db: Session, **fields) -> Patient:
    p = Patient(**fields)
    db.add(p)
    db.flush()
    return p
