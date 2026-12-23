from sqlalchemy.orm import Session

from app.core.security import utcnow
from app.models.patient import Patient
from app.models.user import User
from app.repositories import appointment_repository, health_repository, prediction_repository, user_repository
from app.schemas.health_schema import HealthRecordOut
from app.schemas.patient_schema import PatientUpdate
from app.services import appointment_service


def update_profile(db: Session, user: User, patient: Patient, data: PatientUpdate) -> User:
    payload = data.model_dump(exclude_unset=True)
    if payload.get("full_name"):
        user.full_name = " ".join(payload.pop("full_name").split())
    else:
        payload.pop("full_name", None)
    if "phone" in payload:
        user.phone = payload.pop("phone")
    for k, v in payload.items():
        setattr(patient, k, v)
    db.commit()
    return user_repository.get_by_id(db, user.id)


def dashboard_summary(db: Session, patient: Patient) -> dict:
    latest = health_repository.latest_record(db, patient.id)
    preds = prediction_repository.list_for_patient(db, patient.id, limit=5)
    upcoming = appointment_repository.upcoming_for_patient(db, patient.id, utcnow())
    return {
        "latest_record": HealthRecordOut.model_validate(latest).model_dump(mode="json") if latest else None,
        "record_count": health_repository.count_records(db, patient.id),
        "report_count": health_repository.count_reports(db, patient.id),
        "prediction_count": len(prediction_repository.list_for_patient(db, patient.id, limit=1000)),
        "last_prediction": (
            {"id": str(preds[0].id), "risk_level": preds[0].risk_level, "probability": preds[0].probability,
             "created_at": preds[0].created_at.isoformat()} if preds else None
        ),
        "recent_predictions": [
            {"id": str(p.id), "risk_level": p.risk_level, "probability": p.probability,
             "screening_result": p.screening_result, "created_at": p.created_at.isoformat()} for p in preds
        ],
        "upcoming_appointments": [
            appointment_service.to_out(a).model_dump(mode="json") for a in upcoming
        ],
    }
