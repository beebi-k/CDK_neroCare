import math
import uuid
from datetime import datetime

from fastapi import UploadFile
from sqlalchemy.orm import Session

from app.core.exceptions import NotFoundError
from app.core.security import utcnow
from app.models.patient import Patient
from app.repositories import health_repository
from app.schemas.health_schema import HealthRecordCreate, HealthRecordUpdate
from app.services.admin_service import record_audit
from app.utils import file_utils
from app.utils.date_utils import age_on


def ckd_epi_2021(creatinine_mg_dl: float, age: int, gender: str | None) -> float | None:
    """CKD-EPI 2021 race-free equation. Needs sex; returns None otherwise."""
    if gender not in ("male", "female") or age is None or age < 18:
        return None
    female = gender == "female"
    k = 0.7 if female else 0.9
    a = -0.241 if female else -0.302
    egfr = 142 * (min(creatinine_mg_dl / k, 1) ** a) * (max(creatinine_mg_dl / k, 1) ** -1.200) * (0.9938 ** age)
    if female:
        egfr *= 1.012
    return round(egfr, 1)


def _auto_egfr(patient: Patient, fields: dict, measured_at: datetime) -> None:
    if fields.get("egfr") is None and fields.get("serum_creatinine") is not None:
        age = age_on(patient.date_of_birth, measured_at.date())
        calc = ckd_epi_2021(fields["serum_creatinine"], age, patient.gender) if age is not None else None
        if calc is not None and not math.isnan(calc):
            fields["egfr"] = calc
            fields["egfr_calculated"] = True
    elif fields.get("egfr") is not None:
        fields["egfr_calculated"] = False


def create_record(db: Session, patient: Patient, user_id, data: HealthRecordCreate, ip: str | None):
    fields = data.model_dump()
    fields["measured_at"] = fields["measured_at"] or utcnow()
    _auto_egfr(patient, fields, fields["measured_at"])
    rec = health_repository.create_record(db, patient_id=patient.id, **fields)
    record_audit(db, user_id, "health_record.created", "health_record", rec.id, ip)
    db.commit()
    return rec


def get_record(db: Session, patient: Patient, record_id: uuid.UUID):
    rec = health_repository.get_record(db, record_id, patient.id)
    if not rec:
        raise NotFoundError("Health record not found")
    return rec


def update_record(db: Session, patient: Patient, user_id, record_id, data: HealthRecordUpdate, ip: str | None):
    rec = get_record(db, patient, record_id)
    fields = data.model_dump(exclude_unset=True)
    merged = {c: getattr(rec, c) for c in ("serum_creatinine", "egfr", "egfr_calculated")}
    merged.update(fields)
    if "serum_creatinine" in fields and "egfr" not in fields and rec.egfr_calculated:
        merged["egfr"] = None  # recompute from new creatinine
    _auto_egfr(patient, merged, fields.get("measured_at") or rec.measured_at)
    fields.update({k: merged[k] for k in ("egfr", "egfr_calculated") if k in merged})
    for k, v in fields.items():
        if k == "measured_at" and v is None:
            continue
        setattr(rec, k, v)
    record_audit(db, user_id, "health_record.updated", "health_record", rec.id, ip)
    db.commit()
    return rec


def delete_record(db: Session, patient: Patient, user_id, record_id, ip: str | None) -> None:
    rec = get_record(db, patient, record_id)
    db.delete(rec)
    record_audit(db, user_id, "health_record.deleted", "health_record", record_id, ip)
    db.commit()


async def upload_report(db: Session, patient: Patient, user_id, file: UploadFile, title: str, report_date, notes, ip):
    stored, size, ctype = await file_utils.save_report_file(file)
    rep = health_repository.create_report(
        db, patient_id=patient.id, title=title, report_date=report_date, original_filename=(file.filename or "report")[:255],
        stored_filename=stored, content_type=ctype, size_bytes=size, notes=notes,
    )
    record_audit(db, user_id, "report.uploaded", "report", rep.id, ip)
    db.commit()
    return rep


def get_report(db: Session, patient: Patient, report_id: uuid.UUID):
    rep = health_repository.get_report(db, report_id, patient.id)
    if not rep:
        raise NotFoundError("Report not found")
    return rep


def delete_report(db: Session, patient: Patient, user_id, report_id, ip) -> None:
    rep = get_report(db, patient, report_id)
    file_utils.delete_report_file(rep.stored_filename)
    db.delete(rep)
    record_audit(db, user_id, "report.deleted", "report", report_id, ip)
    db.commit()
