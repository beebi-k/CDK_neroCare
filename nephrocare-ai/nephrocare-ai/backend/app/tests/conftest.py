import os

# Must be set before the app is imported
os.environ["DATABASE_URL"] = "sqlite://"
os.environ["RATE_LIMIT_ENABLED"] = "false"
os.environ["UPLOAD_DIR"] = os.path.join(os.path.dirname(__file__), "_uploads")
os.environ["GEMINI_API_KEY"] = ""
os.environ["OPENAI_API_KEY"] = ""

from datetime import datetime, timedelta, timezone  # noqa: E402

import pytest  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402
from sqlalchemy import create_engine  # noqa: E402
from sqlalchemy.orm import sessionmaker  # noqa: E402
from sqlalchemy.pool import StaticPool  # noqa: E402

import app.models  # noqa: E402,F401
from app.core.security import hash_password  # noqa: E402
from app.database.base import Base  # noqa: E402
from app.database.connection import get_db  # noqa: E402
from app.main import app  # noqa: E402
from app.models.user import ROLE_ADMIN, User  # noqa: E402

engine = create_engine("sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool)
TestingSession = sessionmaker(bind=engine, autoflush=False, expire_on_commit=False)

PASSWORD = "StrongPass123"


@pytest.fixture(autouse=True)
def fresh_db():
    Base.metadata.drop_all(engine)
    Base.metadata.create_all(engine)
    yield


@pytest.fixture()
def db():
    s = TestingSession()
    try:
        yield s
    finally:
        s.close()


@pytest.fixture()
def client():
    def override():
        s = TestingSession()
        try:
            yield s
        finally:
            s.close()

    app.dependency_overrides[get_db] = override
    with TestClient(app) as c:
        yield c
    app.dependency_overrides.clear()


def make_client():
    return TestClient(app)


def register_patient(client, email="patient@test.dev", **extra):
    body = {"full_name": "Test Patient", "email": email, "password": PASSWORD, "role": "patient",
            "date_of_birth": "1980-05-10", "gender": "male", **extra}
    return client.post("/api/v1/auth/register", json=body)


def login(client, email, password=PASSWORD):
    return client.post("/api/v1/auth/login", json={"email": email, "password": password})


def auth_headers(client, email, password=PASSWORD):
    r = login(client, email, password)
    assert r.status_code == 200, r.text
    return {"Authorization": f"Bearer {r.json()['access_token']}"}


def create_admin(db, email="admin@test.dev"):
    u = User(full_name="Admin", email=email, password_hash=hash_password(PASSWORD), role=ROLE_ADMIN,
             is_active=True, email_verified=True)
    db.add(u)
    db.commit()
    return u


def register_doctor(client, email="doc@test.dev", reg="MCI-1001"):
    body = {"full_name": "Dr Test", "email": email, "password": PASSWORD, "role": "doctor",
            "specialization": "Nephrology", "qualifications": "MBBS, MD, DM Nephrology",
            "registration_number": reg, "experience_years": 10, "city": "Hyderabad"}
    return client.post("/api/v1/auth/register", json=body)


def approved_doctor(client, db, email="doc@test.dev", reg="MCI-1001"):
    """Register a doctor, approve through the real admin endpoint, return (doctor_id, headers)."""
    r = register_doctor(client, email, reg)
    assert r.status_code == 201, r.text
    create_admin(db) if not db.query(User).filter_by(email="admin@test.dev").first() else None
    admin_h = auth_headers(client, "admin@test.dev")
    docs = client.get("/api/v1/admin/doctors?status=pending", headers=admin_h).json()
    doc_id = next(d["id"] for d in docs if d["email"] == email)
    assert client.patch(f"/api/v1/admin/doctors/{doc_id}/verification", json={"status": "approved"}, headers=admin_h).status_code == 200
    return doc_id, auth_headers(client, email)


def future(hours=48):
    return (datetime.now(timezone.utc) + timedelta(hours=hours)).isoformat()
