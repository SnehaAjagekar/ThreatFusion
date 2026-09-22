import React from 'react';

interface HeaderProps {
  activeTab?: string;
}

const tabLabels: Record<string, { category: string; title: string }> = {
  dashboard: { category: 'Threat Intelligence', title: 'SOC Overview' },
  threats: { category: 'Threat Intelligence', title: 'Incident Detections' },
  users: { category: 'User Risk', title: 'Behavioral Profiles' },
  analytics: { category: 'Behavioral Analytics', title: 'Anomaly Trends' },
  explainability: { category: 'Explainable AI', title: 'SHAP Feature Attribution' },
  ingestion: { category: 'Data Ingestion', title: 'Raw Dataset Management' },
  settings: { category: 'System Configuration', title: 'SOC Parameters' },
};

export const Header: React.FC<HeaderProps> = ({ activeTab = 'dashboard' }) => {
  const meta = tabLabels[activeTab] || { category: 'Threat Intelligence', title: 'Threat Monitoring' };

  return (
    <header className="h-16 bg-[#0d121f] border-b border-[#1e293b] px-6 flex items-center justify-between shrink-0">
      {/* Left: Platform Titles & Breadcrumbs */}
      <div className="flex items-center space-x-3">
        <div className="hidden sm:block">
          <div className="flex items-center space-x-1.5 text-xs text-slate-400 font-mono">
            <span className="text-cyan-400 font-semibold">{meta.category}</span>
            <span className="text-slate-600">/</span>
            <span className="text-slate-200">{meta.title}</span>
          </div>
          <p className="text-[11px] text-slate-500 font-normal mt-0.5">
            Behavioral Analytics &amp; Explainable AI Platform
          </p>
        </div>
        <div className="sm:hidden">
          <h2 className="text-sm font-semibold text-slate-100">{meta.title}</h2>
        </div>
      </div>

      {/* Right: SOC Status & Analyst Indicator */}
      <div className="flex items-center space-x-4 sm:space-x-5">
        {/* Threat Monitoring Pill */}
        <div
          className="flex items-center space-x-2 px-3 py-1 rounded-full bg-emerald-950/40 border border-emerald-800/40 text-xs font-medium text-emerald-400"
          title="Threat Monitoring actively processing events"
        >
          <span className="inline-block w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
          <span className="hidden md:inline">Threat Monitoring</span>
          <span className="text-emerald-500 font-mono text-[10px]">● Online</span>
        </div>

        {/* User / Analyst Indicator */}
        <div className="flex items-center space-x-2.5 pl-4 border-l border-[#1e293b]">
          <div
            className="w-8 h-8 rounded-full bg-[#1e293b] border border-cyan-500/30 flex items-center justify-center text-cyan-300 font-semibold text-xs shadow-inner"
            title="Authenticated Analyst Profile"
          >
            SOC
          </div>
          <div className="text-left hidden sm:block">
            <p className="text-xs font-medium text-slate-200 leading-tight">SecOps Analyst</p>
            <p className="text-[10px] text-slate-400 leading-tight">Level 2 Monitoring</p>
          </div>
        </div>
      </div>
    </header>
  );
};

