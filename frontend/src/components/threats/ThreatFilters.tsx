import React from 'react';

export interface FilterState {
  searchUser: string;
  date: string;
  riskLevel: string;
  status: string;
}

interface ThreatFiltersProps {
  filters: FilterState;
  onFilterChange: (filters: FilterState) => void;
  onReset: () => void;
  totalMatches?: number;
}

export const ThreatFilters: React.FC<ThreatFiltersProps> = ({
  filters,
  onFilterChange,
  onReset,
  totalMatches,
}) => {
  const hasActiveFilters =
    Boolean(filters.searchUser.trim()) ||
    Boolean(filters.date.trim()) ||
    filters.riskLevel !== 'ALL' ||
    filters.status !== 'ALL';

  return (
    <div className="bg-[#0f172a]/80 border border-[#1e293b] rounded-xl p-4 shadow-sm space-y-3">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {/* Search User */}
        <div>
          <label className="block text-[11px] font-medium text-slate-400 uppercase tracking-wider mb-1">
            Search User ID
          </label>
          <div className="relative">
            <input
              type="text"
              placeholder="e.g. AAE0190..."
              value={filters.searchUser}
              onChange={(e) =>
                onFilterChange({ ...filters, searchUser: e.target.value })
              }
              className="w-full bg-[#0b0f19] border border-[#1e293b] rounded-lg pl-3 pr-8 py-1.5 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-cyan-500 transition-colors font-mono"
            />
            {filters.searchUser && (
              <button
                onClick={() => onFilterChange({ ...filters, searchUser: '' })}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300 text-xs"
                title="Clear user search"
              >
                ✕
              </button>
            )}
          </div>
        </div>

        {/* Date Filter */}
        <div>
          <label className="block text-[11px] font-medium text-slate-400 uppercase tracking-wider mb-1">
            Select Date (YYYY-MM-DD)
          </label>
          <div className="relative">
            <input
              type="text"
              placeholder="e.g. 2010-01-04"
              value={filters.date}
              onChange={(e) =>
                onFilterChange({ ...filters, date: e.target.value })
              }
              className="w-full bg-[#0b0f19] border border-[#1e293b] rounded-lg pl-3 pr-8 py-1.5 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-cyan-500 transition-colors font-mono"
            />
            {filters.date && (
              <button
                onClick={() => onFilterChange({ ...filters, date: '' })}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300 text-xs"
                title="Clear date filter"
              >
                ✕
              </button>
            )}
          </div>
        </div>

        {/* Risk Level Filter */}
        <div>
          <label className="block text-[11px] font-medium text-slate-400 uppercase tracking-wider mb-1">
            Risk Level
          </label>
          <select
            value={filters.riskLevel}
            onChange={(e) =>
              onFilterChange({ ...filters, riskLevel: e.target.value })
            }
            className="w-full bg-[#0b0f19] border border-[#1e293b] rounded-lg px-3 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-cyan-500 transition-colors"
          >
            <option value="ALL">All Risk Levels</option>
            <option value="CRITICAL">Critical (&gt;= 80)</option>
            <option value="HIGH">High (50 - 79)</option>
            <option value="MEDIUM">Medium (20 - 49)</option>
            <option value="LOW">Low (&lt; 20)</option>
          </select>
        </div>

        {/* Status Filter */}
        <div>
          <label className="block text-[11px] font-medium text-slate-400 uppercase tracking-wider mb-1">
            Threat Status
          </label>
          <div className="flex items-center space-x-2">
            <select
              value={filters.status}
              onChange={(e) =>
                onFilterChange({ ...filters, status: e.target.value })
              }
              className="w-full bg-[#0b0f19] border border-[#1e293b] rounded-lg px-3 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-cyan-500 transition-colors"
            >
              <option value="ALL">All Statuses</option>
              <option value="Threat">Threat Flagged</option>
              <option value="Benign">Benign Only</option>
            </select>
            {hasActiveFilters && (
              <button
                onClick={onReset}
                className="px-3 py-1.5 bg-red-950/60 hover:bg-red-900/60 border border-red-800/40 text-red-300 hover:text-white rounded-lg text-xs font-medium transition-colors shrink-0 font-mono"
                title="Reset all filters"
              >
                Reset
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Active Filters Summary Bar */}
      {hasActiveFilters && (
        <div className="flex items-center justify-between text-xs text-slate-400 pt-2 border-t border-[#1e293b]">
          <div className="flex items-center space-x-2">
            <span className="text-[11px] font-mono text-cyan-400">Active Filters:</span>
            {filters.searchUser && (
              <span className="px-2 py-0.5 rounded bg-[#1e293b] text-slate-200 font-mono text-[11px]">
                User: &quot;{filters.searchUser}&quot;
              </span>
            )}
            {filters.date && (
              <span className="px-2 py-0.5 rounded bg-[#1e293b] text-slate-200 font-mono text-[11px]">
                Date: {filters.date}
              </span>
            )}
            {filters.riskLevel !== 'ALL' && (
              <span className="px-2 py-0.5 rounded bg-[#1e293b] text-amber-300 font-mono text-[11px]">
                Level: {filters.riskLevel}
              </span>
            )}
            {filters.status !== 'ALL' && (
              <span className="px-2 py-0.5 rounded bg-[#1e293b] text-red-300 font-mono text-[11px]">
                Status: {filters.status}
              </span>
            )}
          </div>
          {typeof totalMatches === 'number' && (
            <span className="text-slate-400 font-mono text-[11px]">
              {totalMatches} match{totalMatches !== 1 ? 'es' : ''} found
            </span>
          )}
        </div>
      )}
    </div>
  );
};

