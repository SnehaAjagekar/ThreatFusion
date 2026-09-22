import React, { useMemo } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
  CartesianGrid,
} from 'recharts';
import type { PredictionResult } from '../../types/prediction';

interface RiskScoreDistributionChartProps {
  threats: PredictionResult[];
}

export const RiskScoreDistributionChart: React.FC<RiskScoreDistributionChartProps> = ({ threats }) => {
  const chartData = useMemo(() => {
    const buckets = [
      { range: '60–69', count: 0, color: '#f59e0b' },
      { range: '70–79', count: 0, color: '#f97316' },
      { range: '80–89', count: 0, color: '#fb7185' },
      { range: '90–94', count: 0, color: '#f43f5e' },
      { range: '95–100', count: 0, color: '#e11d48' },
    ];

    threats.forEach((t) => {
      const score = Number(t.risk_score);
      if (score < 70) buckets[0].count++;
      else if (score < 80) buckets[1].count++;
      else if (score < 90) buckets[2].count++;
      else if (score < 95) buckets[3].count++;
      else buckets[4].count++;
    });

    return buckets;
  }, [threats]);

  return (
    <div className="bg-[#0f172a]/80 border border-[#1e293b] rounded-xl p-5 shadow-sm space-y-3">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-semibold text-slate-200">Risk Score Distribution</h3>
          <p className="text-xs text-slate-400">Score histogram of identified threat instances</p>
        </div>
        <span className="text-xs font-mono text-slate-400">Scale: 0 – 100</span>
      </div>

      <div className="h-64 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
            <XAxis
              dataKey="range"
              stroke="#64748b"
              fontSize={11}
              tickLine={false}
              axisLine={{ stroke: '#1e293b' }}
            />
            <YAxis
              stroke="#64748b"
              fontSize={11}
              tickLine={false}
              axisLine={false}
              tickFormatter={(v) => `${v}`}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: '#0b0f19',
                borderColor: '#334155',
                borderRadius: '8px',
                fontSize: '12px',
                color: '#f8fafc',
              }}
              formatter={(val: any) => [`${val} Threat User-Days`, 'Frequency']}
              labelFormatter={(label: any) => `Score Bracket: ${label}`}
            />
            <Bar dataKey="count" radius={[4, 4, 0, 0]}>
              {chartData.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={entry.color} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};
