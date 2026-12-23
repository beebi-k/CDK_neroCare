import uuid

from fastapi import APIRouter, Depends, Query, Request
from sqlalchemy.orm import Session

from app.core.dependencies import (
    client_ip, get_current_patient, get_db, get_verified_doctor, require_roles,
)
from app.models.doctor import Doctor
from app.models.patient import Patient
from app.models.user import ROLE_DOCTOR, ROLE_PATIENT, User
from app.schemas.appointment_schema import (
    AppointmentCreate, AppointmentOut, AppointmentStatusUpdate, ConsultationCreate, ConsultationOut, SharingUpdate,
)
from app.services import appointment_service

router = APIRouter(prefix="/appointments", tags=["Appointments"])


@router.post("", response_model=AppointmentOut, status_code=201)
def request_appointment(payload: AppointmentCreate, request: Request, user: User = Depends(require_roles(ROLE_PATIENT)),
                        patient: Patient = Depends(get_current_patient), db: Session = Depends(get_db)):
    return appointment_service.create(db, patient, user.id, payload, client_ip(request))


@router.get("", response_model=list[AppointmentOut])
def list_appointments(status: str | None = Query(default=None, pattern="^(pending|accepted|rejected|cancelled|completed)$"),
                      user: User = Depends(require_roles(ROLE_PATIENT, ROLE_DOCTOR)), db: Session = Depends(get_db)):
    """Role-aware: patients see their own appointments, verified doctors see theirs."""
    if user.role == ROLE_PATIENT:
        return appointment_service.list_for_patient(db, user.patient, status)
    from app.core.permissions import ensure_doctor_approved
    return appointment_service.list_for_doctor(db, ensure_doctor_approved(user.doctor), status)


@router.patch("/{appointment_id}/status", response_model=AppointmentOut)
def update_status(appointment_id: uuid.UUID, payload: AppointmentStatusUpdate, request: Request,
                  user: User = Depends(require_roles(ROLE_PATIENT, ROLE_DOCTOR)), db: Session = Depends(get_db)):
    from app.core.permissions import ensure_doctor_approved
    ip = client_ip(request)
    if user.role == ROLE_PATIENT:
        return appointment_service.update_status(db, appointment_id, payload, user.id, ip, patient=user.patient)
    return appointment_service.update_status(db, appointment_id, payload, user.id, ip, doctor=ensure_doctor_approved(user.doctor))


@router.patch("/{appointment_id}/sharing", response_model=AppointmentOut)
def update_sharing(appointment_id: uuid.UUID, payload: SharingUpdate, request: Request,
                   user: User = Depends(require_roles(ROLE_PATIENT)), patient: Patient = Depends(get_current_patient),
                   db: Session = Depends(get_db)):
    return appointment_service.update_sharing(db, patient, appointment_id, payload.share_records, user.id, client_ip(request))


@router.post("/{appointment_id}/consultation", response_model=ConsultationOut, status_code=201)
def record_consultation(appointment_id: uuid.UUID, payload: ConsultationCreate, request: Request,
                        user: User = Depends(require_roles(ROLE_DOCTOR)), doctor: Doctor = Depends(get_verified_doctor),
                        db: Session = Depends(get_db)):
    return appointment_service.add_consultation(db, doctor, appointment_id, payload, user.id, client_ip(request))


@router.get("/{appointment_id}/consultation", response_model=ConsultationOut)
def get_consultation(appointment_id: uuid.UUID, user: User = Depends(require_roles(ROLE_PATIENT, ROLE_DOCTOR)),
                     db: Session = Depends(get_db)):
    from app.core.permissions import ensure_doctor_approved
    if user.role == ROLE_PATIENT:
        return appointment_service.get_consultation(db, appointment_id, patient=user.patient)
    return appointment_service.get_consultation(db, appointment_id, doctor=ensure_doctor_approved(user.doctor))
