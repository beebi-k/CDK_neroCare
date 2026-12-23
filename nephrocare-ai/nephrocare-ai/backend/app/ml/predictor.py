from __future__ import annotations

from app.ml.explainability import explain_instance
from app.ml.model_loader import load_bundle
from app.ml.preprocessing import FEATURE_NAMES, to_dataframe

DISCLAIMER = (
    "This is a machine-learning screening estimate, not a medical diagnosis. "
    "A low estimate does not rule out kidney disease. Please discuss your results with a doctor."
)


def risk_level(p: float) -> str:
    if p < 0.30:
        return "low"
    if p < 0.70:
        return "moderate"
    return "high"


def predict(features: dict) -> dict:
    bundle = load_bundle()
    X = to_dataframe([features])
    proba = float(bundle["pipeline"].predict_proba(X)[0, 1])
    explanation, method = explain_instance(bundle, X)
    missing = [n for n in FEATURE_NAMES if X[n].isna().iloc[0]]
    level = risk_level(proba)
    return {
        "probability": round(proba, 4),
        "screening_result": "elevated_risk" if proba >= 0.5 else "lower_risk",
        "risk_level": level,
        "model_name": bundle["model_name"],
        "model_version": bundle["model_version"],
        "explanation": explanation,
        "explanation_method": method,
        "missing_features": missing,
        "disclaimer": DISCLAIMER,
    }
