from fastapi import APIRouter, Depends, Request
from sqlalchemy.orm import Session

from app.core.dependencies import client_ip, get_current_patient, get_db, rate_limit, require_roles
from app.models.patient import Patient
from app.models.user import ROLE_PATIENT, User
from app.schemas.emergency_schema import AIChatRequest, AIChatResponse
from app.services import ai_service

router = APIRouter(prefix="/ai-assistant", tags=["AI Assistant"])


@router.post("/chat", response_model=AIChatResponse, dependencies=[Depends(rate_limit("ai", 30, 600))])
def chat(payload: AIChatRequest, request: Request, user: User = Depends(require_roles(ROLE_PATIENT)),
         patient: Patient = Depends(get_current_patient), db: Session = Depends(get_db)):
    return ai_service.chat(db, patient, user.id, payload, client_ip(request))
