import uuid

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.prediction import Prediction


def create(db: Session, **fields) -> Prediction:
    p = Prediction(**fields)
    db.add(p)
    db.flush()
    return p


def list_for_patient(db: Session, patient_id: uuid.UUID, limit: int = 50) -> list[Prediction]:
    return list(db.scalars(
        select(Prediction).where(Prediction.patient_id == patient_id).order_by(Prediction.created_at.desc()).limit(limit)
    ))


def get_for_patient(db: Session, prediction_id: uuid.UUID, patient_id: uuid.UUID) -> Prediction | None:
    return db.scalar(select(Prediction).where(Prediction.id == prediction_id, Prediction.patient_id == patient_id))
