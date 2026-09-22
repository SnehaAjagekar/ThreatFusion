import React from 'react';

export const BehavioralTrendsCard: React.FC = () => {
  return (
    <div className="bg-[#0f172a]/80 border border-[#1e293b] rounded-xl p-5 shadow-sm space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#1e293b] pb-3">
        <div>
          <h3 className="text-sm font-semibold text-slate-200">Behavioral Anomaly Trends</h3>
          <p className="text-xs text-slate-400">
            Enterprise-wide telemetry trends across logon hours, removable devices, and file transfers
          </p>
        </div>
        <span className="inline-flex items-center space-x-1.5 px-2.5 py-1 rounded text-xs font-mono bg-slate-800 text-slate-400 border border-slate-700">
          <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
          <span>Data Unavailable</span>
        </span>
      </div>

      <div className="p-8 rounded-lg bg-[#0b0f19]/60 border border-dashed border-[#1e293b] flex flex-col items-center justify-center text-center space-y-3">
        <div className="w-12 h-12 rounded-xl bg-slate-800/80 border border-slate-700 flex items-center justify-center text-slate-400">
          <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={1.5}
              d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
            />
          </svg>
        </div>

        <div>
          <h4 className="text-sm font-semibold text-slate-300">Telemetry Ingestion Endpoint Pending</h4>
          <p className="text-xs text-slate-500 max-w-md mt-1 leading-relaxed">
            Enterprise-wide behavioral aggregates (cross-organizational after-hours logon distribution, daily removable drive volumes, and exfiltration stream velocity) are not currently exposed by the backend prediction API.
          </p>
        </div>

        <div className="pt-2">
          <span className="text-[11px] font-mono text-slate-400 bg-slate-900 border border-slate-800 px-3 py-1 rounded">
            Expected Endpoint: GET /api/v1/analytics/behavioral-trends
          </span>
        </div>
      </div>
    </div>
  );
};
