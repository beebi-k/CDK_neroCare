import uuid
from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field


class EmergencyScreenRequest(BaseModel):
    symptoms: list[str] = Field(default_factory=list, max_length=30)
    systolic_bp: int | None = Field(default=None, ge=50, le=300)
    potassium: float | None = Field(default=None, ge=1.5, le=9)
    latitude: float | None = Field(default=None, ge=-90, le=90)
    longitude: float | None = Field(default=None, ge=-180, le=180)


class EmergencyScreenResponse(BaseModel):
    id: uuid.UUID
    severity: str
    title: str
    advice: str
    matched: list[dict]
    emergency_number: str = "112"
    disclaimer: str


class EmergencyEventOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: uuid.UUID
    symptoms: list
    severity: str
    advice: str
    created_at: datetime


class AIChatMessage(BaseModel):
    role: str = Field(pattern="^(user|assistant)$")
    content: str = Field(max_length=4000)


class AIChatRequest(BaseModel):
    message: str = Field(min_length=1, max_length=2000)
    language: str = Field(default="en", pattern="^(en|hi|te)$")
    history: list[AIChatMessage] = Field(default_factory=list, max_length=20)
    context: str | None = Field(default=None, max_length=4000, description="Pasted report text to explain")
    include_latest_record: bool = False


class AIChatResponse(BaseModel):
    reply: str
    disclaimer: str
