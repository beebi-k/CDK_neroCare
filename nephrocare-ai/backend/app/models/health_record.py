import uuid
from datetime import date, datetime

from sqlalchemy import Boolean, Date, DateTime, Float, ForeignKey, Integer, String, Text, Uuid
from sqlalchemy.orm import Mapped, mapped_column

from app.database.base import Base, TimestampMixin, UUIDMixin


class HealthRecord(UUIDMixin, TimestampMixin, Base):
    """One set of measurements taken on a given date. Units are fixed (see schemas.health_schema)."""

    __tablename__ = "health_records"

    patient_id: Mapped[uuid.UUID] = mapped_column(
        Uuid, ForeignKey("patients.id", ondelete="CASCADE"), nullable=False, index=True
    )
    measured_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, index=True)
    systolic_bp: Mapped[int | None] = mapped_column(Integer)  # mmHg
    diastolic_bp: Mapped[int | None] = mapped_column(Integer)  # mmHg
    blood_glucose: Mapped[float | None] = mapped_column(Float)  # mg/dL
    serum_creatinine: Mapped[float | None] = mapped_column(Float)  # mg/dL
    blood_urea: Mapped[float | None] = mapped_column(Float)  # mg/dL
    egfr: Mapped[float | None] = mapped_column(Float)  # mL/min/1.73 m2
    egfr_calculated: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    hemoglobin: Mapped[float | None] = mapped_column(Float)  # g/dL
    sodium: Mapped[float | None] = mapped_column(Float)  # mmol/L
    potassium: Mapped[float | None] = mapped_column(Float)  # mmol/L
    urine_albumin: Mapped[float | None] = mapped_column(Float)  # mg/L
    weight_kg: Mapped[float | None] = mapped_column(Float)  # kg
    notes: Mapped[str | None] = mapped_column(Text)


class MedicalReport(UUIDMixin, TimestampMixin, Base):
    __tablename__ = "medical_reports"

    patient_id: Mapped[uuid.UUID] = mapped_column(
        Uuid, ForeignKey("patients.id", ondelete="CASCADE"), nullable=False, index=True
    )
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    report_date: Mapped[date | None] = mapped_column(Date)
    original_filename: Mapped[str] = mapped_column(String(255), nullable=False)
    stored_filename: Mapped[str] = mapped_column(String(100), unique=True, nullable=False)
    content_type: Mapped[str] = mapped_column(String(100), nullable=False)
    size_bytes: Mapped[int] = mapped_column(Integer, nullable=False)
    notes: Mapped[str | None] = mapped_column(Text)
