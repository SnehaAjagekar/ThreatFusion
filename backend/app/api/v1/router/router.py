from fastapi import APIRouter

from app.api.v1.endpoints import prediction
from app.api.v1.endpoints import ingestion
from app.api.v1.endpoints import email_threats
from app.api.v1.endpoints import soar


api_router = APIRouter()

api_router.include_router(
    prediction.router
)

api_router.include_router(
    ingestion.router
)

api_router.include_router(
    email_threats.router
)

api_router.include_router(
    soar.router
)

