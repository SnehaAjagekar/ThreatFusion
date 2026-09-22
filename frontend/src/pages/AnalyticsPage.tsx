import React, { useEffect, useState } from 'react';
import { predictionApi } from '../api/predictionApi';
import type {
  SummaryResponse,
  ThreatsResponse,
  UsersResponse,
} from '../types/prediction';
import { ThreatOverTimeChart } from '../components/analytics/ThreatOverTimeChart';
import { RiskDistributionChart } from '../components/analytics/RiskDistributionChart';
import { RiskScoreDistributionChart } from '../components/analytics/RiskScoreDistributionChart';
import { UserThreatFrequencyChart } from '../components/analytics/UserThreatFrequencyChart';
import { BehavioralTrendsCard } from '../components/analytics/BehavioralTrendsCard';

interface AnalyticsPageProps {
  onSelectUser?: (userId: string) => void;
}

export const AnalyticsPage: React.FC<AnalyticsPageProps> = ({ onSelectUser }) => {
  const [summary, setSummary] = useState<SummaryResponse | null>(null);
  const [threatsData, setThreatsData] = useState<ThreatsResponse | null>(null);
  const [usersData, setUsersData] = useState<UsersResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const fetchAnalyticsData = async () => {
    try {
      setLoading(true);
      setError(null);
      const [sumRes, thrRes, usrRes] = await Promise.all([
        predictionApi.getSummary(),
        predictionApi.getThreats(500, 0),
        predictionApi.getUsers(200, 0),
      ]);
      setSummary(sumRes);
      setThreatsData(thrRes);
      setUsersData(usrRes);
    } catch (err: any) {
      setError(
        err?.response?.data?.detail ||
          'Failed to load analytics datasets from the backend API.'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnalyticsData();
  }, []);

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-8 w-64 bg-[#0f172a] rounded-lg border border-[#1e293b]" />
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="h-20 bg-[#0f172a] rounded-xl border border-[#1e293b]" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="h-72 bg-[#0f172a] rounded-xl border border-[#1e293b]" />
          <div className="h-72 bg-[#0f172a] rounded-xl border border-[#1e293b]" />
          <div className="h-72 bg-[#0f172a] rounded-xl border border-[#1e293b]" />
          <div className="h-72 bg-[#0f172a] rounded-xl border border-[#1e293b]" />
        </div>
      </div>
    );
  }

  if (error || !summary || !threatsData || !usersData) {
    return (
      <div className="p-5 rounded-xl bg-red-950/20 border border-red-900/60 text-red-300">
        <div className="flex items-center space-x-2 font-semibold mb-1">
          <svg className="w-5 h-5 text-red-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <span>Analytics Query Error</span>
        </div>
        <p className="text-xs text-slate-300">{error || 'Could not retrieve analytics telemetry.'}</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-white tracking-tight">
            Threat Analytics &amp; Anomaly Intelligence
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Enterprise-wide behavioral aggregates and anomaly distribution metrics
          </p>
        </div>
        <div className="flex items-center space-x-2">
          <span className="px-3 py-1 rounded-full text-xs font-mono bg-cyan-950/60 border border-cyan-800/40 text-cyan-400">
            {(usersData?.total_users ?? 0).toLocaleString()} Monitored Users
          </span>
          <span className="px-3 py-1 rounded-full text-xs font-mono bg-red-950/60 border border-red-800/40 text-red-400">
            {(summary?.total_threats ?? 0).toLocaleString()} Threats Flagged
          </span>
        </div>
      </div>

      {/* Threat Statistics Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <div className="bg-[#0f172a]/80 border border-[#1e293b] rounded-xl p-3 shadow-sm">
          <div className="text-[11px] font-mono text-slate-400 uppercase">Evaluated Records</div>
          <div className="text-lg font-bold font-mono text-white mt-1">
            {(summary?.total_user_days ?? 0).toLocaleString()}
          </div>
          <div className="text-[10px] text-slate-500 mt-0.5">User-day sessions</div>
        </div>

        <div className="bg-[#0f172a]/80 border border-[#1e293b] rounded-xl p-3 shadow-sm">
          <div className="text-[11px] font-mono text-red-400 uppercase">Threats Detected</div>
          <div className="text-lg font-bold font-mono text-red-400 mt-1">
            {(summary?.total_threats ?? 0).toLocaleString()}
          </div>
          <div className="text-[10px] text-red-400/70 mt-0.5">Flagged anomalous</div>
        </div>

        <div className="bg-[#0f172a]/80 border border-[#1e293b] rounded-xl p-3 shadow-sm">
          <div className="text-[11px] font-mono text-emerald-400 uppercase">Benign Baselines</div>
          <div className="text-lg font-bold font-mono text-emerald-400 mt-1">
            {(summary?.total_benign ?? 0).toLocaleString()}
          </div>
          <div className="text-[10px] text-emerald-400/70 mt-0.5">Standard activity</div>
        </div>

        <div className="bg-[#0f172a]/80 border border-[#1e293b] rounded-xl p-3 shadow-sm">
          <div className="text-[11px] font-mono text-cyan-400 uppercase">Threat Rate</div>
          <div className="text-lg font-bold font-mono text-cyan-300 mt-1">
            {(summary?.threat_percentage ?? 0).toFixed(2)}%
          </div>
          <div className="text-[10px] text-cyan-400/70 mt-0.5">Of all sessions</div>
        </div>

        <div className="bg-[#0f172a]/80 border border-[#1e293b] rounded-xl p-3 shadow-sm">
          <div className="text-[11px] font-mono text-slate-400 uppercase">Average Risk</div>
          <div className="text-lg font-bold font-mono text-amber-400 mt-1">
            {((summary?.average_risk_score ?? 0) <= 1 ? (summary?.average_risk_score ?? 0) : (summary?.average_risk_score ?? 0) / 100).toFixed(4)}
          </div>
          <div className="text-[10px] text-slate-500 mt-0.5">Mean enterprise risk</div>
        </div>

        <div className="bg-[#0f172a]/80 border border-[#1e293b] rounded-xl p-3 shadow-sm">
          <div className="text-[11px] font-mono text-red-400 uppercase">Peak Risk</div>
          <div className="text-lg font-bold font-mono text-red-400 mt-1">
            {((summary?.maximum_risk_score ?? 0) <= 1 ? (summary?.maximum_risk_score ?? 0) : (summary?.maximum_risk_score ?? 0) / 100).toFixed(4)}
          </div>
          <div className="text-[10px] text-red-400/70 mt-0.5">Maximum observed</div>
        </div>
      </div>

      {/* 2x2 Analytics Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Threats Over Time */}
        <ThreatOverTimeChart threats={threatsData?.results || []} />

        {/* Risk Distribution by Tier */}
        <RiskDistributionChart summary={summary} usersData={usersData} />

        {/* Risk Score Distribution (Histogram) */}
        <RiskScoreDistributionChart threats={threatsData?.results || []} />

        {/* Threat Frequency by User */}
        <UserThreatFrequencyChart
          users={usersData?.results || []}
          onSelectUser={(userId) => {
            if (onSelectUser) {
              onSelectUser(userId);
            }
          }}
        />
      </div>

      {/* Behavioral Anomaly Trends (Data Unavailable Clean State) */}
      <BehavioralTrendsCard />
    </div>
  );
};
