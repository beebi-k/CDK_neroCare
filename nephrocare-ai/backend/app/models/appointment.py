import uuid
from datetime import date, datetime

from sqlalchemy import (
    Boolean, CheckConstraint, Date, DateTime, ForeignKey, Integer, String, Text, Uuid,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database.base import Base, TimestampMixin, UUIDMixin

STATUS_PENDING, STATUS_ACCEPTED, STATUS_REJECTED = "pending", "accepted", "rejected"
STATUS_CANCELLED, STATUS_COMPLETED = "cancelled", "completed"
ACTIVE_STATUSES = (STATUS_PENDING, STATUS_ACCEPTED)


class Appointment(UUIDMixin, TimestampMixin, Base):
    __tablename__ = "appointments"
    __table_args__ = (
        CheckConstraint(
            "status in ('pending','accepted','rejected','cancelled','completed')", name="ck_appt_status"
        ),
    )

    patient_id: Mapped[uuid.UUID] = mapped_column(
        Uuid, ForeignKey("patients.id", ondelete="CASCADE"), nullable=False, index=True
    )
    doctor_id: Mapped[uuid.UUID] = mapped_column(
        Uuid, ForeignKey("doctors.id", ondelete="CASCADE"), nullable=False, index=True
    )
    scheduled_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, index=True)
    duration_minutes: Mapped[int] = mapped_column(Integer, default=30, nullable=False)
    reason: Mapped[str] = mapped_column(Text, nullable=False)
    status: Mapped[str] = mapped_column(String(20), default=STATUS_PENDING, nullable=False, index=True)
    # Patient consent: lets the doctor see this patient's records / predictions
    share_records: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    status_note: Mapped[str | None] = mapped_column(Text)

    patient = relationship("Patient")
    doctor = relationship("Doctor")
    consultation = relationship("Consultation", back_populates="appointment", uselist=False)


class Consultation(UUIDMixin, TimestampMixin, Base):
    __tablename__ = "consultations"

    appointment_id: Mapped[uuid.UUID] = mapped_column(
        Uuid, ForeignKey("appointments.id", ondelete="CASCADE"), unique=True, nullable=False
    )
    doctor_id: Mapped[uuid.UUID] = mapped_column(Uuid, ForeignKey("doctors.id", ondelete="CASCADE"), nullable=False)
    patient_id: Mapped[uuid.UUID] = mapped_column(Uuid, ForeignKey("patients.id", ondelete="CASCADE"), nullable=False)
    notes: Mapped[str] = mapped_column(Text, nullable=False)
    diagnosis_summary: Mapped[str | None] = mapped_column(Text)
    advice: Mapped[str | None] = mapped_column(Text)
    follow_up_date: Mapped[date | None] = mapped_column(Date)

    appointment = relationship("Appointment", back_populates="consultation")
