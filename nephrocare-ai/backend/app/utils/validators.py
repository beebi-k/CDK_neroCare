import re

PHONE_RE = re.compile(r"^\+?[0-9][0-9\s\-]{6,18}$")
BLOOD_GROUPS = {"A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"}


def validate_password_strength(value: str) -> str:
    if len(value) < 8:
        raise ValueError("Password must be at least 8 characters long")
    if len(value) > 128:
        raise ValueError("Password must be at most 128 characters long")
    if not re.search(r"[A-Za-z]", value) or not re.search(r"\d", value):
        raise ValueError("Password must contain at least one letter and one number")
    return value


def validate_phone(value: str | None) -> str | None:
    if value is None or value == "":
        return None
    value = value.strip()
    if not PHONE_RE.match(value):
        raise ValueError("Enter a valid phone number")
    return value


def validate_blood_group(value: str | None) -> str | None:
    if value is None or value == "":
        return None
    value = value.strip().upper()
    if value not in BLOOD_GROUPS:
        raise ValueError("Blood group must be one of " + ", ".join(sorted(BLOOD_GROUPS)))
    return value
