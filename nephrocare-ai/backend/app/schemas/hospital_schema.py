import uuid

from pydantic import BaseModel, ConfigDict, Field, field_validator

from app.utils.validators import validate_phone


class HospitalBase(BaseModel):
    name: str = Field(min_length=2, max_length=200)
    address: str = Field(min_length=3, max_length=500)
    city: str = Field(min_length=2, max_length=100)
    state: str | None = Field(default=None, max_length=100)
    phone: str | None = None
    email: str | None = Field(default=None, max_length=255)
    website: str | None = Field(default=None, max_length=300)
    latitude: float | None = Field(default=None, ge=-90, le=90)
    longitude: float | None = Field(default=None, ge=-180, le=180)
    has_nephrology: bool = False
    has_dialysis: bool = False
    emergency_available: bool = False
    services_verified: bool = False
    is_active: bool = True

    _phone = field_validator("phone")(validate_phone)


class HospitalCreate(HospitalBase):
    pass


class HospitalUpdate(HospitalBase):
    pass


class HospitalOut(HospitalBase):
    model_config = ConfigDict(from_attributes=True)
    id: uuid.UUID
    distance_km: float | None = None
    directions_url: str | None = None
