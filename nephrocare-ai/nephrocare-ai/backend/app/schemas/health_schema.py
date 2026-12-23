import uuid
from datetime import date, datetime, timedelta, timezone

from pydantic import BaseModel, ConfigDict, Field, computed_field, model_validator


def ckd_stage_from_egfr(egfr: float | None) -> str | None:
    if egfr is None:
        return None
    if egfr >= 90:
        return "G1"
    if egfr >= 60:
        return "G2"
    if egfr >= 45:
        return "G3a"
    if egfr >= 30:
        return "G3b"
    if egfr >= 15:
        return "G4"
    return "G5"


class HealthRecordBase(BaseModel):
    measured_at: datetime | None = None
    systolic_bp: int | None = Field(default=None, ge=50, le=300, description="mmHg")
    diastolic_bp: int | None = Field(default=None, ge=30, le=200, description="mmHg")
    blood_glucose: float | None = Field(default=None, ge=20, le=1000, description="mg/dL")
    serum_creatinine: float | None = Field(default=None, ge=0.1, le=25, description="mg/dL")
    blood_urea: float | None = Field(default=None, ge=1, le=500, description="mg/dL")
    egfr: float | None = Field(default=None, ge=1, le=200, description="mL/min/1.73 m2")
    hemoglobin: float | None = Field(default=None, ge=2, le=25, description="g/dL")
    sodium: float | None = Field(default=None, ge=100, le=180, description="mmol/L")
    potassium: float | None = Field(default=None, ge=1.5, le=9, description="mmol/L")
    urine_albumin: float | None = Field(default=None, ge=0, le=10000, description="mg/L")
    weight_kg: float | None = Field(default=None, ge=2, le=400, description="kg")
    notes: str | None = Field(default=None, max_length=2000)

    @model_validator(mode="after")
    def check(self):
        if self.measured_at and self.measured_at.tzinfo is None:
            self.measured_at = self.measured_at.replace(tzinfo=timezone.utc)
        if self.measured_at and self.measured_at > datetime.now(timezone.utc) + timedelta(days=1):
            raise ValueError("Measurement date cannot be in the future")
        if self.systolic_bp and self.diastolic_bp and self.systolic_bp <= self.diastolic_bp:
            raise ValueError("Systolic pressure must be higher than diastolic pressure")
        return self


MEASUREMENT_FIELDS = [
    "systolic_bp", "diastolic_bp", "blood_glucose", "serum_creatinine", "blood_urea", "egfr",
    "hemoglobin", "sodium", "potassium", "urine_albumin", "weight_kg",
]


class HealthRecordCreate(HealthRecordBase):
    @model_validator(mode="after")
    def at_least_one(self):
        if all(getattr(self, f) is None for f in MEASUREMENT_FIELDS):
            raise ValueError("Enter at least one measurement")
        return self


class HealthRecordUpdate(HealthRecordBase):
    pass


class HealthRecordOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: uuid.UUID
    measured_at: datetime
    systolic_bp: int | None = None
    diastolic_bp: int | None = None
    blood_glucose: float | None = None
    serum_creatinine: float | None = None
    blood_urea: float | None = None
    egfr: float | None = None
    egfr_calculated: bool = False
    hemoglobin: float | None = None
    sodium: float | None = None
    potassium: float | None = None
    urine_albumin: float | None = None
    weight_kg: float | None = None
    notes: str | None = None
    created_at: datetime

    @computed_field
    @property
    def ckd_stage(self) -> str | None:
        return ckd_stage_from_egfr(self.egfr)


class ReportOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: uuid.UUID
    title: str
    report_date: date | None = None
    original_filename: str
    content_type: str
    size_bytes: int
    notes: str | None = None
    created_at: datetime
