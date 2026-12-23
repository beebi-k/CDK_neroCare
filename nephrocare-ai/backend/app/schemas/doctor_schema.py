import uuid
from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field


class DoctorOut(BaseModel):
    """Private view (owner / admin)."""
    model_config = ConfigDict(from_attributes=True)
    id: uuid.UUID
    specialization: str
    qualifications: str
    registration_number: str
    experience_years: int
    hospital_affiliation: str | None = None
    city: str | None = None
    bio: str | None = None
    verification_status: str
    verification_note: str | None = None
    verified_at: datetime | None = None


class DoctorPublic(BaseModel):
    """Public view for patients - no registration number or verification notes."""
    id: uuid.UUID
    full_name: str
    specialization: str
    qualifications: str
    experience_years: int
    hospital_affiliation: str | None = None
    city: str | None = None
    bio: str | None = None


class DoctorUpdate(BaseModel):
    full_name: str | None = Field(default=None, min_length=2, max_length=120)
    phone: str | None = None
    specialization: str | None = Field(default=None, min_length=2, max_length=120)
    qualifications: str | None = Field(default=None, min_length=2, max_length=1000)
    experience_years: int | None = Field(default=None, ge=0, le=70)
    hospital_affiliation: str | None = Field(default=None, max_length=200)
    city: str | None = Field(default=None, max_length=100)
    bio: str | None = Field(default=None, max_length=2000)


class VerificationUpdate(BaseModel):
    status: str = Field(pattern="^(approved|rejected|pending)$")
    note: str | None = Field(default=None, max_length=1000)
