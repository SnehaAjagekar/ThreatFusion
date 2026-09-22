/**
 * Centralized API Integration Layer
 * All backend HTTP communication is encapsulated here.
 * Components must NOT perform direct axios/fetch calls.
 */

import axios, { type AxiosInstance } from 'axios';
import type {
  PredictionResult,
  FeatureImpact,
  ExplanationResult,
  ExplanationResponse,
  SummaryResponse,
  ThreatsResponse,
  UsersResponse,
  UserSummary,
  PredictionResponse,
} from '../types/prediction';

// Re-export all typed domain models
export type {
  PredictionResult,
  FeatureImpact,
  ExplanationResult,
  ExplanationResponse,
  SummaryResponse,
  ThreatsResponse,
  UsersResponse,
  UserSummary,
  PredictionResponse,
};

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000/api/v1';

// Base Axios instance
export const apiClient: AxiosInstance = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 60000,
});

// Response error handler interceptor
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    // Provide normalized error diagnostic
    const detail =
      error?.response?.data?.detail ||
      error?.message ||
      'Network communication error connecting to backend';
    return Promise.reject(new Error(detail));
  }
);

/**
 * Centralized SOC Threat Intelligence & Prediction Service
 */
export const api = {
  /**
   * Fetch aggregate dataset metrics and risk distributions
   */
  getSummary: async (): Promise<SummaryResponse> => {
    const response = await apiClient.get<SummaryResponse>('/prediction/summary/');
    return response.data;
  },

  /**
   * Fetch paginated threat incidents (user-days flagged as anomalous)
   */
  getThreats: async (limit: number = 100, offset: number = 0): Promise<ThreatsResponse> => {
    const response = await apiClient.get<ThreatsResponse>('/prediction/threats/', {
      params: { limit, offset },
    });
    return response.data;
  },

  /**
   * Fetch aggregated user risk profiles
   */
  getUsers: async (limit: number = 100, offset: number = 0): Promise<UsersResponse> => {
    const response = await apiClient.get<UsersResponse>('/prediction/users/', {
      params: { limit, offset },
    });
    return response.data;
  },

  /**
   * Fetch user-day sessions, optionally filtered by user ID
   */
  getPredictions: async (
    user?: string,
    limit: number = 500,
    offset: number = 0
  ): Promise<PredictionResponse> => {
    const response = await apiClient.get<PredictionResponse>('/prediction/', {
      params: { user, limit, offset },
    });
    return response.data;
  },

  /**
   * Fetch XGBoost TreeExplainer SHAP attribution breakdown for a specific user and date
   */
  getExplanation: async (user: string, date: string): Promise<ExplanationResult> => {
    const response = await apiClient.get<ExplanationResult>(
      `/prediction/${user}/${date}/explanation`
    );
    return response.data;
  },

  /**
   * Fetch status of raw datasets and predictions cache
   */
  getIngestStatus: async (): Promise<IngestStatusResponse> => {
    const response = await apiClient.get<IngestStatusResponse>('/ingest/status');
    return response.data;
  },

  /**
   * Upload one or more CERT insider threat activity CSV datasets
   */
  uploadDatasets: async (formData: FormData): Promise<{ status: string; message: string; uploaded_files: string[] }> => {
    const response = await apiClient.post('/ingest/upload', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
      timeout: 300000, // 5 min timeout for large file uploads
    });
    return response.data;
  },

  /**
   * Run the full end-to-end ML feature engineering and XGBoost prediction pipeline
   */
  runPipeline: async (): Promise<{
    status: string;
    message: string;
    total_user_days_evaluated: number;
    threats_detected: number;
    benign_activities: number;
    threat_percentage: number;
  }> => {
    const response = await apiClient.post('/ingest/run-pipeline', {}, {
      timeout: 600000, // 10 min timeout for ML training/prediction
    });
    return response.data;
  },
};

export interface DatasetFileInfo {
  name: string;
  exists: boolean;
  size_mb: number;
  last_modified?: string;
}

export interface IngestStatusResponse {
  datasets: Record<'logon' | 'device' | 'file' | 'email', DatasetFileInfo>;
  pipeline_ready: boolean;
  cache_exists: boolean;
  cache_size_mb: number;
  last_cache_update?: string;
}

// Aliased for backwards-compatibility with existing predictionApi imports
export const predictionApi = api;

export default api;
