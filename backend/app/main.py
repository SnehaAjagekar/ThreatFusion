from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.v1.router.router import api_router

app = FastAPI(
    title="Insider Threat Platform",
    description="Explainable Insider Threat Detection Platform",
    version="1.0.0"
)

# CORS Configuration for React (Vite) frontend
origins = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "http://localhost:3000",
    "*"
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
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
