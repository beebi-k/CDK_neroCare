"""Rule-based red-flag screening. Deliberately independent of the ML model.

The rules below are conservative and intended to be reviewed by a nephrologist before any real use.
The result NEVER tells a user they are 'safe'.
"""
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.emergency import EmergencyEvent
from app.models.patient import Patient
from app.services.admin_service import record_audit

DISCLAIMER = (
    "This checklist cannot diagnose or rule out an emergency. If you feel very unwell or are worried, "
    "call 112 or go to the nearest emergency department. It is not a substitute for medical care."
)

EMERGENCY_NUMBERS = [
    {"label": "National Emergency Number (India)", "number": "112", "note": "Police, fire, ambulance - all India"},
    {"label": "Ambulance", "number": "108", "note": "Available in many states; availability varies"},
    {"label": "Ambulance (alternative)", "number": "102", "note": "Patient transport in several states; availability varies"},
]

# key -> (label, severity)
SYMPTOMS: dict[str, tuple[str, str]] = {
    "chest_pain": ("Chest pain or pressure", "emergency"),
    "severe_breathlessness": ("Severe shortness of breath / cannot speak full sentences", "emergency"),
    "confusion": ("New confusion, extreme drowsiness or unresponsiveness", "emergency"),
    "seizure": ("Seizure / fit", "emergency"),
    "fainting": ("Fainting or collapse", "emergency"),
    "no_urine": ("No urine passed for 12 hours or more", "emergency"),
    "irregular_heartbeat": ("Very slow, very fast or irregular heartbeat with weakness", "emergency"),
    "vomiting_blood": ("Vomiting blood or black stools", "emergency"),
    "rapid_swelling": ("Rapid swelling of face, legs or whole body", "urgent"),
    "reduced_urine": ("Much less urine than usual", "urgent"),
    "persistent_vomiting": ("Vomiting / diarrhoea and unable to keep fluids down", "urgent"),
    "severe_weakness": ("Severe muscle weakness or cramps", "urgent"),
    "blood_in_urine": ("Blood in urine", "urgent"),
    "severe_headache_high_bp": ("Severe headache with very high blood pressure", "urgent"),
    "missed_dialysis": ("Missed a dialysis session and feeling unwell", "urgent"),
    "fatigue": ("Unusual tiredness", "monitor"),
    "itching": ("Persistent itching", "monitor"),
    "mild_swelling": ("Mild ankle or eyelid swelling", "monitor"),
    "foamy_urine": ("Foamy urine", "monitor"),
    "loss_of_appetite": ("Loss of appetite or nausea", "monitor"),
}
_RANK = {"emergency": 3, "urgent": 2, "monitor": 1}

ADVICE = {
    "emergency": ("Seek emergency care now",
                  "Your answers include symptoms that can be serious in people with kidney problems. Call 112 immediately or have someone take you to the nearest emergency department. Do not drive yourself."),
    "urgent": ("Get medical help today",
               "Your answers include symptoms that need prompt medical assessment. Contact your nephrologist or visit a hospital today. If symptoms get worse or you develop any emergency symptom, call 112."),
    "monitor": ("Contact your doctor",
                "These symptoms can be related to kidney problems but are also common in other conditions. Please arrange a consultation with your doctor or nephrologist and mention these symptoms. If anything gets worse, seek urgent care."),
    "none": ("This check cannot rule out a problem",
             "No red-flag symptoms were selected, but this does not mean you are safe or that nothing is wrong. If you feel unwell or are worried, contact your doctor or call 112."),
}


def list_symptoms() -> list[dict]:
    return [{"key": k, "label": v[0], "severity": v[1]} for k, v in SYMPTOMS.items()]


def screen(db: Session, patient: Patient, user_id, symptoms: list[str], systolic_bp, potassium, lat, lng, ip) -> dict:
    matched = []
    for key in dict.fromkeys(symptoms):  # de-duplicate, keep order
        if key in SYMPTOMS:
            matched.append({"key": key, "label": SYMPTOMS[key][0], "severity": SYMPTOMS[key][1]})
    if potassium is not None and potassium >= 6.0:
        matched.append({"key": "high_potassium", "label": f"Reported potassium {potassium} mmol/L (6.0 or above can affect the heart)", "severity": "emergency"})
    elif potassium is not None and potassium >= 5.5:
        matched.append({"key": "raised_potassium", "label": f"Reported potassium {potassium} mmol/L (above 5.5)", "severity": "urgent"})
    if systolic_bp is not None and systolic_bp >= 180:
        has_neuro = any(m["key"] in ("severe_headache_high_bp", "chest_pain", "confusion", "severe_breathlessness") for m in matched)
        matched.append({"key": "very_high_bp", "label": f"Reported systolic blood pressure {systolic_bp} mmHg",
                        "severity": "emergency" if has_neuro else "urgent"})

    severity = max((m["severity"] for m in matched), key=lambda s: _RANK[s], default="none")
    title, advice = ADVICE[severity]
    event = EmergencyEvent(
        patient_id=patient.id, symptoms=[m["key"] for m in matched], severity=severity if severity != "none" else "monitor",
        advice=advice, latitude=lat, longitude=lng,
    )
    db.add(event)
    db.flush()
    record_audit(db, user_id, f"emergency.screened.{severity}", "emergency", event.id, ip)
    db.commit()
    return {"id": event.id, "severity": severity, "title": title, "advice": advice, "matched": matched,
            "emergency_number": "112", "disclaimer": DISCLAIMER}


def history(db: Session, patient: Patient, limit: int = 30):
    return list(db.scalars(
        select(EmergencyEvent).where(EmergencyEvent.patient_id == patient.id).order_by(EmergencyEvent.created_at.desc()).limit(limit)
    ))
