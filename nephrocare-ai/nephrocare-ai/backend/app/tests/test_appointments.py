from app.tests.conftest import approved_doctor, auth_headers, future, register_doctor, register_patient


def _setup(client, db):
    register_patient(client, "p1@test.dev")
    register_patient(client, "p2@test.dev")
    doc_id, dh = approved_doctor(client, db)
    return doc_id, dh, auth_headers(client, "p1@test.dev"), auth_headers(client, "p2@test.dev")


def test_doctor_search_only_approved(client, db):
    register_patient(client)
    register_doctor(client, "pending@test.dev", "MCI-P")
    doc_id, _ = approved_doctor(client, db)
    h = auth_headers(client, "patient@test.dev")
    res = client.get("/api/v1/doctors?q=nephro", headers=h).json()
    assert [d["id"] for d in res] == [doc_id]
    assert "registration_number" not in res[0]


def test_request_conflict_accept_flow(client, db):
    doc_id, dh, p1, p2 = _setup(client, db)
    when = future(48)
    r = client.post("/api/v1/appointments", json={"doctor_id": doc_id, "scheduled_at": when, "reason": "Follow-up", "share_records": True}, headers=p1)
    assert r.status_code == 201, r.text
    appt = r.json()
    assert appt["status"] == "pending" and appt["doctor_name"] == "Dr Test"

    # same slot for another patient conflicts with the doctor's pending appointment
    assert client.post("/api/v1/appointments", json={"doctor_id": doc_id, "scheduled_at": when, "reason": "Other"}, headers=p2).status_code == 409
    # past time rejected
    assert client.post("/api/v1/appointments", json={"doctor_id": doc_id, "scheduled_at": future(-5), "reason": "Past"}, headers=p2).status_code == 422

    assert len(client.get("/api/v1/appointments", headers=dh).json()) == 1
    assert client.get("/api/v1/appointments", headers=p2).json() == []
    # patient cannot accept
    assert client.patch(f"/api/v1/appointments/{appt['id']}/status", json={"status": "accepted"}, headers=p1).status_code == 403
    # other patient cannot even see/cancel it
    assert client.patch(f"/api/v1/appointments/{appt['id']}/status", json={"status": "cancelled"}, headers=p2).status_code == 404
    acc = client.patch(f"/api/v1/appointments/{appt['id']}/status", json={"status": "accepted"}, headers=dh)
    assert acc.status_code == 200 and acc.json()["status"] == "accepted"
    # cannot be accepted twice
    assert client.patch(f"/api/v1/appointments/{appt['id']}/status", json={"status": "accepted"}, headers=dh).status_code == 400
    # patient cancels
    assert client.patch(f"/api/v1/appointments/{appt['id']}/status", json={"status": "cancelled"}, headers=p1).json()["status"] == "cancelled"
    # slot is free again
    assert client.post("/api/v1/appointments", json={"doctor_id": doc_id, "scheduled_at": when, "reason": "Retry"}, headers=p2).status_code == 201


def test_record_sharing_authorization(client, db):
    doc_id, dh, p1, p2 = _setup(client, db)
    client.post("/api/v1/health-records", json={"serum_creatinine": 1.4, "potassium": 4.9}, headers=p1)
    me1 = client.get("/api/v1/auth/me", headers=p1).json()["patient"]["id"]

    # no relationship -> forbidden
    assert client.get(f"/api/v1/doctors/me/patients/{me1}", headers=dh).status_code == 403
    assert client.get("/api/v1/doctors/me/patients", headers=dh).json() == []

    appt = client.post("/api/v1/appointments", json={"doctor_id": doc_id, "scheduled_at": future(72), "reason": "Review", "share_records": False}, headers=p1).json()
    client.patch(f"/api/v1/appointments/{appt['id']}/status", json={"status": "accepted"}, headers=dh)
    # accepted but patient did not consent -> still forbidden
    assert client.get(f"/api/v1/doctors/me/patients/{me1}", headers=dh).status_code == 403

    # patient grants consent
    assert client.patch(f"/api/v1/appointments/{appt['id']}/sharing", json={"share_records": True}, headers=p1).status_code == 200
    d = client.get(f"/api/v1/doctors/me/patients/{me1}", headers=dh)
    assert d.status_code == 200 and d.json()["health_records"][0]["serum_creatinine"] == 1.4
    assert len(client.get("/api/v1/doctors/me/patients", headers=dh).json()) == 1

    # another patient who never shared stays inaccessible
    me2 = client.get("/api/v1/auth/me", headers=p2).json()["patient"]["id"]
    assert client.get(f"/api/v1/doctors/me/patients/{me2}", headers=dh).status_code == 403

    # revoking consent removes access immediately
    client.patch(f"/api/v1/appointments/{appt['id']}/sharing", json={"share_records": False}, headers=p1)
    assert client.get(f"/api/v1/doctors/me/patients/{me1}", headers=dh).status_code == 403


def test_consultation_notes(client, db):
    doc_id, dh, p1, _ = _setup(client, db)
    appt = client.post("/api/v1/appointments", json={"doctor_id": doc_id, "scheduled_at": future(24), "reason": "Check"}, headers=p1).json()
    body = {"notes": "Patient doing well", "advice": "Reduce salt", "follow_up_date": "2030-01-01"}
    # not accepted yet
    assert client.post(f"/api/v1/appointments/{appt['id']}/consultation", json=body, headers=dh).status_code == 400
    client.patch(f"/api/v1/appointments/{appt['id']}/status", json={"status": "accepted"}, headers=dh)
    c = client.post(f"/api/v1/appointments/{appt['id']}/consultation", json=body, headers=dh)
    assert c.status_code == 201
    assert client.get(f"/api/v1/appointments/{appt['id']}/consultation", headers=p1).json()["advice"] == "Reduce salt"
    assert client.post(f"/api/v1/appointments/{appt['id']}/consultation", json=body, headers=p1).status_code == 403


def test_doctor_summary_and_admin_view(client, db):
    doc_id, dh, p1, _ = _setup(client, db)
    client.post("/api/v1/appointments", json={"doctor_id": doc_id, "scheduled_at": future(24), "reason": "Check"}, headers=p1)
    s = client.get("/api/v1/doctors/me/summary", headers=dh).json()
    assert s["pending_requests"] == 1
    ah = auth_headers(client, "admin@test.dev")
    assert len(client.get("/api/v1/admin/appointments", headers=ah).json()) == 1
