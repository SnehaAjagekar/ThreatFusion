import { apiClient } from './client';
import type {
  SOARSummary,
  SOARIncident,
  SOARAction,
  SOARAuditLog,
  UserSecurityStatus,
  EmailSecurityStatus,
  TriggerSOARRequest
} from '../types/soar';

export const getSOARSummary = async (): Promise<SOARSummary> => {
  const response = await apiClient.get<SOARSummary>('/soar/summary');
  return response.data;
};

export const getSOARIncidents = async (
  userId?: string,
  threatType?: string,
  limit: number = 100,
  offset: number = 0
): Promise<{ total: number; incidents: SOARIncident[] }> => {
  const response = await apiClient.get('/soar/incidents', {
    params: { user_id: userId, threat_type: threatType, limit, offset },
  });
  return response.data;
};

export const getIncidentDetails = async (incidentId: string): Promise<SOARIncident> => {
  const response = await apiClient.get<SOARIncident>(`/soar/incidents/${incidentId}`);
  return response.data;
};

export const getSOARActions = async (): Promise<{ total: number; actions: SOARAction[] }> => {
  const response = await apiClient.get('/soar/actions');
  return response.data;
};

export const getSOARAuditLogs = async (): Promise<{ total: number; logs: SOARAuditLog[] }> => {
  const response = await apiClient.get('/soar/audit');
  return response.data;
};

export const getQuarantinedEmails = async (): Promise<{ total: number; quarantined_emails: EmailSecurityStatus[] }> => {
  const response = await apiClient.get('/soar/emails/quarantine');
  return response.data;
};

export const getSuspendedUsers = async (): Promise<{ total: number; suspended_users: UserSecurityStatus[] }> => {
  const response = await apiClient.get('/soar/users/suspended');
  return response.data;
};

export const manualSuspendUser = async (userId: string, reason?: string): Promise<any> => {
  const response = await apiClient.post(`/soar/users/${userId}/suspend`, null, {
    params: { reason },
  });
  return response.data;
};

export const manualRestoreUser = async (userId: string, reason?: string): Promise<any> => {
  const response = await apiClient.post(`/soar/users/${userId}/restore`, null, {
    params: { reason },
  });
  return response.data;
};

export const manualQuarantineEmail = async (emailId: string, reason?: string): Promise<any> => {
  const response = await apiClient.post(`/soar/emails/${emailId}/quarantine`, null, {
    params: { reason },
  });
  return response.data;
};

export const manualReleaseEmail = async (emailId: string, reason?: string): Promise<any> => {
  const response = await apiClient.post(`/soar/emails/${emailId}/release`, null, {
    params: { reason },
  });
  return response.data;
};

export const triggerSOAREvent = async (req: TriggerSOARRequest): Promise<any> => {
  const response = await apiClient.post('/soar/trigger', req);
  return response.data;
};
