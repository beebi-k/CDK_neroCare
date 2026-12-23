import uuid

from sqlalchemy.orm import Session

from app.core.exceptions import NotFoundError
from app.ml import predictor
from app.ml.model_loader import get_model_info
from app.ml.preprocessing import FEATURE_SPECS
from app.models.patient import Patient
from app.repositories import prediction_repository
from app.services.admin_service import record_audit


def model_info() -> dict:
    return {"features": FEATURE_SPECS, **get_model_info()}


def run_prediction(db: Session, patient: Patient, user_id, features: dict, ip: str | None) -> dict:
    result = predictor.predict(features)
    stored_inputs = {k: v for k, v in features.items() if v is not None}
    pred = prediction_repository.create(
        db, patient_id=patient.id, input_features=stored_inputs, probability=result["probability"],
        screening_result=result["screening_result"], risk_level=result["risk_level"],
        model_name=result["model_name"], model_version=result["model_version"], explanation=result["explanation"],
    )
    record_audit(db, user_id, "prediction.created", "prediction", pred.id, ip, {"risk": result["risk_level"]})
    db.commit()
    db.refresh(pred)
    return {
        "id": pred.id, "input_features": stored_inputs, "probability": pred.probability,
        "screening_result": pred.screening_result, "risk_level": pred.risk_level,
        "model_name": pred.model_name, "model_version": pred.model_version, "explanation": pred.explanation,
        "created_at": pred.created_at, "disclaimer": result["disclaimer"], "missing_features": result["missing_features"],
    }


def get_prediction(db: Session, patient: Patient, prediction_id: uuid.UUID):
    p = prediction_repository.get_for_patient(db, prediction_id, patient.id)
    if not p:
        raise NotFoundError("Prediction not found")
    return p
