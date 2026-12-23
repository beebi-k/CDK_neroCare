import uuid
from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field, field_validator

from app.schemas.doctor_schema import DoctorOut
from app.schemas.patient_schema import PatientOut
from app.utils.validators import validate_password_strength, validate_phone


class UserOut(BaseModel):
    """Never contains password_hash."""
    model_config = ConfigDict(from_attributes=True)
    id: uuid.UUID
    full_name: str
    email: str
    phone: str | None = None
    role: str
    is_active: bool
    email_verified: bool
    created_at: datetime
    patient: PatientOut | None = None
    doctor: DoctorOut | None = None


class UserUpdate(BaseModel):
    full_name: str | None = Field(default=None, min_length=2, max_length=120)
    phone: str | None = None
    _phone = field_validator("phone")(validate_phone)


class ChangePasswordRequest(BaseModel):
    current_password: str
    new_password: str
    _pw = field_validator("new_password")(validate_password_strength)


class UserListItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: uuid.UUID
    full_name: str
    email: str
    phone: str | None = None
    role: str
    is_active: bool
    email_verified: bool
    created_at: datetime
