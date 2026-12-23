import uuid
from datetime import datetime
from typing import Any

from pydantic import BaseModel, ConfigDict, Field, create_model

from app.ml.preprocessing import FEATURE_SPECS


def _build_request_model():
    fields: dict[str, Any] = {}
    for f in FEATURE_SPECS:
        if f["type"] == "number":
            default = ... if f["required"] else None
            ann = float if f["required"] else (float | None)
            fields[f["name"]] = (ann, Field(default, ge=f["min"], le=f["max"], description=f"{f['label']} ({f['unit']})"))
        else:
            fields[f["name"]] = (bool | None, Field(None, description=f["label"]))
    return create_model("PredictionRequest", **fields)


PredictionRequest = _build_request_model()


class ContributionOut(BaseModel):
    feature: str
    label: str
    value: float | None = None
    contribution: float
    direction: str


class PredictionOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: uuid.UUID
    input_features: dict
    probability: float
    screening_result: str
    risk_level: str
    model_name: str
    model_version: str
    explanation: list[dict] | None = None
    created_at: datetime
    disclaimer: str = (
        "This is a machine-learning screening estimate, not a medical diagnosis. "
        "A low estimate does not rule out kidney disease. Please discuss your results with a doctor."
    )
    missing_features: list[str] = []
