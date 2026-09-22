import React, { useMemo } from 'react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from 'recharts';
import type { PredictionResult } from '../../types/prediction';

interface ThreatOverTimeChartProps {
  threats: PredictionResult[];
}

export const ThreatOverTimeChart: React.FC<ThreatOverTimeChartProps> = ({ threats }) => {
  const chartData = useMemo(() => {
    const monthCounts: Record<string, number> = {};

    threats.forEach((t) => {
      if (!t.date) return;
      // Extract YYYY-MM
      const key = t.date.slice(0, 7);
      monthCounts[key] = (monthCounts[key] || 0) + 1;
    });

    return Object.entries(monthCounts)
      .map(([period, count]) => ({
        period,
        threats: count,
      }))
      .sort((a, b) => a.period.localeCompare(b.period));
  }, [threats]);

  return (
    <div className="bg-[#0f172a]/80 border border-[#1e293b] rounded-xl p-5 shadow-sm space-y-3">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-semibold text-slate-200">Threats Over Time</h3>
          <p className="text-xs text-slate-400">Monthly chronological density of flagged anomalous user-days</p>
        </div>
        <span className="text-xs font-mono text-cyan-400 bg-cyan-950/60 border border-cyan-800/40 px-2 py-0.5 rounded">
          {threats.length} Sampled Threats
        </span>
      </div>

      <div className="h-64 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
            <defs>
              <linearGradient id="threatAreaGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#ef4444" stopOpacity={0.4} />
                <stop offset="95%" stopColor="#ef4444" stopOpacity={0.0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
            <XAxis
              dataKey="period"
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
              formatter={(val: any) => [`${val} Incidents`, 'Threat Count']}
              labelFormatter={(label: any) => `Timeline Period: ${label}`}
            />
            <Area
              type="monotone"
              dataKey="threats"
              stroke="#ef4444"
              strokeWidth={2}
              fillOpacity={1}
              fill="url(#threatAreaGrad)"
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};
