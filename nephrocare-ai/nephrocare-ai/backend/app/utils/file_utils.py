import uuid
from pathlib import Path

from fastapi import UploadFile

from app.core.config import settings
from app.core.exceptions import BadRequestError

ALLOWED = {
    ".pdf": {"application/pdf"},
    ".png": {"image/png"},
    ".jpg": {"image/jpeg"},
    ".jpeg": {"image/jpeg"},
}
MAGIC = {
    ".pdf": (b"%PDF-",),
    ".png": (b"\x89PNG\r\n\x1a\n",),
    ".jpg": (b"\xff\xd8\xff",),
    ".jpeg": (b"\xff\xd8\xff",),
}


def reports_dir() -> Path:
    d = settings.upload_path / "reports"
    d.mkdir(parents=True, exist_ok=True)
    return d


async def save_report_file(file: UploadFile) -> tuple[str, int, str]:
    """Validate type, magic bytes and size, then store under a random name. Returns (stored_name, size, content_type)."""
    ext = Path(file.filename or "").suffix.lower()
    if ext not in ALLOWED:
        raise BadRequestError("Only PDF, PNG and JPEG files are allowed")
    if file.content_type not in ALLOWED[ext]:
        raise BadRequestError("File content type does not match its extension")
    max_bytes = settings.MAX_UPLOAD_MB * 1024 * 1024
    data = await file.read(max_bytes + 1)
    if len(data) > max_bytes:
        raise BadRequestError(f"File is larger than {settings.MAX_UPLOAD_MB} MB")
    if not data:
        raise BadRequestError("File is empty")
    if not any(data.startswith(sig) for sig in MAGIC[ext]):
        raise BadRequestError("File content does not look like a valid " + ext.lstrip(".").upper())
    stored = f"{uuid.uuid4().hex}{ext}"
    (reports_dir() / stored).write_bytes(data)
    return stored, len(data), file.content_type


def report_path(stored_name: str) -> Path:
    # stored_name is server-generated (hex + ext); still guard against traversal
    p = (reports_dir() / Path(stored_name).name).resolve()
    if reports_dir().resolve() not in p.parents:
        raise BadRequestError("Invalid file path")
    return p


def delete_report_file(stored_name: str) -> None:
    try:
        report_path(stored_name).unlink(missing_ok=True)
    except OSError:
        pass
