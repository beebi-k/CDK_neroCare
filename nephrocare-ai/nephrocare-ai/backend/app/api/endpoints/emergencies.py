from fastapi import APIRouter, Depends, Request
from sqlalchemy.orm import Session

from app.core.dependencies import client_ip, get_current_patient, get_db, require_roles
from app.models.patient import Patient
from app.models.user import ROLE_PATIENT, User
from app.schemas.emergency_schema import EmergencyEventOut, EmergencyScreenRequest, EmergencyScreenResponse
from app.services import emergency_service

router = APIRouter(prefix="/emergencies", tags=["Emergency"])


@router.get("/contacts")
def contacts():
    """Public: emergency numbers must be reachable without logging in."""
    return {"numbers": emergency_service.EMERGENCY_NUMBERS, "disclaimer": emergency_service.DISCLAIMER}


@router.get("/symptoms")
def symptoms(_: User = Depends(require_roles(ROLE_PATIENT))):
    return emergency_service.list_symptoms()


@router.post("/screen", response_model=EmergencyScreenResponse)
def screen(payload: EmergencyScreenRequest, request: Request, user: User = Depends(require_roles(ROLE_PATIENT)),
           patient: Patient = Depends(get_current_patient), db: Session = Depends(get_db)):
    return emergency_service.screen(
        db, patient, user.id, payload.symptoms, payload.systolic_bp, payload.potassium,
        payload.latitude, payload.longitude, client_ip(request),
    )


@router.get("", response_model=list[EmergencyEventOut])
def history(patient: Patient = Depends(get_current_patient), db: Session = Depends(get_db)):
    return emergency_service.history(db, patient)
