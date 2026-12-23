import logging
import smtplib
from email.message import EmailMessage

from app.core.config import settings

log = logging.getLogger("nephrocare.email")


def send_email(to: str, subject: str, body: str) -> None:
    """Send via SMTP when configured; otherwise print to the server console (development)."""
    if not settings.SMTP_HOST:
        log.warning("SMTP not configured - email to %s\nSubject: %s\n%s", to, subject, body)
        print(f"\n--- EMAIL (dev console) to {to} ---\nSubject: {subject}\n{body}\n--- end ---\n")
        return
    msg = EmailMessage()
    msg["From"], msg["To"], msg["Subject"] = settings.SMTP_FROM, to, subject
    msg.set_content(body)
    try:
        with smtplib.SMTP(settings.SMTP_HOST, settings.SMTP_PORT, timeout=15) as s:
            s.starttls()
            if settings.SMTP_USER:
                s.login(settings.SMTP_USER, settings.SMTP_PASSWORD)
            s.send_message(msg)
    except Exception:  # noqa: BLE001
        log.exception("Failed to send email to %s", to)
