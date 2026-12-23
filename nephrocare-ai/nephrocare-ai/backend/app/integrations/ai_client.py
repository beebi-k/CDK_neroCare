import httpx

from app.core.config import settings
from app.core.exceptions import ServiceUnavailableError


def active_provider() -> str | None:
    p = settings.AI_PROVIDER.lower()
    if p == "gemini" and settings.GEMINI_API_KEY:
        return "gemini"
    if p == "openai" and settings.OPENAI_API_KEY:
        return "openai"
    if p == "auto":
        if settings.GEMINI_API_KEY:
            return "gemini"
        if settings.OPENAI_API_KEY:
            return "openai"
    return None


def generate_reply(system_prompt: str, messages: list[dict]) -> str:
    """messages: [{'role': 'user'|'assistant', 'content': str}]. API keys never leave the backend."""
    provider = active_provider()
    if provider is None:
        raise ServiceUnavailableError(
            "The AI assistant is not configured. Set GEMINI_API_KEY or OPENAI_API_KEY in backend/.env."
        )
    try:
        if provider == "gemini":
            url = f"https://generativelanguage.googleapis.com/v1beta/models/{settings.GEMINI_MODEL}:generateContent"
            body = {
                "system_instruction": {"parts": [{"text": system_prompt}]},
                "contents": [
                    {"role": "model" if m["role"] == "assistant" else "user", "parts": [{"text": m["content"]}]}
                    for m in messages
                ],
                "generationConfig": {"temperature": 0.4, "maxOutputTokens": 900},
            }
            r = httpx.post(url, json=body, headers={"x-goog-api-key": settings.GEMINI_API_KEY}, timeout=45)
            r.raise_for_status()
            parts = r.json()["candidates"][0]["content"]["parts"]
            return "".join(p.get("text", "") for p in parts).strip()
        body = {
            "model": settings.OPENAI_MODEL,
            "messages": [{"role": "system", "content": system_prompt}, *messages],
            "temperature": 0.4,
            "max_tokens": 900,
        }
        r = httpx.post(
            "https://api.openai.com/v1/chat/completions", json=body,
            headers={"Authorization": f"Bearer {settings.OPENAI_API_KEY}"}, timeout=45,
        )
        r.raise_for_status()
        return r.json()["choices"][0]["message"]["content"].strip()
    except (httpx.HTTPError, KeyError, IndexError, ValueError) as exc:
        raise ServiceUnavailableError("The AI service could not answer right now. Please try again.") from exc
