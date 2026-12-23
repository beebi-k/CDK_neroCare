import httpx

from app.core.config import settings
from app.core.exceptions import ServiceUnavailableError

PLACES_URL = "https://places.googleapis.com/v1/places:searchText"
FIELDS = "places.id,places.displayName,places.formattedAddress,places.location,places.nationalPhoneNumber,places.websiteUri"


def search_nearby_hospitals(lat: float, lng: float, radius_m: int = 10000, query: str = "nephrology dialysis hospital") -> list[dict]:
    """Google Places (New) text search. Results are NOT verified for specific services."""
    if not settings.GOOGLE_MAPS_API_KEY:
        raise ServiceUnavailableError("Google Maps is not configured on the server (GOOGLE_MAPS_API_KEY).")
    body = {
        "textQuery": query,
        "maxResultCount": 15,
        "locationBias": {"circle": {"center": {"latitude": lat, "longitude": lng}, "radius": float(radius_m)}},
    }
    headers = {"X-Goog-Api-Key": settings.GOOGLE_MAPS_API_KEY, "X-Goog-FieldMask": FIELDS}
    try:
        r = httpx.post(PLACES_URL, json=body, headers=headers, timeout=15)
        r.raise_for_status()
    except httpx.HTTPError as exc:
        raise ServiceUnavailableError("Google Maps search failed. Please try again later.") from exc
    out = []
    for p in r.json().get("places", []):
        loc = p.get("location", {})
        out.append(
            {
                "place_id": p.get("id"),
                "name": p.get("displayName", {}).get("text", "Unknown"),
                "address": p.get("formattedAddress"),
                "latitude": loc.get("latitude"),
                "longitude": loc.get("longitude"),
                "phone": p.get("nationalPhoneNumber"),
                "website": p.get("websiteUri"),
                "source": "google",
                "services_verified": False,
            }
        )
    return out
