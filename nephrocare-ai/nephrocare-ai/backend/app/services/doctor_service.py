import uuid

from sqlalchemy.orm import Session

from app.core.exceptions import NotFoundError
from app.core.permissions import ensure_doctor_can_access_patient
from app.core.security import utcnow
from app.models.doctor import Doctor
from app.models.user import User
from app.repositories import (
    appointment_repository, doctor_repository, health_repository, patient_repository,
    prediction_repository, user_repository,
)
from app.schemas.doctor_schema import DoctorPublic, DoctorUpdate
from app.schemas.health_schema import HealthRecordOut
from app.schemas.patient_schema import PatientOut, PatientSummary
from app.schemas.prediction_schema import PredictionOut
from app.services import appointment_service
from app.services.admin_service import record_audit


def to_public(d: Doctor) -> DoctorPublic:
    return DoctorPublic(
        id=d.id, full_name=d.user.full_name, specialization=d.specialization, qualifications=d.qualifications,
        experience_years=d.experience_years, hospital_affiliation=d.hospital_affiliation, city=d.city, bio=d.bio,
    )


def search(db: Session, q, specialization, city, skip, limit) -> list[DoctorPublic]:
    return [to_public(d) for d in doctor_repository.search_approved(db, q, specialization, city, skip, limit)]


def get_public(db: Session, doctor_id: uuid.UUID) -> DoctorPublic:
    d = doctor_repository.get_by_id(db, doctor_id)
    if not d or d.verification_status != "approved" or not d.user.is_active:
        raise NotFoundError("Doctor not found")
    return to_public(d)


def update_profile(db: Session, user: User, doctor: Doctor, data: DoctorUpdate) -> User:
    payload = data.model_dump(exclude_unset=True)
    if payload.get("full_name"):
        user.full_name = " ".join(payload.pop("full_name").split())
    else:
        payload.pop("full_name", None)
    if "phone" in payload:
        user.phone = payload.pop("phone")
    for k, v in payload.items():
        setattr(doctor, k, v)
    db.commit()
    return user_repository.get_by_id(db, user.id)


def my_patients(db: Session, doctor: Doctor) -> list[PatientSummary]:
    out = []
    for patient, last in appointment_repository.authorized_patients_for_doctor(db, doctor.id):
        out.append(PatientSummary(
            id=patient.id, full_name=patient.user.full_name, email=patient.user.email, phone=patient.user.phone,
            date_of_birth=patient.date_of_birth, gender=patient.gender, blood_group=patient.blood_group,
            last_appointment_at=last,
        ))
    return out


def patient_details(db: Session, doctor: Doctor, patient_id: uuid.UUID, ip: str | None) -> dict:
    """Server-side authorization: access exists only through the patient's own sharing consent."""
    ensure_doctor_can_access_patient(db, doctor.id, patient_id)
    patient = patient_repository.get_by_id(db, patient_id)
    if not patient:
        raise NotFoundError("Patient not found")
    user = user_repository.get_by_id(db, patient.user_id)
    records = health_repository.list_records(db, patient.id, limit=200)
    preds = prediction_repository.list_for_patient(db, patient.id, limit=20)
    record_audit(db, doctor.user_id, "doctor.viewed_patient_records", "patient", patient.id, ip, commit=True)
    return {
        "patient": {**PatientOut.model_validate(patient).model_dump(mode="json"),
                    "full_name": user.full_name, "email": user.email, "phone": user.phone},
        "health_records": [HealthRecordOut.model_validate(r).model_dump(mode="json") for r in records],
        "predictions": [PredictionOut.model_validate(p).model_dump(mode="json") for p in preds],
    }


def dashboard_summary(db: Session, doctor: Doctor) -> dict:
    appts = appointment_repository.list_for_doctor(db, doctor.id)
    now = utcnow()
    counts = appointment_repository.count_by_status(db, doctor_id=doctor.id)
    upcoming = [a for a in appts if a.status == "accepted" and appointment_service.aware(a.scheduled_at) >= now]
    upcoming.sort(key=lambda a: a.scheduled_at)
    return {
        "verification_status": doctor.verification_status,
        "pending_requests": counts.get("pending", 0),
        "accepted": counts.get("accepted", 0),
        "completed": counts.get("completed", 0),
        "authorized_patients": len(appointment_repository.authorized_patients_for_doctor(db, doctor.id)),
        "upcoming_appointments": [appointment_service.to_out(a).model_dump(mode="json") for a in upcoming[:5]],
    }
