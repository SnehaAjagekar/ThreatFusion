import React, { useMemo } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
  ReferenceLine,
} from 'recharts';
import type { FeatureImpact } from '../../types/prediction';

interface ShapBarChartProps {
  features: FeatureImpact[];
}

export const ShapBarChart: React.FC<ShapBarChartProps> = ({ features }) => {
  // Sort strictly by absolute SHAP impact magnitude descending
  const sortedFeatures = useMemo(() => {
    return [...features].sort((a, b) => Math.abs(b.shap_value) - Math.abs(a.shap_value));
  }, [features]);

  // Format data for horizontal bar chart
  // Positive SHAP: increases risk (red/crimson, extends right toward Higher Risk)
  // Negative SHAP: decreases risk (emerald/green, extends left toward Lower Risk)
  const chartData = useMemo(() => {
    return sortedFeatures.map((f) => ({
      name: f.feature,
      shap: Number(f.shap_value.toFixed(4)),
      absoluteShap: Math.abs(f.shap_value),
      impact: f.impact,
      color: f.shap_value >= 0 ? '#ef4444' : '#10b981',
      formattedFeature: f.feature.replace(/_/g, ' '),
    }));
  }, [sortedFeatures]);

  // Generate dynamic explanatory narrative based on actual SHAP values
  const dynamicExplanation = useMemo(() => {
    if (!sortedFeatures || sortedFeatures.length === 0) return null;

    const positiveFeatures = sortedFeatures.filter((f) => f.shap_value > 0);
    const negativeFeatures = sortedFeatures.filter((f) => f.shap_value < 0);

    const topPositive = positiveFeatures[0];
    const topNegative = negativeFeatures[0];

    return {
      positiveCount: positiveFeatures.length,
      negativeCount: negativeFeatures.length,
      topPositiveName: topPositive ? topPositive.feature.replace(/_/g, ' ') : null,
      topPositiveVal: topPositive ? topPositive.shap_value.toFixed(4) : null,
      topNegativeName: topNegative ? topNegative.feature.replace(/_/g, ' ') : null,
      topNegativeVal: topNegative ? topNegative.shap_value.toFixed(4) : null,
    };
  }, [sortedFeatures]);

  return (
    <div className="bg-[#0f172a]/80 border border-[#1e293b] rounded-xl p-5 shadow-sm space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#1e293b] pb-3">
        <div>
          <h3 className="text-sm font-semibold text-slate-200">
            SHAP Feature Contribution Spectrum
          </h3>
          <p className="text-xs text-slate-400">
            Sorted by absolute magnitude • Positive extends toward Higher Risk, negative toward Lower Risk
          </p>
        </div>
        <div className="flex items-center space-x-4 text-xs font-mono">
          <div className="flex items-center space-x-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-red-500" />
            <span className="text-red-400">↑ Higher Risk (Positive)</span>
          </div>
          <div className="flex items-center space-x-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
            <span className="text-emerald-400">↓ Lower Risk (Negative)</span>
          </div>
        </div>
      </div>

      {/* Axis Direction Indicators */}
      <div className="flex justify-between items-center text-[11px] font-mono px-3 py-1.5 bg-[#0b0f19]/80 rounded-lg border border-[#1e293b]">
        <div className="flex items-center space-x-1 text-emerald-400 font-semibold">
          <span>←</span>
          <span>Negative SHAP (Lower Risk)</span>
        </div>
        <div className="text-slate-500 text-[10px]">0.0 baseline</div>
        <div className="flex items-center space-x-1 text-red-400 font-semibold">
          <span>Positive SHAP (Higher Risk)</span>
          <span>→</span>
        </div>
      </div>

      {/* Horizontal Bar Chart */}
      <div className="h-84 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            layout="vertical"
            data={chartData}
            margin={{ top: 10, right: 30, left: 160, bottom: 10 }}
          >
            <XAxis
              type="number"
              stroke="#64748b"
              fontSize={11}
              tickFormatter={(val) => val.toFixed(2)}
            />
            <YAxis
              type="category"
              dataKey="name"
              stroke="#94a3b8"
              fontSize={11}
              tickLine={false}
              width={160}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: '#0b0f19',
                borderColor: '#334155',
                borderRadius: '8px',
                fontSize: '12px',
                color: '#f8fafc',
              }}
              formatter={(value: any, _name: any, item: any) => [
                `${Number(value) > 0 ? '+' : ''}${Number(value).toFixed(4)} (${
                  Number(value) > 0 ? '↑ Increases Threat Risk' : '↓ Reduces Threat Risk'
                })`,
                item.payload.formattedFeature,
              ]}
            />
            <ReferenceLine x={0} stroke="#475569" strokeDasharray="3 3" strokeWidth={1.5} />
            <Bar dataKey="shap" radius={[4, 4, 4, 4]}>
              {chartData.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={entry.color} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Dynamic Model Interpretability Narrative (generated from actual response) */}
      {dynamicExplanation && (
        <div className="p-3.5 rounded-lg bg-[#0b0f19] border border-[#1e293b] text-xs text-slate-300 space-y-1.5">
          <div className="flex items-center space-x-2 text-cyan-400 font-medium">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <span>Model Interpretability Summary</span>
          </div>
          <p className="leading-relaxed text-slate-300">
            Positive contributions increased the model&apos;s estimated threat risk, while negative contributions reduced it.
            In this evaluation, <span className="text-red-400 font-mono font-medium">{dynamicExplanation.positiveCount} feature{dynamicExplanation.positiveCount !== 1 ? 's' : ''}</span> pushed
            the prediction towards an anomaly
            {dynamicExplanation.topPositiveName && (
              <>
                , led by <span className="text-red-300 font-mono underline decoration-red-500/40">{dynamicExplanation.topPositiveName}</span> (<span className="text-red-400 font-mono">+{dynamicExplanation.topPositiveVal}</span>)
              </>
            )}
            . {dynamicExplanation.negativeCount > 0 ? (
              <>
                Conversely, <span className="text-emerald-400 font-mono font-medium">{dynamicExplanation.negativeCount} feature{dynamicExplanation.negativeCount !== 1 ? 's' : ''}</span> suppressed
                the threat probability towards normal baseline
                {dynamicExplanation.topNegativeName && (
                  <>
                    , led by <span className="text-emerald-300 font-mono underline decoration-emerald-500/40">{dynamicExplanation.topNegativeName}</span> (<span className="text-emerald-400 font-mono">{dynamicExplanation.topNegativeVal}</span>)
                  </>
                )}
                .
              </>
            ) : (
              ' No significant protective baseline behaviors were observed to lower the risk.'
            )}
          </p>
        </div>
      )}
    </div>
  );
};

