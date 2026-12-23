import uuid

from fastapi import APIRouter, Body, Depends, Query, Request
from sqlalchemy.orm import Session

from app.core.dependencies import client_ip, get_current_admin, get_db
from app.models.user import User
from app.repositories import doctor_repository, user_repository
from app.schemas.appointment_schema import AppointmentOut
from app.schemas.doctor_schema import VerificationUpdate
from app.schemas.hospital_schema import HospitalCreate, HospitalOut, HospitalUpdate
from app.schemas.user_schema import UserListItem
from app.services import admin_service, appointment_service, hospital_service
from app.utils.response_utils import MessageResponse, message

router = APIRouter(prefix="/admin", tags=["Admin"], dependencies=[Depends(get_current_admin)])


@router.get("/stats")
def stats(db: Session = Depends(get_db)):
    return admin_service.stats(db)


@router.get("/users")
def list_users(role: str | None = Query(default=None, pattern="^(patient|doctor|admin)$"),
               q: str | None = Query(default=None, max_length=100),
               skip: int = Query(default=0, ge=0), limit: int = Query(default=25, ge=1, le=100),
               db: Session = Depends(get_db)):
    items, total = user_repository.list_users(db, role, q, skip, limit)
    return {"total": total, "items": [UserListItem.model_validate(u).model_dump(mode="json") for u in items]}


@router.patch("/users/{user_id}/active", response_model=UserListItem)
def set_active(user_id: uuid.UUID, request: Request, is_active: bool = Body(embed=True),
               admin: User = Depends(get_current_admin), db: Session = Depends(get_db)):
    return admin_service.set_user_active(db, admin, user_id, is_active, client_ip(request))


@router.get("/doctors")
def list_doctors(status: str | None = Query(default=None, pattern="^(pending|approved|rejected)$"), db: Session = Depends(get_db)):
    out = []
    for d in doctor_repository.list_by_status(db, status):
        out.append({
            "id": str(d.id), "user_id": str(d.user_id), "full_name": d.user.full_name, "email": d.user.email,
            "phone": d.user.phone, "specialization": d.specialization, "qualifications": d.qualifications,
            "registration_number": d.registration_number, "experience_years": d.experience_years,
            "hospital_affiliation": d.hospital_affiliation, "city": d.city,
            "verification_status": d.verification_status, "verification_note": d.verification_note,
            "created_at": d.created_at.isoformat(), "is_active": d.user.is_active,
        })
    return out


@router.patch("/doctors/{doctor_id}/verification")
def verify_doctor(doctor_id: uuid.UUID, payload: VerificationUpdate, request: Request,
                  admin: User = Depends(get_current_admin), db: Session = Depends(get_db)):
    d = admin_service.set_doctor_verification(db, admin, doctor_id, payload.status, payload.note, client_ip(request))
    return {"id": str(d.id), "verification_status": d.verification_status, "verification_note": d.verification_note}


@router.get("/hospitals", response_model=list[HospitalOut])
def list_hospitals(db: Session = Depends(get_db)):
    return hospital_service.admin_list(db)


@router.post("/hospitals", response_model=HospitalOut, status_code=201)
def create_hospital(payload: HospitalCreate, request: Request, admin: User = Depends(get_current_admin), db: Session = Depends(get_db)):
    return hospital_service.to_out(hospital_service.create(db, admin, payload, client_ip(request)))


@router.put("/hospitals/{hospital_id}", response_model=HospitalOut)
def update_hospital(hospital_id: uuid.UUID, payload: HospitalUpdate, request: Request,
                    admin: User = Depends(get_current_admin), db: Session = Depends(get_db)):
    return hospital_service.to_out(hospital_service.update(db, admin, hospital_id, payload, client_ip(request)))


@router.delete("/hospitals/{hospital_id}", response_model=MessageResponse)
def delete_hospital(hospital_id: uuid.UUID, request: Request, admin: User = Depends(get_current_admin), db: Session = Depends(get_db)):
    hospital_service.delete(db, admin, hospital_id, client_ip(request))
    return message("Hospital deleted")


@router.get("/appointments", response_model=list[AppointmentOut])
def list_appointments(status: str | None = Query(default=None, pattern="^(pending|accepted|rejected|cancelled|completed)$"),
                      db: Session = Depends(get_db)):
    return appointment_service.list_all(db, status)


@router.get("/audit-logs")
def audit_logs(action: str | None = Query(default=None, max_length=60), skip: int = Query(default=0, ge=0),
               limit: int = Query(default=50, ge=1, le=200), db: Session = Depends(get_db)):
    return admin_service.list_audit_logs(db, action, skip, limit)
