from app.tests.conftest import (
    PASSWORD, approved_doctor, auth_headers, create_admin, login, make_client, register_doctor, register_patient,
)


def test_health(client):
    assert client.get("/api/v1/health").json()["status"] == "ok"


def test_register_and_login_patient(client):
    r = register_patient(client)
    assert r.status_code == 201, r.text
    body = r.json()
    assert body["user"]["role"] == "patient" and body["user"]["patient"]["gender"] == "male"
    assert "password" not in str(body).lower() or "password_hash" not in body["user"]
    assert "password_hash" not in body["user"]

    r = login(client, "patient@test.dev")
    assert r.status_code == 200
    assert r.json()["token_type"] == "bearer"
    assert "refresh_token" in r.cookies or any("refresh_token" in c for c in r.headers.get_list("set-cookie"))
    set_cookie = r.headers["set-cookie"].lower()
    assert "httponly" in set_cookie and "samesite=lax" in set_cookie


def test_duplicate_email_conflict(client):
    assert register_patient(client).status_code == 201
    assert register_patient(client).status_code == 409


def test_cannot_register_as_admin(client):
    r = register_patient(client, role="admin")
    assert r.status_code == 422


def test_weak_password_rejected(client):
    r = client.post("/api/v1/auth/register", json={"full_name": "A B", "email": "a@b.co", "password": "short"})
    assert r.status_code == 422


def test_wrong_password_and_unknown_user(client):
    register_patient(client)
    assert login(client, "patient@test.dev", "WrongPass123").status_code == 401
    assert login(client, "nobody@test.dev").status_code == 401


def test_me_requires_token(client):
    assert client.get("/api/v1/auth/me").status_code == 401
    assert client.get("/api/v1/auth/me", headers={"Authorization": "Bearer junk"}).status_code == 401
    register_patient(client)
    h = auth_headers(client, "patient@test.dev")
    me = client.get("/api/v1/auth/me", headers=h).json()
    assert me["email"] == "patient@test.dev"


def test_doctor_blocked_until_verified(client, db):
    assert register_doctor(client).status_code == 201
    r = login(client, "doc@test.dev")
    assert r.status_code == 403 and "verification" in r.json()["detail"].lower()
    approved_doctor(client, db, "doc2@test.dev", "MCI-2002")
    assert login(client, "doc2@test.dev").status_code == 200


def test_duplicate_registration_number(client):
    register_doctor(client, "d1@test.dev", "MCI-1")
    assert register_doctor(client, "d2@test.dev", "MCI-1").status_code == 409


def test_refresh_rotation_and_reuse_detection(client):
    register_patient(client)
    r = login(client, "patient@test.dev")
    old_cookie = client.cookies.get("refresh_token", path="/api/v1/auth")
    assert old_cookie

    # missing CSRF header -> 403
    assert client.post("/api/v1/auth/refresh").status_code == 403
    r2 = client.post("/api/v1/auth/refresh", headers={"X-Requested-With": "XMLHttpRequest"})
    assert r2.status_code == 200 and r2.json()["access_token"]
    new_cookie = client.cookies.get("refresh_token", path="/api/v1/auth")
    assert new_cookie != old_cookie

    # replay the OLD token from a different client => rejected and all sessions revoked
    thief = make_client()
    thief.cookies.set("refresh_token", old_cookie, path="/api/v1/auth")
    assert thief.post("/api/v1/auth/refresh", headers={"X-Requested-With": "XMLHttpRequest"}).status_code == 401
    assert client.post("/api/v1/auth/refresh", headers={"X-Requested-With": "XMLHttpRequest"}).status_code == 401


def test_logout_revokes_session(client):
    register_patient(client)
    login(client, "patient@test.dev")
    h = {"X-Requested-With": "XMLHttpRequest"}
    saved = client.cookies.get("refresh_token", path="/api/v1/auth")
    assert client.post("/api/v1/auth/logout", headers=h).status_code == 200
    other = make_client()
    other.cookies.set("refresh_token", saved, path="/api/v1/auth")
    assert other.post("/api/v1/auth/refresh", headers=h).status_code == 401


def test_deactivated_user_cannot_login_or_use_token(client, db):
    register_patient(client)
    ph = auth_headers(client, "patient@test.dev")
    create_admin(db)
    ah = auth_headers(client, "admin@test.dev")
    uid = client.get("/api/v1/auth/me", headers=ph).json()["id"]
    assert client.patch(f"/api/v1/admin/users/{uid}/active", json={"is_active": False}, headers=ah).status_code == 200
    assert login(client, "patient@test.dev").status_code == 403
    assert client.get("/api/v1/auth/me", headers=ph).status_code == 403


def test_password_reset_flow(client, db, monkeypatch):
    sent = {}
    from app.services import auth_service
    monkeypatch.setattr(auth_service, "send_reset_email", lambda user, token: sent.update(token=token))
    register_patient(client)
    r = client.post("/api/v1/auth/forgot-password", json={"email": "patient@test.dev"})
    r_unknown = client.post("/api/v1/auth/forgot-password", json={"email": "ghost@test.dev"})
    assert r.status_code == 200 and r.json() == r_unknown.json()  # no user enumeration
    token = sent["token"]
    assert client.post("/api/v1/auth/reset-password", json={"token": token, "new_password": "NewPassw0rd9"}).status_code == 200
    assert client.post("/api/v1/auth/reset-password", json={"token": token, "new_password": "Another1234"}).status_code == 400  # single use
    assert login(client, "patient@test.dev").status_code == 401
    assert login(client, "patient@test.dev", "NewPassw0rd9").status_code == 200


def test_email_verification(client, monkeypatch):
    captured = {}
    from app.services import auth_service
    monkeypatch.setattr(auth_service, "send_verification_email", lambda user, token: captured.update(token=token))
    register_patient(client)
    assert client.post("/api/v1/auth/verify-email", json={"token": captured["token"]}).status_code == 200
    h = auth_headers(client, "patient@test.dev")
    assert client.get("/api/v1/auth/me", headers=h).json()["email_verified"] is True
