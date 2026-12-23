from pydantic import BaseModel


class MessageResponse(BaseModel):
    message: str


def message(text: str) -> dict:
    return {"message": text}
