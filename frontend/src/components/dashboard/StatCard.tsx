import React from 'react';

interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  description?: string;
  tooltip?: string;
  icon: React.ReactNode;
  variant?: 'default' | 'danger' | 'success' | 'cyan';
}

export const StatCard: React.FC<StatCardProps> = ({
  title,
  value,
  subtitle,
  description,
  tooltip,
  icon,
  variant = 'default',
}) => {
  const variantStyles = {
    default: 'border-[#1e293b] bg-[#0f172a]/70 text-slate-100',
    danger: 'border-red-900/60 bg-red-950/25 text-red-400 shadow-lg shadow-red-950/20',
    success: 'border-emerald-900/50 bg-emerald-950/25 text-emerald-400',
    cyan: 'border-cyan-900/50 bg-cyan-950/25 text-cyan-400',
  };

  const iconStyles = {
    default: 'bg-slate-800/80 text-slate-400',
    danger: 'bg-red-950 text-red-400 border border-red-800/40',
    success: 'bg-emerald-950 text-emerald-400 border border-emerald-800/40',
    cyan: 'bg-cyan-950 text-cyan-400 border border-cyan-800/40',
  };

  return (
    <div className={`p-4 rounded-xl border backdrop-blur-sm transition-all duration-150 flex flex-col justify-between ${variantStyles[variant]}`}>
      <div>
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center space-x-1.5 min-w-0">
            <span className="text-[11px] font-semibold text-slate-300 uppercase tracking-wider leading-tight">
              {title}
            </span>
            {tooltip && (
              <div className="group relative inline-flex items-center cursor-help flex-shrink-0">
                <svg className="w-3.5 h-3.5 text-slate-500 hover:text-cyan-400 transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <div className="absolute left-1/2 -translate-x-1/2 bottom-full mb-2 hidden group-hover:block w-56 p-2 bg-slate-900 border border-slate-700 text-[11px] text-slate-200 rounded-lg shadow-xl z-50 pointer-events-none leading-normal">
                  {tooltip}
                </div>
              </div>
            )}
          </div>
          <div className={`p-2 rounded-lg flex-shrink-0 ${iconStyles[variant]}`}>
            {icon}
          </div>
        </div>

        <div className="mt-2.5">
          <div className="text-2xl font-bold tracking-tight text-white font-mono">{value}</div>
          {subtitle && (
            <p className="text-xs font-medium text-slate-300 mt-1">{subtitle}</p>
          )}
        </div>
      </div>

      {description && (
        <div className="mt-3 pt-2.5 border-t border-slate-800/80 text-[11px] text-slate-400 leading-snug">
          {description}
        </div>
      )}
    </div>
  );
};
