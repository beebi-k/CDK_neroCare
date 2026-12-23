import uuid

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models.health_record import HealthRecord, MedicalReport


def create_record(db: Session, **fields) -> HealthRecord:
    r = HealthRecord(**fields)
    db.add(r)
    db.flush()
    return r


def get_record(db: Session, record_id: uuid.UUID, patient_id: uuid.UUID) -> HealthRecord | None:
    """Always scoped to the patient - a record id alone never grants access."""
    return db.scalar(select(HealthRecord).where(HealthRecord.id == record_id, HealthRecord.patient_id == patient_id))


def list_records(db: Session, patient_id: uuid.UUID, limit: int = 500, skip: int = 0) -> list[HealthRecord]:
    return list(db.scalars(
        select(HealthRecord).where(HealthRecord.patient_id == patient_id)
        .order_by(HealthRecord.measured_at.desc()).offset(skip).limit(limit)
    ))


def latest_record(db: Session, patient_id: uuid.UUID) -> HealthRecord | None:
    return db.scalar(
        select(HealthRecord).where(HealthRecord.patient_id == patient_id).order_by(HealthRecord.measured_at.desc()).limit(1)
    )


def count_records(db: Session, patient_id: uuid.UUID) -> int:
    return db.scalar(select(func.count()).select_from(HealthRecord).where(HealthRecord.patient_id == patient_id)) or 0


def create_report(db: Session, **fields) -> MedicalReport:
    r = MedicalReport(**fields)
    db.add(r)
    db.flush()
    return r


def get_report(db: Session, report_id: uuid.UUID, patient_id: uuid.UUID) -> MedicalReport | None:
    return db.scalar(select(MedicalReport).where(MedicalReport.id == report_id, MedicalReport.patient_id == patient_id))


def list_reports(db: Session, patient_id: uuid.UUID) -> list[MedicalReport]:
    return list(db.scalars(
        select(MedicalReport).where(MedicalReport.patient_id == patient_id).order_by(MedicalReport.created_at.desc())
    ))


def count_reports(db: Session, patient_id: uuid.UUID) -> int:
    return db.scalar(select(func.count()).select_from(MedicalReport).where(MedicalReport.patient_id == patient_id)) or 0
