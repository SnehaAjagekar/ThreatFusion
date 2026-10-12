from pydantic import BaseModel
from typing import List, Optional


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


class SummaryResponse(BaseModel):
    total_user_days: int
    total_threats: int
    total_benign: int
    threat_percentage: float
    average_risk_score: float
    maximum_risk_score: float
    high_risk_count: int


class ThreatsResponse(BaseModel):
    total_threats: int
    returned_records: int
    results: List[PredictionResult]


class UserSummary(BaseModel):
    user: str
    maximum_risk_score: float
    average_risk_score: float
    number_of_threat_days: int
    total_active_days: int
    status: str
    risk_category: str


class UsersResponse(BaseModel):
    total_users: int
    high_risk_users: int
    medium_risk_users: int
    low_risk_users: int
    returned_users: int
    results: List[UserSummary]

class FeatureImpact(BaseModel):
    feature: str
    shap_value: float
    impact: str  # "increases_risk", "decreases_risk", or "no_impact"


class ExplanationResponse(BaseModel):
    user: str
    date: str
    risk_probability: float
    risk_score: float
    prediction: int
    status: str
    top_features: List[FeatureImpact]

