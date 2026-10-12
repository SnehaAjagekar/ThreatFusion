export interface EmailValidationReport {
  status: string;
  upload_id: number;
  filename: string;
  total_rows: number;
  valid_rows: number;
  invalid_rows: number;
  external_email_records: number;
  detected_columns: Record<string, string>;
  raw_columns: string[];
  unavailable_fields: string[];
  message: string;
}

export interface EmailThreatIndicator {
  type: string;
  value: string;
  contribution: number;
}

export interface ShapFactor {
  feature: string;
  value: any;
  importance: number;
}

export interface EmailThreatResult {
  user_id: string;
  date_str: string;
  external_email_count: number;
  total_emails_sent: number;
  external_recipient_count: number;
  risk_score: number;
  classification: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  category: 'NORMAL' | 'SUSPICIOUS' | 'HIGH_RISK';
  severity: 'Low' | 'Medium' | 'High' | 'Critical';
  main_reason: string;
  indicators: EmailThreatIndicator[];
  shap_factors?: ShapFactor[];
  is_shap_generated?: boolean;
  explanation_type?: string;
}

export interface EmailThreatSummary {
  total_emails_analyzed: number;
  external_emails_detected: number;
  suspicious_activities: number;
  high_risk_activities: number;
  critical_activities: number;
  normal_activities: number;
  severity_distribution: Array<{ name: string; value: number; color: string }>;
  top_risk_indicators: Array<{ name: string; count: number }>;
}

export interface SingleEmailAnalysisRequest {
  sender: string;
  recipient: string;
  subject?: string;
  body?: string;
  urls?: string[];
  attachments?: string[];
}

export interface SingleEmailAnalysisResponse {
  sender: string;
  recipient: string;
  external_recipients_detected: number;
  is_external_sender: boolean;
  risk_score: number;
  classification: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  category: 'NORMAL' | 'SUSPICIOUS' | 'HIGH_RISK';
  severity: 'Low' | 'Medium' | 'High' | 'Critical';
  indicators: EmailThreatIndicator[];
  explanation_type: string;
}

export interface UnifiedUserRiskProfile {
  user: string;
  insider_risk_score: number;
  external_email_risk_score: number;
  unified_threatfusion_risk: number;
  risk_category: string;
  status: string;
  insider_threat_days: number;
  high_risk_email_activities: number;
  total_active_days: number;
  label: string;
}
