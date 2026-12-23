import uuid

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.core.dependencies import get_current_user, get_db
from app.models.user import User
from app.schemas.hospital_schema import HospitalOut
from app.services import hospital_service

router = APIRouter(prefix="/hospitals", tags=["Hospitals"])


@router.get("", response_model=list[HospitalOut])
def search_hospitals(
    q: str | None = Query(default=None, max_length=100),
    city: str | None = Query(default=None, max_length=100),
    dialysis: bool = False, nephrology: bool = False, emergency: bool = False, verified_only: bool = False,
    lat: float | None = Query(default=None, ge=-90, le=90), lng: float | None = Query(default=None, ge=-180, le=180),
    radius_km: float | None = Query(default=None, gt=0, le=500),
    _: User = Depends(get_current_user), db: Session = Depends(get_db),
):
    """Admin-curated directory. Service filters only match hospitals whose services were verified."""
    return hospital_service.search(db, q, city, dialysis, nephrology, emergency, verified_only, lat, lng, radius_km)


@router.get("/nearby-google")
def nearby_google(lat: float = Query(ge=-90, le=90), lng: float = Query(ge=-180, le=180),
                  radius_km: float = Query(default=10, gt=0, le=50), _: User = Depends(get_current_user)):
    """Live Google Places results. These are NOT verified for specific services."""
    return hospital_service.nearby_google(lat, lng, radius_km)


@router.get("/{hospital_id}", response_model=HospitalOut)
def get_hospital(hospital_id: uuid.UUID, _: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return hospital_service.to_out(hospital_service.get(db, hospital_id))
