from app.tests.conftest import PASSWORD, auth_headers, create_admin, login, register_patient


def test_health_endpoint(client):
    assert client.get("/api/v1/health").status_code == 200


def test_update_profile_and_change_password(client):
    register_patient(client)
    h = auth_headers(client, "patient@test.dev")
    r = client.put("/api/v1/users/me", json={"full_name": "New Name", "phone": "+91 98765 43210"}, headers=h)
    assert r.status_code == 200 and r.json()["full_name"] == "New Name"
    assert client.put("/api/v1/users/me", json={"phone": "abc"}, headers=h).status_code == 422

    bad = client.post("/api/v1/users/me/change-password", json={"current_password": "nope12345", "new_password": "BrandNew123"}, headers=h)
    assert bad.status_code == 400
    ok = client.post("/api/v1/users/me/change-password", json={"current_password": PASSWORD, "new_password": "BrandNew123"}, headers=h)
    assert ok.status_code == 200
    assert login(client, "patient@test.dev", PASSWORD).status_code == 401
    assert login(client, "patient@test.dev", "BrandNew123").status_code == 200


def test_admin_endpoints_forbidden_for_patient(client, db):
    register_patient(client)
    h = auth_headers(client, "patient@test.dev")
    for path in ("/api/v1/admin/stats", "/api/v1/admin/users", "/api/v1/admin/audit-logs"):
        assert client.get(path, headers=h).status_code == 403
    assert client.get("/api/v1/admin/stats").status_code == 401


def test_admin_stats_users_and_audit(client, db):
    register_patient(client)
    create_admin(db)
    ah = auth_headers(client, "admin@test.dev")
    stats = client.get("/api/v1/admin/stats", headers=ah).json()
    assert stats["users"]["patient"] == 1 and stats["users"]["admin"] == 1
    users = client.get("/api/v1/admin/users?role=patient", headers=ah).json()
    assert users["total"] == 1 and "password_hash" not in users["items"][0]
    logs = client.get("/api/v1/admin/audit-logs", headers=ah).json()
    assert any(l["action"] == "auth.register" for l in logs)


def test_admin_hospital_crud_and_verified_filters(client, db):
    register_patient(client)
    create_admin(db)
    ah = auth_headers(client, "admin@test.dev")
    ph = auth_headers(client, "patient@test.dev")
    base = {"name": "City Kidney Centre", "address": "1 Test Road", "city": "Hyderabad", "latitude": 17.385, "longitude": 78.4867,
            "has_dialysis": True, "has_nephrology": True}
    h1 = client.post("/api/v1/admin/hospitals", json={**base, "services_verified": True}, headers=ah)
    h2 = client.post("/api/v1/admin/hospitals", json={**base, "name": "Unverified Hospital"}, headers=ah)
    assert h1.status_code == 201 and h2.status_code == 201
    # dialysis filter only returns hospitals whose services were verified
    res = client.get("/api/v1/hospitals?dialysis=true", headers=ph).json()
    assert [h["name"] for h in res] == ["City Kidney Centre"]
    near = client.get("/api/v1/hospitals?lat=17.4&lng=78.5&radius_km=50", headers=ph).json()
    assert len(near) == 2 and near[0]["distance_km"] is not None and "google.com/maps" in near[0]["directions_url"]
    hid = h1.json()["id"]
    assert client.put(f"/api/v1/admin/hospitals/{hid}", json={**base, "name": "Renamed", "services_verified": True}, headers=ah).json()["name"] == "Renamed"
    assert client.delete(f"/api/v1/admin/hospitals/{hid}", headers=ah).status_code == 200
    assert client.post("/api/v1/admin/hospitals", json=base, headers=ph).status_code == 403


def test_emergency_screening_never_reassures(client):
    register_patient(client)
    h = auth_headers(client, "patient@test.dev")
    assert client.get("/api/v1/emergencies/contacts").json()["numbers"][0]["number"] == "112"
    r = client.post("/api/v1/emergencies/screen", json={"symptoms": ["chest_pain"]}, headers=h).json()
    assert r["severity"] == "emergency" and r["emergency_number"] == "112"
    r = client.post("/api/v1/emergencies/screen", json={"symptoms": [], "potassium": 6.4}, headers=h).json()
    assert r["severity"] == "emergency"
    r = client.post("/api/v1/emergencies/screen", json={"symptoms": ["fatigue"]}, headers=h).json()
    assert r["severity"] == "monitor"
    r = client.post("/api/v1/emergencies/screen", json={"symptoms": []}, headers=h).json()
    assert r["severity"] == "none" and "cannot rule out" in r["title"].lower()
    assert len(client.get("/api/v1/emergencies", headers=h).json()) == 4


def test_ai_assistant_requires_config(client):
    register_patient(client)
    h = auth_headers(client, "patient@test.dev")
    r = client.post("/api/v1/ai-assistant/chat", json={"message": "What is eGFR?"}, headers=h)
    assert r.status_code == 503 and "not configured" in r.json()["detail"]
