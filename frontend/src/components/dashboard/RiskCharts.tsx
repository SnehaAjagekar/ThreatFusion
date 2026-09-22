import React from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import type { SummaryResponse, UsersResponse } from '../../types/prediction';

interface RiskChartsProps {
  summary: SummaryResponse;
  usersData: UsersResponse;
}

export const RiskCharts: React.FC<RiskChartsProps> = ({ summary, usersData }) => {
  // 1. User Risk Category Breakdown Data
  const distributionData = [
    { category: 'High Risk', count: usersData.high_risk_users, fill: '#ef4444' },
    { category: 'Medium Risk', count: usersData.medium_risk_users, fill: '#f59e0b' },
    { category: 'Low Risk', count: usersData.low_risk_users, fill: '#10b981' },
  ];

  // 2. Threat vs Benign Donut Data
  const pieData = [
    { name: 'Threats', value: summary.total_threats, fill: '#ef4444' },
    { name: 'Benign', value: summary.total_benign, fill: '#10b981' },
  ];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 my-6">
      {/* Chart 1: User Risk Distribution */}
      <div className="bg-[#0f172a]/70 border border-[#1e293b] rounded-xl p-5 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-sm font-semibold text-slate-200">Employee Risk Classification</h3>
            <p className="text-xs text-slate-400 mt-0.5">Distribution of {usersData.total_users} employees by highest detected risk level</p>
          </div>
          <span className="text-[11px] font-mono uppercase bg-slate-800 text-cyan-400 px-2 py-0.5 rounded border border-slate-700">
            Per-Employee
          </span>
        </div>
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={distributionData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <XAxis dataKey="category" stroke="#64748b" fontSize={12} tickLine={false} />
              <YAxis stroke="#64748b" fontSize={12} tickLine={false} allowDecimals={false} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#0b0f19',
                  borderColor: '#334155',
                  borderRadius: '8px',
                  fontSize: '12px',
                  color: '#f8fafc',
                }}
                itemStyle={{ color: '#f8fafc' }}
              />
              <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                {distributionData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.fill} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Chart 2: Threat vs Benign Breakdown */}
      <div className="bg-[#0f172a]/70 border border-[#1e293b] rounded-xl p-5 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-sm font-semibold text-slate-200">Analyzed Workdays: Threat vs Safe</h3>
            <p className="text-xs text-slate-400 mt-0.5">Ratio of 330,452 total daily activity sessions ({summary.threat_percentage.toFixed(2)}% threat rate)</p>
          </div>
          <span className="text-[11px] font-mono uppercase bg-slate-800 text-cyan-400 px-2 py-0.5 rounded border border-slate-700">
            Daily Sessions
          </span>
        </div>
        <div className="h-64 w-full flex items-center justify-center">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={pieData}
                cx="50%"
                cy="50%"
                innerRadius={65}
                outerRadius={85}
                paddingAngle={4}
                dataKey="value"
              >
                {pieData.map((entry, index) => (
                  <Cell key={`donut-${index}`} fill={entry.fill} />
                ))}
              </Pie>
              <Tooltip
                contentStyle={{
                  backgroundColor: '#0b0f19',
                  borderColor: '#334155',
                  borderRadius: '8px',
                  fontSize: '12px',
                  color: '#f8fafc',
                }}
              />
            </PieChart>
          </ResponsiveContainer>
        </div>
        <div className="flex justify-center space-x-6 text-xs mt-1">
          <div className="flex items-center space-x-2">
            <span className="w-2.5 h-2.5 rounded-full bg-red-500"></span>
            <span className="text-slate-300">Threats ({summary.total_threats})</span>
          </div>
          <div className="flex items-center space-x-2">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span>
            <span className="text-slate-300">Benign ({summary.total_benign})</span>
          </div>
        </div>
      </div>
    </div>
  );
};
