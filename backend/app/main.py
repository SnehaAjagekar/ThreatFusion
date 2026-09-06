
from fastapi import FastAPI

from app.api.v1.router.router import api_router


app = FastAPI(
    title="Insider Threat Platform",
    description="Explainable Insider Threat Detection Platform",
    version="1.0.0"
)


@app.get("/")
def root():
    return {
        "message": "Welcome to Insider Threat Detection API",
        "docs": "/docs",
        "health": "/health"
    }


@app.get("/health")
def health_check():

    return {
        "status": "healthy"
    }


app.include_router(
    api_router,
    prefix="/api/v1"
)

