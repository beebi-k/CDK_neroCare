from fastapi import APIRouter

from app.api.endpoints import (
    admin, ai_assistant, appointments, auth, doctors, emergencies, health, health_records, hospitals,
    patients, predictions, users,
)

api_router = APIRouter()
api_router.include_router(health.router)
api_router.include_router(auth.router)
api_router.include_router(users.router)
api_router.include_router(patients.router)
api_router.include_router(doctors.router)
api_router.include_router(health_records.router)
api_router.include_router(predictions.router)
api_router.include_router(appointments.router)
api_router.include_router(hospitals.router)
api_router.include_router(emergencies.router)
api_router.include_router(ai_assistant.router)
api_router.include_router(admin.router)
