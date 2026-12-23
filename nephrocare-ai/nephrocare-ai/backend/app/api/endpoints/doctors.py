import uuid

from fastapi import APIRouter, Depends, Query, Request
from sqlalchemy.orm import Session

from app.core.dependencies import (
    client_ip, get_current_doctor, get_db, get_verified_doctor, require_roles,
)
from app.models.doctor import Doctor
from app.models.user import ROLE_DOCTOR, ROLE_PATIENT, User
from app.schemas.doctor_schema import DoctorPublic, DoctorUpdate
from app.schemas.patient_schema import PatientSummary
from app.schemas.user_schema import UserOut
from app.services import doctor_service

router = APIRouter(prefix="/doctors", tags=["Doctors"])


# NOTE: fixed paths (/me...) are declared before /{doctor_id}
@router.get("/me", response_model=UserOut)
def my_profile(user: User = Depends(require_roles(ROLE_DOCTOR))):
    return user


@router.put("/me", response_model=UserOut)
def update_my_profile(payload: DoctorUpdate, user: User = Depends(require_roles(ROLE_DOCTOR)),
                      doctor: Doctor = Depends(get_current_doctor), db: Session = Depends(get_db)):
    return doctor_service.update_profile(db, user, doctor, payload)


@router.get("/me/summary")
def my_summary(doctor: Doctor = Depends(get_verified_doctor), db: Session = Depends(get_db)):
    return doctor_service.dashboard_summary(db, doctor)


@router.get("/me/patients", response_model=list[PatientSummary])
def my_patients(doctor: Doctor = Depends(get_verified_doctor), db: Session = Depends(get_db)):
    return doctor_service.my_patients(db, doctor)


@router.get("/me/patients/{patient_id}")
def patient_details(patient_id: uuid.UUID, request: Request, doctor: Doctor = Depends(get_verified_doctor),
                    db: Session = Depends(get_db)):
    return doctor_service.patient_details(db, doctor, patient_id, client_ip(request))


@router.get("", response_model=list[DoctorPublic])
def search_doctors(
    q: str | None = Query(default=None, max_length=100),
    specialization: str | None = Query(default=None, max_length=100),
    city: str | None = Query(default=None, max_length=100),
    skip: int = Query(default=0, ge=0), limit: int = Query(default=20, ge=1, le=50),
    _: User = Depends(require_roles(ROLE_PATIENT, "admin")), db: Session = Depends(get_db),
):
    return doctor_service.search(db, q, specialization, city, skip, limit)


@router.get("/{doctor_id}", response_model=DoctorPublic)
def get_doctor(doctor_id: uuid.UUID, _: User = Depends(require_roles(ROLE_PATIENT, "admin")), db: Session = Depends(get_db)):
    return doctor_service.get_public(db, doctor_id)
