import uuid
from datetime import datetime

from sqlalchemy.orm import Session

from app.core.exceptions import BadRequestError, ConflictError, NotFoundError, PermissionDeniedError
from app.core.security import ensure_aware, utcnow
from app.models.appointment import (
    STATUS_ACCEPTED, STATUS_CANCELLED, STATUS_COMPLETED, STATUS_PENDING, STATUS_REJECTED, Appointment,
)
from app.models.doctor import VERIFY_APPROVED, Doctor
from app.models.patient import Patient
from app.repositories import appointment_repository, doctor_repository
from app.schemas.appointment_schema import (
    AppointmentCreate, AppointmentOut, AppointmentStatusUpdate, ConsultationCreate,
)
from app.services.admin_service import record_audit

aware = ensure_aware

# who may move an appointment to which status, from which status
DOCTOR_TRANSITIONS = {
    STATUS_ACCEPTED: {STATUS_PENDING},
    STATUS_REJECTED: {STATUS_PENDING},
    STATUS_CANCELLED: {STATUS_PENDING, STATUS_ACCEPTED},
    STATUS_COMPLETED: {STATUS_ACCEPTED},
}
PATIENT_TRANSITIONS = {STATUS_CANCELLED: {STATUS_PENDING, STATUS_ACCEPTED}}


def to_out(a: Appointment) -> AppointmentOut:
    return AppointmentOut(
        id=a.id, patient_id=a.patient_id, doctor_id=a.doctor_id,
        patient_name=a.patient.user.full_name if a.patient and a.patient.user else None,
        doctor_name=a.doctor.user.full_name if a.doctor and a.doctor.user else None,
        doctor_specialization=a.doctor.specialization if a.doctor else None,
        scheduled_at=a.scheduled_at, duration_minutes=a.duration_minutes, reason=a.reason, status=a.status,
        share_records=a.share_records, status_note=a.status_note, has_consultation=a.consultation is not None,
        created_at=a.created_at,
    )


def create(db: Session, patient: Patient, user_id, data: AppointmentCreate, ip: str | None) -> AppointmentOut:
    doctor = doctor_repository.get_by_id(db, data.doctor_id)
    if not doctor or doctor.verification_status != VERIFY_APPROVED or not doctor.user.is_active:
        raise NotFoundError("Doctor not found or not available")
    if appointment_repository.has_conflict(db, doctor_id=doctor.id, start=data.scheduled_at, minutes=30):
        raise ConflictError("The doctor already has an appointment around this time. Please choose another slot.")
    if appointment_repository.has_conflict(db, patient_id=patient.id, start=data.scheduled_at, minutes=30):
        raise ConflictError("You already have an appointment around this time.")
    appt = appointment_repository.create(
        db, patient_id=patient.id, doctor_id=doctor.id, scheduled_at=data.scheduled_at, reason=data.reason,
        share_records=data.share_records, status=STATUS_PENDING,
    )
    record_audit(db, user_id, "appointment.requested", "appointment", appt.id, ip)
    db.commit()
    return to_out(appointment_repository.get(db, appt.id))


def _get_owned(db: Session, appointment_id: uuid.UUID, *, patient: Patient | None = None, doctor: Doctor | None = None) -> Appointment:
    appt = appointment_repository.get(db, appointment_id)
    if not appt:
        raise NotFoundError("Appointment not found")
    if patient is not None and appt.patient_id != patient.id:
        raise NotFoundError("Appointment not found")  # do not reveal other patients' appointments
    if doctor is not None and appt.doctor_id != doctor.id:
        raise NotFoundError("Appointment not found")
    return appt


def list_for_patient(db: Session, patient: Patient, status: str | None):
    return [to_out(a) for a in appointment_repository.list_for_patient(db, patient.id, status)]


def list_for_doctor(db: Session, doctor: Doctor, status: str | None):
    return [to_out(a) for a in appointment_repository.list_for_doctor(db, doctor.id, status)]


def update_status(db: Session, appointment_id, data: AppointmentStatusUpdate, user_id, ip,
                  *, patient: Patient | None = None, doctor: Doctor | None = None) -> AppointmentOut:
    appt = _get_owned(db, appointment_id, patient=patient, doctor=doctor)
    table = DOCTOR_TRANSITIONS if doctor is not None else PATIENT_TRANSITIONS
    allowed_from = table.get(data.status)
    if allowed_from is None:
        raise PermissionDeniedError("You cannot set this status")
    if appt.status not in allowed_from:
        raise BadRequestError(f"An appointment that is '{appt.status}' cannot be changed to '{data.status}'")
    if data.status == STATUS_ACCEPTED:
        if aware(appt.scheduled_at) < utcnow():
            raise BadRequestError("This appointment time has already passed")
        if appointment_repository.has_conflict(db, doctor_id=appt.doctor_id, start=aware(appt.scheduled_at),
                                               minutes=appt.duration_minutes, exclude_id=appt.id):
            raise ConflictError("You already have another appointment at this time")
    if data.status == STATUS_COMPLETED and aware(appt.scheduled_at) > utcnow():
        raise BadRequestError("An appointment can only be completed once its time has started")
    appt.status = data.status
    appt.status_note = data.note
    record_audit(db, user_id, f"appointment.{data.status}", "appointment", appt.id, ip)
    db.commit()
    return to_out(appointment_repository.get(db, appt.id))


def update_sharing(db: Session, patient: Patient, appointment_id, share: bool, user_id, ip) -> AppointmentOut:
    appt = _get_owned(db, appointment_id, patient=patient)
    appt.share_records = share
    record_audit(db, user_id, "appointment.sharing_enabled" if share else "appointment.sharing_revoked",
                 "appointment", appt.id, ip)
    db.commit()
    return to_out(appointment_repository.get(db, appt.id))


def add_consultation(db: Session, doctor: Doctor, appointment_id, data: ConsultationCreate, user_id, ip):
    appt = _get_owned(db, appointment_id, doctor=doctor)
    if appt.status not in (STATUS_ACCEPTED, STATUS_COMPLETED):
        raise BadRequestError("Consultation notes can only be recorded for accepted appointments")
    existing = appointment_repository.get_consultation(db, appt.id)
    fields = data.model_dump()
    if existing:
        for k, v in fields.items():
            setattr(existing, k, v)
        cons = existing
    else:
        cons = appointment_repository.create_consultation(
            db, appointment_id=appt.id, doctor_id=doctor.id, patient_id=appt.patient_id, **fields
        )
    if appt.status == STATUS_ACCEPTED and aware(appt.scheduled_at) <= utcnow():
        appt.status = STATUS_COMPLETED
    record_audit(db, user_id, "consultation.recorded", "appointment", appt.id, ip)
    db.commit()
    return cons


def get_consultation(db: Session, appointment_id, *, patient: Patient | None = None, doctor: Doctor | None = None):
    appt = _get_owned(db, appointment_id, patient=patient, doctor=doctor)
    cons = appointment_repository.get_consultation(db, appt.id)
    if not cons:
        raise NotFoundError("No consultation has been recorded for this appointment")
    return cons


def list_all(db: Session, status: str | None):
    return [to_out(a) for a in appointment_repository.list_all(db, status)]
