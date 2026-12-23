import uuid

from fastapi import APIRouter, Depends, Query, Request
from sqlalchemy.orm import Session

from app.core.dependencies import client_ip, get_current_patient, get_db, rate_limit, require_roles
from app.models.patient import Patient
from app.models.user import ROLE_PATIENT, User
from app.repositories import prediction_repository
from app.schemas.prediction_schema import PredictionOut, PredictionRequest
from app.services import prediction_service

router = APIRouter(prefix="/predictions", tags=["CKD Prediction"])


@router.get("/model-info")
def model_info(_: User = Depends(require_roles(ROLE_PATIENT))):
    """Feature definitions (used to build the form), model name/version and honest evaluation metrics."""
    return prediction_service.model_info()


@router.post("", response_model=PredictionOut, status_code=201, dependencies=[Depends(rate_limit("predict", 30, 600))])
def create_prediction(payload: PredictionRequest, request: Request, user: User = Depends(require_roles(ROLE_PATIENT)),
                      patient: Patient = Depends(get_current_patient), db: Session = Depends(get_db)):
    return prediction_service.run_prediction(db, patient, user.id, payload.model_dump(), client_ip(request))


@router.get("", response_model=list[PredictionOut])
def history(limit: int = Query(default=50, ge=1, le=200), patient: Patient = Depends(get_current_patient),
            db: Session = Depends(get_db)):
    return prediction_repository.list_for_patient(db, patient.id, limit)


@router.get("/{prediction_id}", response_model=PredictionOut)
def get_prediction(prediction_id: uuid.UUID, patient: Patient = Depends(get_current_patient), db: Session = Depends(get_db)):
    return prediction_service.get_prediction(db, patient, prediction_id)
