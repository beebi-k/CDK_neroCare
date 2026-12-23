from fastapi import APIRouter, Depends, Request
from sqlalchemy.orm import Session

from app.core.dependencies import client_ip, get_current_user, get_db
from app.models.user import User
from app.schemas.user_schema import ChangePasswordRequest, UserOut, UserUpdate
from app.services import user_service
from app.utils.response_utils import MessageResponse, message

router = APIRouter(prefix="/users", tags=["Users"])


@router.get("/me", response_model=UserOut)
def get_me(user: User = Depends(get_current_user)):
    return user


@router.put("/me", response_model=UserOut)
def update_me(payload: UserUpdate, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return user_service.update_me(db, user, payload)


@router.post("/me/change-password", response_model=MessageResponse)
def change_password(payload: ChangePasswordRequest, request: Request, user: User = Depends(get_current_user),
                    db: Session = Depends(get_db)):
    user_service.change_password(db, user, payload, client_ip(request))
    return message("Password changed. Please log in again on your other devices.")
