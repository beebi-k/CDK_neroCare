from sqlalchemy import Boolean, Float, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from app.database.base import Base, TimestampMixin, UUIDMixin


class Hospital(UUIDMixin, TimestampMixin, Base):
    """Admin-curated hospital directory. Service flags are only trusted when services_verified is true."""

    __tablename__ = "hospitals"

    name: Mapped[str] = mapped_column(String(200), nullable=False, index=True)
    address: Mapped[str] = mapped_column(Text, nullable=False)
    city: Mapped[str] = mapped_column(String(100), nullable=False, index=True)
    state: Mapped[str | None] = mapped_column(String(100))
    phone: Mapped[str | None] = mapped_column(String(30))
    email: Mapped[str | None] = mapped_column(String(255))
    website: Mapped[str | None] = mapped_column(String(300))
    latitude: Mapped[float | None] = mapped_column(Float)
    longitude: Mapped[float | None] = mapped_column(Float)
    has_nephrology: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    has_dialysis: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    emergency_available: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    services_verified: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
