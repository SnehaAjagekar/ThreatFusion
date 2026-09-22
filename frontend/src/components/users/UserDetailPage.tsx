import React from 'react';
import type { UserSummary } from '../../types/prediction';

interface UserDetailPageProps {
  userSummary: UserSummary;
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
  onInspect,
}) => {
  // Sort user days chronologically
  const sortedDays = [...userDays].sort((a, b) => a.date.localeCompare(b.date));

  // Find the highest risk day
  const highestDay = sortedDays.reduce(
    (max, day) => (day.risk_score > (max?.risk_score ?? -1) ? day : max),
    sortedDays[0]
  );

  // Recent activity: latest 5 days sorted reverse chronologically
  const recentActivity = [...sortedDays].reverse().slice(0, 5);

  const benignCount = userSummary.total_active_days - userSummary.number_of_threat_days;
  const isHighRisk = userSummary.risk_category === 'High Risk';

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
              <span className="px-2 py-0.5 rounded text-xs font-mono bg-slate-800 text-slate-300 border border-slate-700">
                Status: {userSummary.status}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Top Metric Cards: User ID, Overall Risk Score, Threat Count, Benign Activity, Highest Risk Day */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {/* User ID */}
        <div className="p-4 rounded-xl border border-[#1e293b] bg-[#0f172a]/60 text-slate-100">
          <span className="text-[11px] font-medium text-slate-400 uppercase tracking-wider">
            User ID
          </span>
          <div className="mt-2 text-2xl font-bold font-mono text-cyan-300">
            {userSummary.user}
          </div>
          <p className="text-xs text-slate-400 mt-1">Total Active Days: {userSummary.total_active_days}</p>
        </div>

        {/* Overall Risk Score */}
        <div className="p-4 rounded-xl border border-red-900/60 bg-red-950/20 text-slate-100">
          <span className="text-[11px] font-medium text-slate-400 uppercase tracking-wider">
            Overall Risk Score
          </span>
          <div className="mt-2 text-2xl font-bold font-mono text-red-400">
            {(userSummary.maximum_risk_score <= 1 ? userSummary.maximum_risk_score : userSummary.maximum_risk_score / 100).toFixed(4)}
          </div>
          <p className="text-xs text-slate-400 mt-1">Average: {(userSummary.average_risk_score <= 1 ? userSummary.average_risk_score : userSummary.average_risk_score / 100).toFixed(4)}</p>
        </div>

        {/* Threat Count */}
        <div className="p-4 rounded-xl border border-rose-900/50 bg-rose-950/20 text-slate-100">
          <span className="text-[11px] font-medium text-slate-400 uppercase tracking-wider">
            Threat Count
          </span>
          <div className="mt-2 text-2xl font-bold font-mono text-rose-300">
            {userSummary.number_of_threat_days}
          </div>
          <p className="text-xs text-slate-400 mt-1">Flagged malicious sessions</p>
        </div>

        {/* Benign Activity */}
        <div className="p-4 rounded-xl border border-emerald-900/50 bg-emerald-950/20 text-slate-100">
          <span className="text-[11px] font-medium text-slate-400 uppercase tracking-wider">
            Benign Activity
          </span>
          <div className="mt-2 text-2xl font-bold font-mono text-emerald-400">
            {benignCount}
          </div>
          <p className="text-xs text-slate-400 mt-1">Standard baseline sessions</p>
        </div>

        {/* Highest Risk Day */}
        <div className="p-4 rounded-xl border border-[#1e293b] bg-[#0f172a]/60 text-slate-100">
          <span className="text-[11px] font-medium text-slate-400 uppercase tracking-wider">
            Highest Risk Day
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
          <h3 className="text-sm font-semibold text-slate-200">Recent Activity</h3>
          <span className="text-xs text-slate-400 font-mono">Latest recorded sessions</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#0b0f19] text-slate-400 border-b border-[#1e293b] uppercase tracking-wider font-mono">
              <tr>
                <th className="px-3 py-2">Date</th>
                <th className="px-3 py-2">Risk Probability</th>
                <th className="px-3 py-2">Risk Score</th>
                <th className="px-3 py-2">Classification</th>
                <th className="px-3 py-2 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1e293b] text-slate-200">
              {recentActivity.map((day, idx) => (
                <tr key={`recent-${day.date}-${idx}`} className="hover:bg-slate-800/30 transition-colors">
                  <td className="px-3 py-2.5 font-mono text-slate-300">{day.date}</td>
                  <td className="px-3 py-2.5 font-mono">{day.risk_probability.toFixed(4)}</td>
                  <td className="px-3 py-2.5 font-mono font-semibold">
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
                  <td className="px-3 py-2.5 text-right">
                    <button
                      onClick={() => onInspect(userSummary.user, day.date)}
                      className="px-2.5 py-0.5 rounded bg-cyan-950/60 hover:bg-cyan-900/60 text-cyan-300 border border-cyan-800/40 text-[11px] font-medium transition-colors"
                    >
                      Inspect SHAP
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Risk Timeline (Chronological Activity to spot unusual behavioral changes) */}
      <div className="bg-[#0f172a]/80 border border-[#1e293b] rounded-xl p-5 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-sm font-semibold text-slate-200">Risk Timeline</h3>
            <p className="text-xs text-slate-400">
              Chronological behavior tracking to spot sudden changes from baseline
            </p>
          </div>
          <span className="text-[11px] font-mono text-slate-400">
            {sortedDays.length} total sessions
          </span>
        </div>

        {/* Timeline Items */}
        <div className="space-y-2 max-h-96 overflow-y-auto pr-1">
          {sortedDays.map((day, idx) => {
            const isThreat = day.prediction === 1;
            const score = Number(day.risk_score);
            const rawScore = day.risk_probability !== undefined ? day.risk_probability : (score > 1 ? score / 100 : score);

            return (
              <div
                key={`${day.date}-${idx}`}
                className={`p-3 rounded-lg border flex items-center justify-between gap-4 transition-colors ${
                  isThreat
                    ? 'bg-red-950/25 border-red-900/60 shadow-sm'
                    : 'bg-[#0d121f] border-[#1e293b]'
                }`}
              >
                <div className="flex items-center space-x-3 min-w-[8rem]">
                  <span
                    className={`w-2 h-2 rounded-full ${
                      isThreat ? 'bg-red-400 animate-pulse' : 'bg-emerald-500'
                    }`}
                  />
                  <span className="font-mono text-xs text-slate-300 font-medium">
                    {day.date}
                  </span>
                </div>

                {/* Progress bar representing risk score */}
                <div className="flex-1 max-w-md hidden sm:block">
                  <div className="flex items-center justify-between text-[10px] text-slate-400 mb-1">
                    <span>Threat Probability</span>
                    <span className="font-mono font-medium text-slate-200">
                      {rawScore.toFixed(4)}
                    </span>
                  </div>
                  <div className="w-full bg-slate-800 rounded-full h-1.5 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        rawScore >= 0.8
                          ? 'bg-red-500'
                          : rawScore >= 0.5
                          ? 'bg-rose-500'
                          : rawScore >= 0.2
                          ? 'bg-amber-500'
                          : 'bg-emerald-500'
                      }`}
                      style={{ width: `${Math.min(100, Math.max(2, rawScore * 100))}%` }}
                    />
                  </div>
                </div>

                <div className="flex items-center space-x-3">
                  <span
                    className={`px-2 py-0.5 rounded text-[11px] font-semibold border ${
                      score >= 80
                        ? 'bg-red-950 text-red-400 border-red-800/60'
                        : score >= 50
                        ? 'bg-rose-950 text-rose-300 border-rose-800/40'
                        : score >= 20
                        ? 'bg-amber-950 text-amber-400 border-amber-800/40'
                        : 'bg-emerald-950 text-emerald-400 border-emerald-800/40'
                    }`}
                  >
                    {score >= 80 ? 'CRITICAL' : score >= 50 ? 'HIGH' : score >= 20 ? 'MEDIUM' : 'LOW'}
                  </span>

                  <button
                    onClick={() => onInspect(userSummary.user, day.date)}
                    className="px-3 py-1 rounded bg-cyan-950/60 hover:bg-cyan-900/60 text-cyan-300 hover:text-cyan-200 border border-cyan-800/40 text-[11px] font-medium transition-colors"
                  >
                    Inspect SHAP
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
