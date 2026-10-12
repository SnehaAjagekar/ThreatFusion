import { apiClient } from './client';
import type {
  EmailValidationReport,
  EmailThreatSummary,
  EmailThreatResult,
  SingleEmailAnalysisRequest,
  SingleEmailAnalysisResponse,
  UnifiedUserRiskProfile
} from '../types/emailThreat';

export const uploadCertEmailCsv = async (file: File): Promise<EmailValidationReport> => {
  const formData = new FormData();
  formData.append('file', file);
  const response = await apiClient.post<EmailValidationReport>('/email-threats/upload', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return response.data;
};

export const analyzeEmailDataset = async (uploadId?: number): Promise<{
  status: string;
  message: string;
  summary: any;
  results: EmailThreatResult[];
}> => {
  const response = await apiClient.post('/email-threats/analyze', null, {
    params: uploadId ? { upload_id: uploadId } : {},
  });
  return response.data;
};

export const getEmailThreatSummary = async (): Promise<EmailThreatSummary> => {
  const response = await apiClient.get<EmailThreatSummary>('/email-threats/summary');
  return response.data;
};

export const getEmailThreatResults = async (
  user?: string,
  classification?: string,
  limit: number = 100,
  offset: number = 0
): Promise<{ total: number; returned: number; results: EmailThreatResult[] }> => {
  const response = await apiClient.get('/email-threats/results', {
    params: { user, classification, limit, offset },
  });
  return response.data;
};

export const getEmailResultExplanation = async (resultId: string): Promise<any> => {
  const response = await apiClient.get(`/email-threats/results/${resultId}/explanation`);
  return response.data;
};

export const analyzeSingleEmail = async (
  payload: SingleEmailAnalysisRequest
): Promise<SingleEmailAnalysisResponse> => {
  const response = await apiClient.post<SingleEmailAnalysisResponse>(
    '/email-threats/analyze-single',
    payload
  );
  return response.data;
};

export const getUnifiedUsers = async (): Promise<{ total_users: number; users: UnifiedUserRiskProfile[] }> => {
  const response = await apiClient.get('/email-threats/unified-users');
  return response.data;
};
