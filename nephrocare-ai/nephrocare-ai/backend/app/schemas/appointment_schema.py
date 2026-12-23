import uuid
from datetime import date, datetime, timedelta, timezone
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator


class AppointmentCreate(BaseModel):
    doctor_id: uuid.UUID
    scheduled_at: datetime
    reason: str = Field(min_length=3, max_length=1000)
    share_records: bool = False

    @field_validator("scheduled_at")
    @classmethod
    def in_future(cls, v: datetime) -> datetime:
        if v.tzinfo is None:
            v = v.replace(tzinfo=timezone.utc)
        if v < datetime.now(timezone.utc) + timedelta(minutes=5):
            raise ValueError("Appointment time must be in the future")
        return v


class AppointmentStatusUpdate(BaseModel):
    status: Literal["accepted", "rejected", "cancelled", "completed"]
    note: str | None = Field(default=None, max_length=1000)


class SharingUpdate(BaseModel):
    share_records: bool


class AppointmentOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: uuid.UUID
    patient_id: uuid.UUID
    doctor_id: uuid.UUID
    patient_name: str | None = None
    doctor_name: str | None = None
    doctor_specialization: str | None = None
    scheduled_at: datetime
    duration_minutes: int
    reason: str
    status: str
    share_records: bool
    status_note: str | None = None
    has_consultation: bool = False
    created_at: datetime


class ConsultationCreate(BaseModel):
    notes: str = Field(min_length=3, max_length=5000)
    diagnosis_summary: str | None = Field(default=None, max_length=2000)
    advice: str | None = Field(default=None, max_length=2000)
    follow_up_date: date | None = None


class ConsultationOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: uuid.UUID
    appointment_id: uuid.UUID
    notes: str
    diagnosis_summary: str | None = None
    advice: str | None = None
    follow_up_date: date | None = None
    created_at: datetime
