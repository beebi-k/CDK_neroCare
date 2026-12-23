import uuid
from datetime import date, datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator

from app.utils.validators import validate_blood_group, validate_phone

Gender = Literal["male", "female", "other"]


class PatientOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: uuid.UUID
    date_of_birth: date | None = None
    gender: str | None = None
    blood_group: str | None = None
    medical_history: str | None = None
    emergency_contact_name: str | None = None
    emergency_contact_phone: str | None = None


class PatientUpdate(BaseModel):
    full_name: str | None = Field(default=None, min_length=2, max_length=120)
    phone: str | None = None
    date_of_birth: date | None = None
    gender: Gender | None = None
    blood_group: str | None = None
    medical_history: str | None = Field(default=None, max_length=4000)
    emergency_contact_name: str | None = Field(default=None, max_length=120)
    emergency_contact_phone: str | None = None

    _phone = field_validator("phone", "emergency_contact_phone")(validate_phone)
    _bg = field_validator("blood_group")(validate_blood_group)

    @field_validator("date_of_birth")
    @classmethod
    def dob_valid(cls, v):
        if v and (v > date.today() or v.year < 1900):
            raise ValueError("Enter a valid date of birth")
        return v


class PatientSummary(BaseModel):
    """Used by doctors for patients who shared records with them."""
    id: uuid.UUID
    full_name: str
    email: str
    phone: str | None = None
    date_of_birth: date | None = None
    gender: str | None = None
    blood_group: str | None = None
    last_appointment_at: datetime | None = None
