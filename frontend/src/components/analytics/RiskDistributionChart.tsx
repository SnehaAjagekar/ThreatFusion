import React from 'react';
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
import type { UsersResponse, SummaryResponse } from '../../types/prediction';

interface RiskDistributionChartProps {
  summary: SummaryResponse;
  usersData: UsersResponse;
}

export const RiskDistributionChart: React.FC<RiskDistributionChartProps> = ({ summary: _summary, usersData }) => {
  const totalUsers = usersData?.total_users || 1000;
  const highRisk = usersData?.high_risk_users ?? 0;
  const mediumRisk = usersData?.medium_risk_users ?? 0;
  const lowRisk = usersData?.low_risk_users ?? 0;

  const chartData = [
    {
      tier: 'LOW RISK',
      count: lowRisk,
      percentage: ((lowRisk / totalUsers) * 100).toFixed(1),
      color: '#10b981',
      description: 'Standard baseline behavior',
    },
    {
      tier: 'MEDIUM RISK',
      count: mediumRisk,
      percentage: ((mediumRisk / totalUsers) * 100).toFixed(1),
      color: '#f59e0b',
      description: 'Moderate behavioral deviations',
    },
    {
      tier: 'HIGH RISK',
      count: highRisk,
      percentage: ((highRisk / totalUsers) * 100).toFixed(1),
      color: '#ef4444',
      description: 'Flagged persistent threat actors',
    },
  ];

  return (
    <div className="bg-[#0f172a]/80 border border-[#1e293b] rounded-xl p-5 shadow-sm space-y-3">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-semibold text-slate-200">User Risk Distribution</h3>
          <p className="text-xs text-slate-400">Enterprise monitored user population classified by severity tier</p>
        </div>
        <span className="text-xs font-mono text-cyan-400 bg-cyan-950/60 border border-cyan-800/40 px-2 py-0.5 rounded">
          {totalUsers.toLocaleString()} Monitored Users
        </span>
      </div>

      <div className="h-64 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
            <XAxis
              dataKey="tier"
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
              formatter={(val: any, _name: any, item: any) => [
                `${Number(val).toLocaleString()} users (${item.payload.percentage}%)`,
                item.payload.description,
              ]}
              labelFormatter={(label: any) => `Severity Tier: ${label}`}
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

