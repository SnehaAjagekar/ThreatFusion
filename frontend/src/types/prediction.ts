export interface PredictionResult {
  user: string;
  date: string;
  risk_probability: number;
  risk_score: number;
  prediction: number;
  status: string;
}

export interface PredictionResponse {
  total_records: number;
  threats_detected: number;
  benign_records: number;
  results: PredictionResult[];
}

export interface SummaryResponse {
  total_user_days: number;
  total_threats: number;
  total_benign: number;
  threat_percentage: number;
  average_risk_score: number;
  maximum_risk_score: number;
  high_risk_count: number;
}

export interface ThreatsResponse {
  total_threats: number;
  returned_records: number;
  results: PredictionResult[];
}

export interface UserSummary {
  user: string;
  maximum_risk_score: number;
  average_risk_score: number;
  number_of_threat_days: number;
  total_active_days: number;
  status: string;
  risk_category: string;
}

export interface UsersResponse {
  total_users: number;
  high_risk_users: number;
  medium_risk_users: number;
  low_risk_users: number;
  returned_users: number;
  results: UserSummary[];
}

export interface FeatureImpact {
  feature: string;
  shap_value: number;
  impact: string;
}

export interface ExplanationResponse {
  user: string;
  date: string;
  risk_probability: number;
  risk_score: number;
  prediction: number;
  status: string;
  top_features: FeatureImpact[];
}

export type ExplanationResult = ExplanationResponse;

