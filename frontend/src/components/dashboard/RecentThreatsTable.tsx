import React from 'react';
import type { PredictionResult } from '../../types/prediction';

interface RecentThreatsTableProps {
  threats: PredictionResult[];
  onViewAll: () => void;
  onInspect: (user: string, date: string) => void;
  onSelectUser?: (user: string) => void;
}

export const RecentThreatsTable: React.FC<RecentThreatsTableProps> = ({
  threats,
  onViewAll,
  onInspect,
  onSelectUser,
}) => {
  return (
    <div className="bg-[#0f172a]/70 border border-[#1e293b] rounded-xl overflow-hidden shadow-sm">
      <div className="p-4 border-b border-[#1e293b] flex items-center justify-between">
        <div>
          <h3 className="text-sm font-semibold text-slate-200">Recent High-Risk Threat Incidents</h3>
          <p className="text-xs text-slate-400 mt-0.5">Specific employee workdays where behavioral anomalies exceeded the safety threshold</p>
        </div>
        <button
          onClick={onViewAll}
          className="text-xs font-medium text-cyan-400 hover:text-cyan-300 hover:underline flex items-center space-x-1"
        >
          <span>View All Threats</span>
          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
          </svg>
        </button>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-[#0b0f19] text-slate-400 border-b border-[#1e293b] uppercase tracking-wider font-mono">
            <tr>
              <th className="px-4 py-3">User</th>
              <th className="px-4 py-3">Date</th>
              <th className="px-4 py-3">Risk Score</th>
              <th className="px-4 py-3">Risk Level</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#1e293b] text-slate-200">
            {threats.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                  No critical threats recorded in this view.
                </td>
              </tr>
            ) : (
              threats.map((row, idx) => {
                const rawProb = row.risk_probability !== undefined ? row.risk_probability : (row.risk_score > 1 ? row.risk_score / 100 : row.risk_score);
                const displayScore = rawProb.toFixed(4);
                const isCritical = rawProb >= 0.80;

                return (
                  <tr
                    key={`${row.user}-${row.date}-${idx}`}
                    className="hover:bg-slate-800/30 transition-colors bg-red-950/10"
                  >
                    <td className="px-4 py-3 font-mono font-medium">
                      <button
                        onClick={() => {
                          if (onSelectUser) {
                            onSelectUser(row.user);
                          } else {
                            window.location.hash = `#/users/${row.user}`;
                          }
                        }}
                        className="text-cyan-300 hover:text-cyan-200 hover:underline inline-flex items-center space-x-1 group"
                        title={`Open profile details for user ${row.user}`}
                      >
                        <span>{row.user}</span>
                        <span className="opacity-0 group-hover:opacity-100 text-[10px] text-cyan-400">↗</span>
                      </button>
                    </td>
                    <td className="px-4 py-3 text-slate-400 font-mono">
                      {row.date}
                    </td>
                    <td className="px-4 py-3 font-mono font-semibold">
                      <span className="text-red-400">{displayScore}</span>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`px-2 py-0.5 rounded text-[11px] font-semibold border ${
                          isCritical
                            ? 'bg-red-950 text-red-400 border-red-800/50'
                            : 'bg-amber-950 text-amber-400 border-amber-800/50'
                        }`}
                      >
                        {isCritical ? 'CRITICAL' : 'HIGH'}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span className="inline-flex items-center space-x-1 text-slate-300">
                        <span className="w-1.5 h-1.5 rounded-full bg-red-500"></span>
                        <span className="capitalize">{row.status.toLowerCase()}</span>
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        onClick={() => onInspect(row.user, row.date)}
                        className="px-2.5 py-1 text-[11px] font-medium rounded bg-slate-800 hover:bg-slate-700 text-cyan-300 border border-slate-700 hover:border-cyan-500/40 transition-colors"
                      >
                        Inspect SHAP
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
