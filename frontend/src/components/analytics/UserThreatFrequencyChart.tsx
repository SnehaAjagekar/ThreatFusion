import React, { useMemo } from 'react';
import type { UserSummary } from '../../types/prediction';

interface UserThreatFrequencyChartProps {
  users: UserSummary[];
  onSelectUser?: (userId: string) => void;
}

export const UserThreatFrequencyChart: React.FC<UserThreatFrequencyChartProps> = ({
  users,
  onSelectUser,
}) => {
  const topUsers = useMemo(() => {
    return [...users]
      .filter((u) => u.number_of_threat_days > 0)
      .sort((a, b) => b.number_of_threat_days - a.number_of_threat_days)
      .slice(0, 8);
  }, [users]);

  const maxThreatCount = useMemo(() => {
    return topUsers.length > 0 ? Math.max(...topUsers.map((u) => u.number_of_threat_days)) : 1;
  }, [topUsers]);

  return (
    <div className="bg-[#0f172a]/80 border border-[#1e293b] rounded-xl p-5 shadow-sm space-y-3">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-semibold text-slate-200">Threat Frequency by User</h3>
          <p className="text-xs text-slate-400">Top repeated actors with recurrent behavioral violations</p>
        </div>
        <span className="text-xs font-mono text-cyan-400 bg-cyan-950/60 border border-cyan-800/40 px-2 py-0.5 rounded">
          Top {topUsers.length} High-Risk Users
        </span>
      </div>

      <div className="space-y-3 pt-2">
        {topUsers.length === 0 ? (
          <div className="text-center py-8 text-xs text-slate-500 font-mono">
            No repeated threat users detected.
          </div>
        ) : (
          topUsers.map((u) => {
            const percentage = Math.min(100, Math.round((u.number_of_threat_days / maxThreatCount) * 100));

            return (
              <div
                key={u.user}
                className="group p-2.5 rounded-lg bg-[#0b0f19] border border-[#1e293b] hover:border-cyan-500/40 transition-colors"
              >
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <div className="flex items-center space-x-2">
                    <span className="font-mono font-semibold text-cyan-300">{u.user}</span>
                    <span className="text-[11px] text-slate-400">
                      Max Risk:{' '}
                      <span className="text-red-400 font-mono font-medium">
                        {u.maximum_risk_score.toFixed(1)}
                      </span>
                    </span>
                  </div>

                  <div className="flex items-center space-x-2">
                    <span className="font-mono font-bold text-red-400">
                      {u.number_of_threat_days} threat{u.number_of_threat_days !== 1 ? 's' : ''}
                    </span>
                    {onSelectUser && (
                      <button
                        onClick={() => onSelectUser(u.user)}
                        className="opacity-0 group-hover:opacity-100 transition-opacity text-[11px] text-cyan-400 hover:text-cyan-300 underline font-mono"
                      >
                        Profile →
                      </button>
                    )}
                  </div>
                </div>

                {/* Relative progress bar */}
                <div className="w-full bg-[#1e293b] h-1.5 rounded-full overflow-hidden">
                  <div
                    className="bg-gradient-to-r from-amber-500 to-red-500 h-full rounded-full transition-all duration-500"
                    style={{ width: `${percentage}%` }}
                  />
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
