import uuid
from datetime import date

from fastapi import APIRouter, Depends, File, Form, Query, Request, UploadFile
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session

from app.core.dependencies import client_ip, get_current_patient, get_db, require_roles
from app.models.patient import Patient
from app.models.user import ROLE_PATIENT, User
from app.schemas.health_schema import HealthRecordCreate, HealthRecordOut, HealthRecordUpdate, ReportOut
from app.repositories import health_repository
from app.services import health_service
from app.utils import file_utils
from app.utils.response_utils import MessageResponse, message

router = APIRouter(prefix="/health-records", tags=["Health Records"])
_patient_user = require_roles(ROLE_PATIENT)


# ---------------- reports (declared first so "reports" is not parsed as a record id) ----------------
@router.post("/reports", response_model=ReportOut, status_code=201)
async def upload_report(
    request: Request,
    file: UploadFile = File(...),
    title: str = Form(..., min_length=2, max_length=200),
    report_date: date | None = Form(default=None),
    notes: str | None = Form(default=None, max_length=1000),
    user: User = Depends(_patient_user), patient: Patient = Depends(get_current_patient), db: Session = Depends(get_db),
):
    return await health_service.upload_report(db, patient, user.id, file, title.strip(), report_date, notes, client_ip(request))


@router.get("/reports", response_model=list[ReportOut])
def list_reports(patient: Patient = Depends(get_current_patient), db: Session = Depends(get_db)):
    return health_repository.list_reports(db, patient.id)


@router.get("/reports/{report_id}/download")
def download_report(report_id: uuid.UUID, request: Request, user: User = Depends(_patient_user),
                    patient: Patient = Depends(get_current_patient), db: Session = Depends(get_db)):
    rep = health_service.get_report(db, patient, report_id)
    path = file_utils.report_path(rep.stored_filename)
    if not path.exists():
        from app.core.exceptions import NotFoundError
        raise NotFoundError("The stored file is missing")
    return FileResponse(path, media_type=rep.content_type, filename=rep.original_filename)


@router.delete("/reports/{report_id}", response_model=MessageResponse)
def delete_report(report_id: uuid.UUID, request: Request, user: User = Depends(_patient_user),
                  patient: Patient = Depends(get_current_patient), db: Session = Depends(get_db)):
    health_service.delete_report(db, patient, user.id, report_id, client_ip(request))
    return message("Report deleted")


# ---------------- measurements ----------------
@router.post("", response_model=HealthRecordOut, status_code=201)
def create_record(payload: HealthRecordCreate, request: Request, user: User = Depends(_patient_user),
                  patient: Patient = Depends(get_current_patient), db: Session = Depends(get_db)):
    return health_service.create_record(db, patient, user.id, payload, client_ip(request))


@router.get("", response_model=list[HealthRecordOut])
def list_records(limit: int = Query(default=200, ge=1, le=500), skip: int = Query(default=0, ge=0),
                 patient: Patient = Depends(get_current_patient), db: Session = Depends(get_db)):
    return health_repository.list_records(db, patient.id, limit, skip)


@router.get("/latest", response_model=HealthRecordOut | None)
def latest_record(patient: Patient = Depends(get_current_patient), db: Session = Depends(get_db)):
    return health_repository.latest_record(db, patient.id)


@router.get("/{record_id}", response_model=HealthRecordOut)
def get_record(record_id: uuid.UUID, patient: Patient = Depends(get_current_patient), db: Session = Depends(get_db)):
    return health_service.get_record(db, patient, record_id)


@router.put("/{record_id}", response_model=HealthRecordOut)
def update_record(record_id: uuid.UUID, payload: HealthRecordUpdate, request: Request,
                  user: User = Depends(_patient_user), patient: Patient = Depends(get_current_patient),
                  db: Session = Depends(get_db)):
    return health_service.update_record(db, patient, user.id, record_id, payload, client_ip(request))


@router.delete("/{record_id}", response_model=MessageResponse)
def delete_record(record_id: uuid.UUID, request: Request, user: User = Depends(_patient_user),
                  patient: Patient = Depends(get_current_patient), db: Session = Depends(get_db)):
    health_service.delete_record(db, patient, user.id, record_id, client_ip(request))
    return message("Health record deleted")
