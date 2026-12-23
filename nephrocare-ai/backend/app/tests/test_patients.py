from app.tests.conftest import auth_headers, register_patient


def test_patient_profile_update(client):
    register_patient(client)
    h = auth_headers(client, "patient@test.dev")
    r = client.put("/api/v1/patients/me", json={"blood_group": "o+", "gender": "female", "medical_history": "Hypertension",
                                                 "date_of_birth": "1975-01-02", "full_name": "Updated Name"}, headers=h)
    assert r.status_code == 200
    body = r.json()
    assert body["full_name"] == "Updated Name" and body["patient"]["blood_group"] == "O+" and body["patient"]["gender"] == "female"
    assert client.put("/api/v1/patients/me", json={"blood_group": "Z+"}, headers=h).status_code == 422
    assert client.put("/api/v1/patients/me", json={"date_of_birth": "2999-01-01"}, headers=h).status_code == 422


def test_dashboard_summary_empty_and_filled(client):
    register_patient(client)
    h = auth_headers(client, "patient@test.dev")
    s = client.get("/api/v1/patients/me/summary", headers=h).json()
    assert s["record_count"] == 0 and s["latest_record"] is None and s["upcoming_appointments"] == []
    client.post("/api/v1/health-records", json={"serum_creatinine": 1.1, "systolic_bp": 120, "diastolic_bp": 80}, headers=h)
    s = client.get("/api/v1/patients/me/summary", headers=h).json()
    assert s["record_count"] == 1 and s["latest_record"]["serum_creatinine"] == 1.1


def test_only_patients_can_use_patient_routes(client, db):
    from app.tests.conftest import create_admin
    create_admin(db)
    h = auth_headers(client, "admin@test.dev")
    assert client.get("/api/v1/patients/me/summary", headers=h).status_code == 403
    assert client.get("/api/v1/health-records", headers=h).status_code == 403
