export interface SOARSummary {
  critical_incidents: number;
  total_incidents: number;
  suspended_users: number;
  quarantined_emails: number;
  blocked_senders: number;
  total_soar_actions: number;
  critical_threshold: number;
}

export interface SOARAction {
  id?: number;
  incident_id: string;
  action_type: string;
  target_type: string;
  target_id: string;
  status: string;
  message?: string;
  executed_at?: string;
}

export interface SOARAuditLog {
  id: number;
  incident_id?: string;
  action: string;
  actor: string;
  target: string;
  result: string;
  timestamp: string;
  details?: string;
}

export interface SOARIncident {
  id?: number;
  incident_id: string;
  threat_type: 'INSIDER' | 'EXTERNAL_EMAIL' | 'INTERNAL_EMAIL' | 'COMBINED';
  user_id?: string;
  email_id?: string;
  risk_score: number;
  severity: string;
  status: string;
  created_at: string;
  action_count?: number;
  actions?: SOARAction[];
  audit_logs?: SOARAuditLog[];
}

export interface UserSecurityStatus {
  user_id: string;
  status: 'ACTIVE' | 'SUSPENDED';
  reason?: string;
  incident_id?: string;
  suspended_at?: string;
}

export interface EmailSecurityStatus {
  email_id: string;
  sender?: string;
  recipient?: string;
  status: 'NORMAL' | 'FLAGGED' | 'QUARANTINED' | 'BLOCKED' | 'RELEASED';
  reason?: string;
  incident_id?: string;
  quarantined_at?: string;
}

export interface TriggerSOARRequest {
  threat_type: 'INSIDER' | 'EXTERNAL_EMAIL' | 'INTERNAL_EMAIL' | 'COMBINED';
  risk_score: number;
  severity: string;
  user_id?: string;
  email_id?: string;
  sender?: string;
  recipient?: string;
  insider_risk?: number;
  email_risk?: number;
  unified_risk?: number;
  reason?: string;
}
