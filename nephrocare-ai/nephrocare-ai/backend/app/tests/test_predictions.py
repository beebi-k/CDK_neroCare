import pytest

from app.ml.model_loader import model_available
from app.tests.conftest import auth_headers, register_patient

pytestmark = pytest.mark.skipif(not model_available(), reason="run `python -m app.ml.train` first")

SICK = {"age": 63, "systolic_bp": 160, "albumin": 3, "blood_glucose": 190, "blood_urea": 120, "serum_creatinine": 6.5,
        "sodium": 133, "potassium": 5.4, "hemoglobin": 8.9, "hypertension": True, "diabetes_mellitus": True,
        "anemia": True, "pedal_edema": True, "poor_appetite": True}
HEALTHY = {"age": 30, "systolic_bp": 118, "albumin": 0, "blood_glucose": 95, "blood_urea": 26, "serum_creatinine": 0.8,
           "sodium": 140, "potassium": 4.1, "hemoglobin": 14.8, "hypertension": False, "diabetes_mellitus": False,
           "anemia": False, "pedal_edema": False, "poor_appetite": False}


def test_model_info_and_prediction_flow(client):
    register_patient(client)
    h = auth_headers(client, "patient@test.dev")
    info = client.get("/api/v1/predictions/model-info", headers=h).json()
    assert len(info["features"]) == 14 and "roc_auc" in info["metrics"] and info["data_source"]

    sick = client.post("/api/v1/predictions", json=SICK, headers=h)
    assert sick.status_code == 201, sick.text
    s = sick.json()
    assert s["risk_level"] == "high" and s["probability"] > 0.7
    assert s["explanation"] and {"feature", "contribution", "direction"} <= set(s["explanation"][0])
    assert "not a medical diagnosis" in s["disclaimer"]

    healthy = client.post("/api/v1/predictions", json=HEALTHY, headers=h).json()
    assert healthy["probability"] < 0.3 and healthy["risk_level"] == "low"

    hist = client.get("/api/v1/predictions", headers=h).json()
    assert len(hist) == 2
    assert client.get(f"/api/v1/predictions/{s['id']}", headers=h).status_code == 200


def test_partial_input_and_validation(client):
    register_patient(client)
    h = auth_headers(client, "patient@test.dev")
    minimal = {"age": 50, "blood_urea": 60, "serum_creatinine": 3.0, "hemoglobin": 10.5}
    r = client.post("/api/v1/predictions", json=minimal, headers=h)
    assert r.status_code == 201 and "sodium" in r.json()["missing_features"]
    assert client.post("/api/v1/predictions", json={"age": 50}, headers=h).status_code == 422
    assert client.post("/api/v1/predictions", json={**minimal, "serum_creatinine": 500}, headers=h).status_code == 422


def test_predictions_are_private(client):
    register_patient(client, "a@test.dev")
    register_patient(client, "b@test.dev")
    ha, hb = auth_headers(client, "a@test.dev"), auth_headers(client, "b@test.dev")
    pid = client.post("/api/v1/predictions", json=SICK, headers=ha).json()["id"]
    assert client.get("/api/v1/predictions", headers=hb).json() == []
    assert client.get(f"/api/v1/predictions/{pid}", headers=hb).status_code == 404
