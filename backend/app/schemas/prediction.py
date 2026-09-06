from pydantic import BaseModel
from typing import List


class PredictionResult(BaseModel):
    user: str
    date: str
    risk_probability: float
    risk_score: float
    prediction: int
    status: str


class PredictionResponse(BaseModel):
    total_records: int
    threats_detected: int
    benign_records: int
    results: List[PredictionResult]