import React from 'react';
import type { UserSummary } from '../../types/prediction';

export type UserSortField = 'user' | 'number_of_threat_days' | 'maximum_risk_score' | 'average_risk_score';

interface UsersTableProps {
  users: (UserSummary & { last_activity?: string })[];
  onSelectUser: (user: UserSummary) => void;
  sortField?: UserSortField;
  sortDirection?: 'asc' | 'desc';
  onSort?: (field: UserSortField) => void;
}

export const UsersTable: React.FC<UsersTableProps> = ({
  users,
  onSelectUser,
  sortField,
  sortDirection,
  onSort,
}) => {
  const renderSortIndicator = (field: UserSortField) => {
    if (sortField !== field) return <span className="opacity-30 ml-1">↕</span>;
    return (
      <span className="text-cyan-400 ml-1 font-bold">
        {sortDirection === 'asc' ? '▲' : '▼'}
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
                onClick={() => onSort && onSort('user')}
                className={`px-4 py-3.5 ${onSort ? 'cursor-pointer hover:text-white transition-colors' : ''}`}
              >
                User {onSort && renderSortIndicator('user')}
              </th>
              <th
                onClick={() => onSort && onSort('number_of_threat_days')}
                className={`px-4 py-3.5 ${onSort ? 'cursor-pointer hover:text-white transition-colors' : ''}`}
              >
                Threat Count {onSort && renderSortIndicator('number_of_threat_days')}
              </th>
              <th
                onClick={() => onSort && onSort('maximum_risk_score')}
                className={`px-4 py-3.5 ${onSort ? 'cursor-pointer hover:text-white transition-colors' : ''}`}
              >
                Highest Risk {onSort && renderSortIndicator('maximum_risk_score')}
              </th>
              <th
                onClick={() => onSort && onSort('average_risk_score')}
                className={`px-4 py-3.5 ${onSort ? 'cursor-pointer hover:text-white transition-colors' : ''}`}
              >
                Average Risk {onSort && renderSortIndicator('average_risk_score')}
              </th>
              <th className="px-4 py-3.5">Last Activity</th>
              <th className="px-4 py-3.5">Risk Level</th>
              <th className="px-4 py-3.5">Status</th>
              <th className="px-4 py-3.5 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#1e293b] text-slate-200">
            {users.length === 0 ? (
              <tr>
                <td colSpan={8} className="px-4 py-12 text-center text-slate-500">
                  No users match the search criteria.
                </td>
              </tr>
            ) : (
              users.map((u) => {
                const isHighRisk = u.risk_category === 'High Risk';
                const hasThreats = u.number_of_threat_days > 0;

                return (
                  <tr
                    key={u.user}
                    onClick={() => onSelectUser(u)}
                    className={`hover:bg-slate-800/40 cursor-pointer transition-colors ${
                      hasThreats ? 'bg-red-950/10' : ''
                    }`}
                  >
                    {/* User */}
                    <td className="px-4 py-3 font-mono font-medium text-cyan-300">
                      {u.user}
                    </td>

                    {/* Threat Count */}
                    <td className="px-4 py-3 font-mono">
                      <span
                        className={
                          hasThreats
                            ? 'text-red-400 font-bold'
                            : 'text-slate-400'
                        }
                      >
                        {u.number_of_threat_days}
                      </span>
                    </td>

                    {/* Highest Risk */}
                    <td className="px-4 py-3 font-mono font-semibold">
                      <span className={(u.maximum_risk_score <= 1 ? u.maximum_risk_score >= 0.5 : u.maximum_risk_score >= 50) ? 'text-red-400' : 'text-slate-200'}>
                        {(u.maximum_risk_score <= 1 ? u.maximum_risk_score : u.maximum_risk_score / 100).toFixed(4)}
                      </span>
                    </td>

                    {/* Average Risk */}
                    <td className="px-4 py-3 font-mono text-slate-300">
                      {(u.average_risk_score <= 1 ? u.average_risk_score : u.average_risk_score / 100).toFixed(4)}
                    </td>

                    {/* Last Activity */}
                    <td className="px-4 py-3 font-mono text-slate-300">
                      {u.last_activity || 'Recent'}
                    </td>

                    {/* Risk Level */}
                    <td className="px-4 py-3">
                      <span
                        className={`px-2 py-0.5 rounded text-[11px] font-semibold border ${
                          isHighRisk
                            ? 'bg-red-950 text-red-400 border-red-800/60'
                            : u.risk_category === 'Medium Risk'
                            ? 'bg-amber-950 text-amber-400 border-amber-800/60'
                            : 'bg-emerald-950 text-emerald-400 border-emerald-800/60'
                        }`}
                      >
                        {u.risk_category}
                      </span>
                    </td>

                    {/* Status */}
                    <td className="px-4 py-3">
                      <span className="inline-flex items-center space-x-1.5">
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            hasThreats ? 'bg-red-400' : 'bg-emerald-400'
                          }`}
                        />
                        <span className="capitalize text-slate-300">
                          {u.status}
                        </span>
                      </span>
                    </td>

                    {/* Action */}
                    <td className="px-4 py-3 text-right">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectUser(u);
                        }}
                        className="px-3 py-1 rounded bg-slate-800 hover:bg-slate-700 text-cyan-300 border border-slate-700 hover:border-cyan-500/40 text-[11px] font-medium transition-colors"
                      >
                        Inspect Profile →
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
