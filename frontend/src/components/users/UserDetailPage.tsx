import React, { useState } from 'react';
import type { UserSummary } from '../../types/prediction';
import { manualRestoreUser } from '../../api/soarApi';

interface UserDetailPageProps {
  userSummary: UserSummary & {
    external_email_risk_score?: number;
    unified_threatfusion_risk?: number;
    security_status?: string;
  };
  userDays: Array<{
    date: string;
    risk_score: number;
    risk_probability: number;
    prediction: number;
    status: string;
  }>;
  onBack: () => void;
  onInspect: (user: string, date: string) => void;
}

export const UserDetailPage: React.FC<UserDetailPageProps> = ({
  userSummary,
  userDays,
  onBack,
  onInspect: _onInspect,
}) => {
  const [secStatus, setSecStatus] = useState<string>(userSummary.security_status || (userSummary.number_of_threat_days > 15 ? 'SUSPENDED' : 'ACTIVE'));
  const [restoring, setRestoring] = useState<boolean>(false);
  const [restoreMessage, setRestoreMessage] = useState<string | null>(null);

  // Sort user days chronologically
  const sortedDays = [...userDays].sort((a, b) => a.date.localeCompare(b.date));

  // Find the highest risk day
  const highestDay = sortedDays.reduce(
    (max, day) => (day.risk_score > (max?.risk_score ?? -1) ? day : max),
    sortedDays[0]
  );

  // Recent activity: latest 5 days sorted reverse chronologically
  const recentActivity = [...sortedDays].reverse().slice(0, 5);

  const isHighRisk = userSummary.risk_category === 'High Risk';


  const handleRestore = async () => {
    setRestoring(true);
    try {
      await manualRestoreUser(userSummary.user, 'Restored by SOC Administrator from user profile view');
      setSecStatus('ACTIVE');
      setRestoreMessage('User security status successfully restored to ACTIVE.');
    } catch (err: any) {
      setRestoreMessage(err?.message || 'Failed to restore user');
    } finally {
      setRestoring(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header with breadcrumbs and back button */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center space-x-3">
          <button
            onClick={onBack}
            className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-[#111827] hover:bg-[#1e293b] text-slate-300 hover:text-white border border-[#1e293b] transition-colors text-xs font-mono"
            title="Return to monitored users list"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
            <span>Back to Users</span>
          </button>
          <div>
            <div className="flex items-center space-x-2 text-[11px] font-mono text-slate-400 mb-0.5">
              <button onClick={onBack} className="hover:text-cyan-400 underline">
                User Risk
              </button>
              <span>/</span>
              <span className="text-cyan-300 font-semibold">{userSummary.user}</span>
            </div>
            <div className="flex items-center space-x-3">
              <h1 className="text-xl font-bold text-white font-mono">{userSummary.user}</h1>
              <span
                className={`px-2.5 py-0.5 rounded text-xs font-semibold border ${
                  isHighRisk
                    ? 'bg-red-950 text-red-400 border-red-800/60'
                    : userSummary.risk_category === 'Medium Risk'
                    ? 'bg-amber-950 text-amber-400 border-amber-800/60'
                    : 'bg-emerald-950 text-emerald-400 border-emerald-800/60'
                }`}
              >
                {userSummary.risk_category.toUpperCase()}
              </span>
              <span className={`px-2.5 py-0.5 rounded text-xs font-mono border font-bold ${
                secStatus === 'SUSPENDED'
                  ? 'bg-rose-950 text-rose-400 border-rose-800'
                  : 'bg-emerald-950 text-emerald-400 border-emerald-800'
              }`}>
                SOAR Status: {secStatus}
              </span>
            </div>
          </div>
        </div>

        {secStatus === 'SUSPENDED' && (
          <button
            onClick={handleRestore}
            disabled={restoring}
            className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold shadow-lg shadow-emerald-950/40 transition-all disabled:opacity-50"
          >
            {restoring ? 'Restoring User...' : 'Restore User (Admin Override)'}
          </button>
        )}
      </div>

      {restoreMessage && (
        <div className="p-3 bg-emerald-950/40 border border-emerald-800/40 rounded-lg text-emerald-300 text-xs">
          {restoreMessage}
        </div>
      )}

      {/* Top Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {/* User ID */}
        <div className="p-4 rounded-xl border border-[#1e293b] bg-[#0f172a]/60 text-slate-100">
          <span className="text-[11px] font-medium text-slate-400 uppercase tracking-wider">
            User ID & Status
          </span>
          <div className="mt-2 text-2xl font-bold font-mono text-cyan-300">
            {userSummary.user}
          </div>
          <p className="text-xs text-slate-400 mt-1">Status: <span className={secStatus === 'SUSPENDED' ? 'text-rose-400 font-bold' : 'text-emerald-400 font-bold'}>{secStatus}</span></p>
        </div>

        {/* Unified Risk Score */}
        <div className="p-4 rounded-xl border border-red-900/60 bg-red-950/20 text-slate-100">
          <span className="text-[11px] font-medium text-slate-400 uppercase tracking-wider">
            Unified ThreatFusion Risk
          </span>
          <div className="mt-2 text-2xl font-bold font-mono text-red-400">
            {userSummary.unified_threatfusion_risk ? `${userSummary.unified_threatfusion_risk} / 100` : (userSummary.maximum_risk_score <= 1 ? (userSummary.maximum_risk_score * 100).toFixed(1) : userSummary.maximum_risk_score.toFixed(1))}
          </div>
          <p className="text-xs text-slate-400 mt-1">Insider & Email Risk Fusion</p>
        </div>

        {/* Threat Count */}
        <div className="p-4 rounded-xl border border-rose-900/50 bg-rose-950/20 text-slate-100">
          <span className="text-[11px] font-medium text-slate-400 uppercase tracking-wider">
            Threat Days Flagged
          </span>
          <div className="mt-2 text-2xl font-bold font-mono text-rose-300">
            {userSummary.number_of_threat_days}
          </div>
          <p className="text-xs text-slate-400 mt-1">Behavioral threat sessions</p>
        </div>

        {/* External Email Risk */}
        <div className="p-4 rounded-xl border border-amber-900/50 bg-amber-950/20 text-slate-100">
          <span className="text-[11px] font-medium text-slate-400 uppercase tracking-wider">
            External Email Risk
          </span>
          <div className="mt-2 text-2xl font-bold font-mono text-amber-300">
            {userSummary.external_email_risk_score ? `${userSummary.external_email_risk_score} / 100` : '0 / 100'}
          </div>
          <p className="text-xs text-slate-400 mt-1">CERT Email Module Score</p>
        </div>

        {/* Highest Risk Day */}
        <div className="p-4 rounded-xl border border-[#1e293b] bg-[#0f172a]/60 text-slate-100">
          <span className="text-[11px] font-medium text-slate-400 uppercase tracking-wider">
            Highest Risk Date
          </span>
          <div className="mt-2 text-lg font-bold font-mono text-slate-200 truncate">
            {highestDay?.date || 'N/A'}
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Peak Score: {highestDay ? (highestDay.risk_probability !== undefined ? highestDay.risk_probability : (highestDay.risk_score > 1 ? highestDay.risk_score / 100 : highestDay.risk_score)).toFixed(4) : 'N/A'}
          </p>
        </div>
      </div>

      {/* Recent Activity Table */}
      <div className="bg-[#0f172a]/80 border border-[#1e293b] rounded-xl p-5 shadow-sm">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-semibold text-slate-200">Recent Behavioral Sessions</h3>
          <span className="text-xs text-slate-400 font-mono">Latest recorded workdays</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs font-mono">
            <thead className="bg-[#0b0f19] text-slate-400 border-b border-[#1e293b] uppercase tracking-wider">
              <tr>
                <th className="px-3 py-2">Date</th>
                <th className="px-3 py-2">Risk Probability</th>
                <th className="px-3 py-2">Risk Score</th>
                <th className="px-3 py-2">Classification</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1e293b] text-slate-200">
              {recentActivity.map((day, idx) => (
                <tr key={`recent-${day.date}-${idx}`} className="hover:bg-slate-800/30 transition-colors">
                  <td className="px-3 py-2.5 text-slate-300">{day.date}</td>
                  <td className="px-3 py-2.5">{day.risk_probability.toFixed(4)}</td>
                  <td className="px-3 py-2.5 font-semibold">
                    <span className={(day.risk_probability !== undefined ? day.risk_probability >= 0.5 : day.risk_score >= 50) ? 'text-red-400' : 'text-slate-300'}>
                      {(day.risk_probability !== undefined ? day.risk_probability : (day.risk_score > 1 ? day.risk_score / 100 : day.risk_score)).toFixed(4)}
                    </span>
                  </td>
                  <td className="px-3 py-2.5">
                    <span
                      className={`px-2 py-0.5 rounded text-[11px] font-semibold border ${
                        day.prediction === 1
                          ? 'bg-red-950 text-red-400 border-red-800/60'
                          : 'bg-emerald-950 text-emerald-400 border-emerald-800/60'
                      }`}
                    >
                      {day.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
