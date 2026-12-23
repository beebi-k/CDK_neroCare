import math
import uuid
from urllib.parse import quote_plus

from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session

from app.core.exceptions import NotFoundError
from app.integrations import maps_client
from app.models.hospital import Hospital
from app.schemas.hospital_schema import HospitalCreate, HospitalOut, HospitalUpdate
from app.services.admin_service import record_audit


def haversine_km(lat1, lon1, lat2, lon2) -> float:
    r = 6371.0088
    p1, p2 = math.radians(lat1), math.radians(lat2)
    dphi, dl = p2 - p1, math.radians(lon2 - lon1)
    a = math.sin(dphi / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return 2 * r * math.asin(math.sqrt(a))


def directions_url(h: Hospital) -> str:
    dest = f"{h.latitude},{h.longitude}" if h.latitude is not None and h.longitude is not None else quote_plus(f"{h.name} {h.address}")
    return f"https://www.google.com/maps/dir/?api=1&destination={dest}"


def to_out(h: Hospital, distance: float | None = None) -> HospitalOut:
    out = HospitalOut.model_validate(h)
    out.distance_km = round(distance, 1) if distance is not None else None
    out.directions_url = directions_url(h)
    return out


def search(db: Session, q, city, dialysis, nephrology, emergency, verified_only, lat, lng, radius_km) -> list[HospitalOut]:
    stmt = select(Hospital).where(Hospital.is_active.is_(True))
    if q:
        like = f"%{q.lower()}%"
        stmt = stmt.where(or_(func.lower(Hospital.name).like(like), func.lower(Hospital.address).like(like)))
    if city:
        stmt = stmt.where(func.lower(Hospital.city).like(f"%{city.lower()}%"))
    # Service filters only match hospitals whose services were verified by an administrator
    if dialysis:
        stmt = stmt.where(Hospital.has_dialysis.is_(True), Hospital.services_verified.is_(True))
    if nephrology:
        stmt = stmt.where(Hospital.has_nephrology.is_(True), Hospital.services_verified.is_(True))
    if emergency:
        stmt = stmt.where(Hospital.emergency_available.is_(True), Hospital.services_verified.is_(True))
    if verified_only:
        stmt = stmt.where(Hospital.services_verified.is_(True))
    hospitals = list(db.scalars(stmt))
    if lat is not None and lng is not None:
        rows = []
        for h in hospitals:
            d = haversine_km(lat, lng, h.latitude, h.longitude) if h.latitude is not None and h.longitude is not None else None
            if radius_km is not None and (d is None or d > radius_km):
                continue
            rows.append((h, d))
        rows.sort(key=lambda r: (r[1] is None, r[1] or 0))
        return [to_out(h, d) for h, d in rows]
    hospitals.sort(key=lambda h: h.name.lower())
    return [to_out(h) for h in hospitals]


def get(db: Session, hospital_id: uuid.UUID) -> Hospital:
    h = db.get(Hospital, hospital_id)
    if not h or not h.is_active:
        raise NotFoundError("Hospital not found")
    return h


def nearby_google(lat: float, lng: float, radius_km: float) -> list[dict]:
    results = maps_client.search_nearby_hospitals(lat, lng, int(radius_km * 1000))
    for r in results:
        if r["latitude"] is not None:
            r["distance_km"] = round(haversine_km(lat, lng, r["latitude"], r["longitude"]), 1)
            r["directions_url"] = f"https://www.google.com/maps/dir/?api=1&destination={r['latitude']},{r['longitude']}"
    results.sort(key=lambda r: r.get("distance_km", 1e9))
    return results


# ---- admin ----
def create(db: Session, admin, data: HospitalCreate, ip) -> Hospital:
    h = Hospital(**data.model_dump())
    db.add(h)
    db.flush()
    record_audit(db, admin.id, "hospital.created", "hospital", h.id, ip)
    db.commit()
    return h


def update(db: Session, admin, hospital_id, data: HospitalUpdate, ip) -> Hospital:
    h = db.get(Hospital, hospital_id)
    if not h:
        raise NotFoundError("Hospital not found")
    for k, v in data.model_dump().items():
        setattr(h, k, v)
    record_audit(db, admin.id, "hospital.updated", "hospital", h.id, ip)
    db.commit()
    return h


def delete(db: Session, admin, hospital_id, ip) -> None:
    h = db.get(Hospital, hospital_id)
    if not h:
        raise NotFoundError("Hospital not found")
    db.delete(h)
    record_audit(db, admin.id, "hospital.deleted", "hospital", hospital_id, ip)
    db.commit()


def admin_list(db: Session) -> list[HospitalOut]:
    return [to_out(h) for h in db.scalars(select(Hospital).order_by(Hospital.name))]
