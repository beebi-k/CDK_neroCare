from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.dependencies import get_current_patient, get_db, require_roles
from app.models.patient import Patient
from app.models.user import ROLE_PATIENT, User
from app.schemas.patient_schema import PatientUpdate
from app.schemas.user_schema import UserOut
from app.services import patient_service

router = APIRouter(prefix="/patients", tags=["Patients"])


@router.get("/me", response_model=UserOut)
def my_profile(user: User = Depends(require_roles(ROLE_PATIENT))):
    return user


@router.put("/me", response_model=UserOut)
def update_my_profile(payload: PatientUpdate, user: User = Depends(require_roles(ROLE_PATIENT)),
                      patient: Patient = Depends(get_current_patient), db: Session = Depends(get_db)):
    return patient_service.update_profile(db, user, patient, payload)


@router.get("/me/summary")
def my_summary(patient: Patient = Depends(get_current_patient), db: Session = Depends(get_db)):
    return patient_service.dashboard_summary(db, patient)
