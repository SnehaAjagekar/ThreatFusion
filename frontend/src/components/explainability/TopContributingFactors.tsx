import React from 'react';
import type { FeatureImpact } from '../../types/prediction';

interface TopContributingFactorsProps {
  features: FeatureImpact[];
}

export const TopContributingFactors: React.FC<TopContributingFactorsProps> = ({ features }) => {
  // Sort strictly by absolute SHAP impact
  const sortedFeatures = [...features].sort(
    (a, b) => Math.abs(b.shap_value) - Math.abs(a.shap_value)
  );

  return (
    <div className="bg-[#0f172a]/80 border border-[#1e293b] rounded-xl overflow-hidden shadow-sm">
      <div className="p-4 border-b border-[#1e293b]">
        <h3 className="text-sm font-semibold text-slate-200">
          Top Contributing Factors
        </h3>
        <p className="text-xs text-slate-400">
          Ranked behavioral drivers ordered by absolute SHAP attribution magnitude
        </p>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-[#0b0f19] text-slate-400 border-b border-[#1e293b] uppercase tracking-wider font-mono">
            <tr>
              <th className="px-4 py-3">Rank</th>
              <th className="px-4 py-3">Feature</th>
              <th className="px-4 py-3">SHAP Value</th>
              <th className="px-4 py-3">Impact Direction</th>
              <th className="px-4 py-3 text-right">Relative Influence</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#1e293b] text-slate-200">
            {sortedFeatures.map((f, idx) => {
              const isPositive = f.shap_value > 0;
              const absVal = Math.abs(f.shap_value);
              const maxVal = Math.abs(sortedFeatures[0]?.shap_value || 1);
              const relativePercent = Math.min(100, (absVal / (maxVal || 1)) * 100);

              return (
                <tr key={`${f.feature}-${idx}`} className="hover:bg-slate-800/30 transition-colors">
                  {/* Rank */}
                  <td className="px-4 py-3 font-mono text-slate-500 font-bold">
                    #{idx + 1}
                  </td>

                  {/* Feature Name */}
                  <td className="px-4 py-3 font-mono font-medium text-slate-200">
                    {f.feature}
                  </td>

                  {/* SHAP Value */}
                  <td className="px-4 py-3 font-mono font-semibold">
                    <span className={isPositive ? 'text-red-400' : 'text-emerald-400'}>
                      {isPositive ? `+${f.shap_value.toFixed(5)}` : f.shap_value.toFixed(5)}
                    </span>
                  </td>

                  {/* Impact Direction */}
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex items-center space-x-1 px-2 py-0.5 rounded text-[11px] font-semibold border ${
                        isPositive
                          ? 'bg-red-950 text-red-400 border-red-800/60'
                          : 'bg-emerald-950 text-emerald-400 border-emerald-800/60'
                      }`}
                    >
                      <span>{isPositive ? '↑ Increased Risk' : '↓ Reduced Risk'}</span>
                    </span>
                  </td>

                  {/* Relative Influence Visual Bar */}
                  <td className="px-4 py-3 text-right">
                    <div className="flex items-center justify-end space-x-2">
                      <div className="w-24 bg-slate-800 rounded-full h-1.5 overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            isPositive ? 'bg-red-500' : 'bg-emerald-500'
                          }`}
                          style={{ width: `${relativePercent}%` }}
                        />
                      </div>
                      <span className="font-mono text-slate-400 text-[10px] min-w-[2.5rem]">
                        {relativePercent.toFixed(0)}%
                      </span>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};
