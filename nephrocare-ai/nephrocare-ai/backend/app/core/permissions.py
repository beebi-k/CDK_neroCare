"""Authorization rules shared by endpoints and services."""
from sqlalchemy.orm import Session

from app.core.exceptions import PermissionDeniedError
from app.models.doctor import VERIFY_APPROVED, Doctor
from app.repositories import appointment_repository


def ensure_doctor_approved(doctor: Doctor | None) -> Doctor:
    if doctor is None or doctor.verification_status != VERIFY_APPROVED:
        raise PermissionDeniedError("Your doctor account is not verified yet")
    return doctor


def ensure_doctor_can_access_patient(db: Session, doctor_id, patient_id) -> None:
    """Patient-controlled access: only via an accepted/completed appointment with share_records enabled."""
    if not appointment_repository.doctor_has_shared_access(db, doctor_id, patient_id):
        raise PermissionDeniedError("This patient has not shared their records with you")
