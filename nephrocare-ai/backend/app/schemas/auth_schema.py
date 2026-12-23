from datetime import date
from typing import Literal

from pydantic import BaseModel, EmailStr, Field, field_validator, model_validator

from app.schemas.user_schema import UserOut
from app.utils.validators import validate_blood_group, validate_password_strength, validate_phone


class RegisterRequest(BaseModel):
    full_name: str = Field(min_length=2, max_length=120)
    email: EmailStr
    password: str
    phone: str | None = None
    # Only patient/doctor can self-register. 'admin' is rejected by validation.
    role: Literal["patient", "doctor"] = "patient"

    # patient profile
    date_of_birth: date | None = None
    gender: Literal["male", "female", "other"] | None = None
    blood_group: str | None = None
    medical_history: str | None = Field(default=None, max_length=4000)

    # doctor profile
    specialization: str | None = Field(default=None, max_length=120)
    qualifications: str | None = Field(default=None, max_length=1000)
    registration_number: str | None = Field(default=None, max_length=60)
    experience_years: int | None = Field(default=None, ge=0, le=70)
    hospital_affiliation: str | None = Field(default=None, max_length=200)
    city: str | None = Field(default=None, max_length=100)

    _pw = field_validator("password")(validate_password_strength)
    _phone = field_validator("phone")(validate_phone)
    _bg = field_validator("blood_group")(validate_blood_group)

    @field_validator("email")
    @classmethod
    def lower_email(cls, v: str) -> str:
        return v.strip().lower()

    @field_validator("full_name")
    @classmethod
    def strip_name(cls, v: str) -> str:
        return " ".join(v.split())

    @field_validator("date_of_birth")
    @classmethod
    def dob_valid(cls, v):
        if v and (v > date.today() or v.year < 1900):
            raise ValueError("Enter a valid date of birth")
        return v

    @model_validator(mode="after")
    def doctor_fields(self):
        if self.role == "doctor":
            missing = [
                n for n in ("specialization", "qualifications", "registration_number")
                if not getattr(self, n)
            ]
            if missing:
                raise ValueError("Doctors must provide: " + ", ".join(missing))
        return self


class LoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=1, max_length=128)

    @field_validator("email")
    @classmethod
    def lower_email(cls, v: str) -> str:
        return v.strip().lower()


class RegisterResponse(BaseModel):
    message: str
    user: UserOut


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut


class ForgotPasswordRequest(BaseModel):
    email: EmailStr


class ResetPasswordRequest(BaseModel):
    token: str = Field(min_length=10, max_length=200)
    new_password: str
    _pw = field_validator("new_password")(validate_password_strength)


class VerifyEmailRequest(BaseModel):
    token: str = Field(min_length=10, max_length=200)
