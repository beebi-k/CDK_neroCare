import io

from app.tests.conftest import auth_headers, register_patient


def _two_patients(client):
    register_patient(client, "a@test.dev")
    register_patient(client, "b@test.dev")
    return auth_headers(client, "a@test.dev"), auth_headers(client, "b@test.dev")


def test_crud_and_egfr_calculation(client):
    register_patient(client, gender="male", date_of_birth="1980-05-10")
    h = auth_headers(client, "patient@test.dev")
    r = client.post("/api/v1/health-records", json={"serum_creatinine": 1.0, "systolic_bp": 130, "diastolic_bp": 85,
                                                     "potassium": 4.4, "weight_kg": 72.5}, headers=h)
    assert r.status_code == 201, r.text
    rec = r.json()
    assert rec["egfr_calculated"] is True and 80 < rec["egfr"] < 120  # CKD-EPI 2021, male 40y, Cr 1.0
    assert rec["ckd_stage"] in ("G1", "G2")

    # entered eGFR is kept as entered
    r2 = client.post("/api/v1/health-records", json={"serum_creatinine": 3.0, "egfr": 22}, headers=h).json()
    assert r2["egfr"] == 22 and r2["egfr_calculated"] is False and r2["ckd_stage"] == "G4"

    assert len(client.get("/api/v1/health-records", headers=h).json()) == 2
    upd = client.put(f"/api/v1/health-records/{rec['id']}", json={"serum_creatinine": 2.0, "notes": "after fasting"}, headers=h)
    assert upd.status_code == 200 and upd.json()["egfr"] < rec["egfr"] and upd.json()["notes"] == "after fasting"
    assert client.get(f"/api/v1/health-records/{rec['id']}", headers=h).status_code == 200
    assert client.delete(f"/api/v1/health-records/{rec['id']}", headers=h).status_code == 200
    assert client.get(f"/api/v1/health-records/{rec['id']}", headers=h).status_code == 404


def test_validation(client):
    register_patient(client)
    h = auth_headers(client, "patient@test.dev")
    p = "/api/v1/health-records"
    assert client.post(p, json={}, headers=h).status_code == 422  # nothing entered
    assert client.post(p, json={"serum_creatinine": 99}, headers=h).status_code == 422
    assert client.post(p, json={"systolic_bp": 80, "diastolic_bp": 90}, headers=h).status_code == 422
    assert client.post(p, json={"potassium": 4.0, "measured_at": "2999-01-01T00:00:00Z"}, headers=h).status_code == 422
    assert client.post(p, json={"potassium": 4.0}).status_code == 401


def test_patient_data_isolation(client):
    ha, hb = _two_patients(client)
    rec = client.post("/api/v1/health-records", json={"hemoglobin": 12.5}, headers=ha).json()
    assert client.get("/api/v1/health-records", headers=hb).json() == []
    assert client.get(f"/api/v1/health-records/{rec['id']}", headers=hb).status_code == 404
    assert client.put(f"/api/v1/health-records/{rec['id']}", json={"hemoglobin": 5}, headers=hb).status_code == 404
    assert client.delete(f"/api/v1/health-records/{rec['id']}", headers=hb).status_code == 404
    assert client.get(f"/api/v1/health-records/{rec['id']}", headers=ha).json()["hemoglobin"] == 12.5


def test_report_upload_download_delete_and_isolation(client):
    ha, hb = _two_patients(client)
    pdf = b"%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF"
    r = client.post("/api/v1/health-records/reports", headers=ha, data={"title": "Lab report"},
                    files={"file": ("lab.pdf", io.BytesIO(pdf), "application/pdf")})
    assert r.status_code == 201, r.text
    rid = r.json()["id"]
    d = client.get(f"/api/v1/health-records/reports/{rid}/download", headers=ha)
    assert d.status_code == 200 and d.content == pdf
    assert client.get(f"/api/v1/health-records/reports/{rid}/download", headers=hb).status_code == 404
    assert client.get("/api/v1/health-records/reports", headers=hb).json() == []

    # rejected uploads
    bad_ext = client.post("/api/v1/health-records/reports", headers=ha, data={"title": "x1"},
                          files={"file": ("a.exe", io.BytesIO(b"MZ"), "application/octet-stream")})
    fake_pdf = client.post("/api/v1/health-records/reports", headers=ha, data={"title": "x2"},
                           files={"file": ("a.pdf", io.BytesIO(b"not a pdf"), "application/pdf")})
    assert bad_ext.status_code == 400 and fake_pdf.status_code == 400
    assert client.delete(f"/api/v1/health-records/reports/{rid}", headers=ha).status_code == 200
    assert client.get(f"/api/v1/health-records/reports/{rid}/download", headers=ha).status_code == 404
