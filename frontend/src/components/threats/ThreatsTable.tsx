import React from 'react';
import type { PredictionResult } from '../../types/prediction';

export type SortField = 'risk_score' | 'date' | 'user';
export type SortDirection = 'asc' | 'desc';

interface ThreatsTableProps {
  threats: PredictionResult[];
  sortField: SortField;
  sortDirection: SortDirection;
  onSort: (field: SortField) => void;
  onInspect: (user: string, date: string) => void;
  onSelectUser?: (user: string) => void;
}

export const ThreatsTable: React.FC<ThreatsTableProps> = ({
  threats,
  sortField,
  sortDirection,
  onSort,
  onInspect,
  onSelectUser,
}) => {
  const renderSortIndicator = (field: SortField) => {
    if (sortField !== field) return <span className="opacity-30 ml-1">↕</span>;
    return <span className="ml-1 text-cyan-400">{sortDirection === 'asc' ? '↑' : '↓'}</span>;
  };

  const getRiskBadge = (score: number) => {
    if (score >= 80) {
      return (
        <span className="px-2 py-0.5 rounded text-[11px] font-semibold bg-red-950 text-red-400 border border-red-800/60 shadow-sm shadow-red-950/40">
          CRITICAL
        </span>
      );
    }
    if (score >= 50) {
      return (
        <span className="px-2 py-0.5 rounded text-[11px] font-semibold bg-rose-950/80 text-rose-300 border border-rose-800/40">
          HIGH
        </span>
      );
    }
    if (score >= 20) {
      return (
        <span className="px-2 py-0.5 rounded text-[11px] font-semibold bg-amber-950 text-amber-400 border border-amber-800/40">
          MEDIUM
        </span>
      );
    }
    return (
      <span className="px-2 py-0.5 rounded text-[11px] font-semibold bg-emerald-950 text-emerald-400 border border-emerald-800/40">
        LOW
      </span>
    );
  };

  return (
    <div className="bg-[#0f172a]/80 border border-[#1e293b] rounded-xl overflow-hidden shadow-sm">
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-[#0b0f19] text-slate-400 border-b border-[#1e293b] uppercase tracking-wider font-mono select-none">
            <tr>
              <th
                onClick={() => onSort('user')}
                className="px-4 py-3.5 cursor-pointer hover:text-slate-200 transition-colors"
              >
                <div className="flex items-center">
                  <span>User</span>
                  {renderSortIndicator('user')}
                </div>
              </th>
              <th
                onClick={() => onSort('date')}
                className="px-4 py-3.5 cursor-pointer hover:text-slate-200 transition-colors"
              >
                <div className="flex items-center">
                  <span>Date</span>
                  {renderSortIndicator('date')}
                </div>
              </th>
              <th className="px-4 py-3.5">
                <span>Risk Probability</span>
              </th>
              <th
                onClick={() => onSort('risk_score')}
                className="px-4 py-3.5 cursor-pointer hover:text-slate-200 transition-colors"
              >
                <div className="flex items-center">
                  <span>Risk Score</span>
                  {renderSortIndicator('risk_score')}
                </div>
              </th>
              <th className="px-4 py-3.5">
                <span>Risk Level</span>
              </th>
              <th className="px-4 py-3.5">
                <span>Status</span>
              </th>
              <th className="px-4 py-3.5 text-right">
                <span>Action</span>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#1e293b] text-slate-200">
            {threats.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-12 text-center text-slate-500">
                  <div className="flex flex-col items-center justify-center space-y-2">
                    <svg className="w-8 h-8 text-slate-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                    </svg>
                    <span>No incidents match the selected filter criteria.</span>
                  </div>
                </td>
              </tr>
            ) : (
              threats.map((row, idx) => {
                const score = Number(row.risk_score);
                const rawScore = row.risk_probability !== undefined ? row.risk_probability : (score > 1 ? score / 100 : score);
                const prob = rawScore.toFixed(4);
                const isThreat = row.prediction === 1;

                return (
                  <tr
                    key={`${row.user}-${row.date}-${idx}`}
                    className={`hover:bg-slate-800/40 transition-colors ${
                      isThreat ? 'bg-red-950/10' : ''
                    }`}
                  >
                    {/* User */}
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

                    {/* Date */}
                    <td className="px-4 py-3 font-mono text-slate-400">
                      {row.date}
                    </td>

                    {/* Probability */}
                    <td className="px-4 py-3 font-mono text-slate-300">
                      {prob}
                    </td>

                    {/* Risk Score + Bar */}
                    <td className="px-4 py-3">
                      <div className="flex items-center space-x-2">
                        <span className="font-mono font-semibold text-slate-100 min-w-[3.5rem]">
                          {prob}
                        </span>
                        <div className="w-20 bg-slate-800 rounded-full h-1.5 overflow-hidden">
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
                    </td>

                    {/* Risk Level Badge */}
                    <td className="px-4 py-3">
                      {getRiskBadge(score)}
                    </td>

                    {/* Status */}
                    <td className="px-4 py-3">
                      <span className="inline-flex items-center space-x-1.5">
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            isThreat ? 'bg-red-400' : 'bg-emerald-400'
                          }`}
                        />
                        <span className="capitalize text-slate-300">
                          {row.status}
                        </span>
                      </span>
                    </td>

                    {/* Action */}
                    <td className="px-4 py-3 text-right">
                      <button
                        onClick={() => onInspect(row.user, row.date)}
                        className="px-3 py-1 rounded bg-cyan-950/60 hover:bg-cyan-900/60 text-cyan-300 hover:text-cyan-200 border border-cyan-800/40 hover:border-cyan-700 transition-colors text-[11px] font-medium"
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
