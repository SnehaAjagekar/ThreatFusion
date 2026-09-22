import React, { useEffect, useState, useMemo } from 'react';
import { predictionApi } from '../api/predictionApi';
import type { PredictionResult, ThreatsResponse } from '../types/prediction';
import { ThreatFilters, type FilterState } from '../components/threats/ThreatFilters';
import { ThreatsTable, type SortField, type SortDirection } from '../components/threats/ThreatsTable';
import { Pagination } from '../components/common/Pagination';

interface ThreatsPageProps {
  onInspectThreat?: (user: string, date: string) => void;
  onSelectUser?: (userId: string) => void;
}

export const ThreatsPage: React.FC<ThreatsPageProps> = ({ onInspectThreat, onSelectUser }) => {
  const [threats, setThreats] = useState<PredictionResult[]>([]);
  const [totalCount, setTotalCount] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Pagination state
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(25);

  // Filter state
  const [filters, setFilters] = useState<FilterState>({
    searchUser: '',
    date: '',
    riskLevel: 'ALL',
    status: 'ALL',
  });

  // Sorting state
  const [sortField, setSortField] = useState<SortField>('risk_score');
  const [sortDirection, setSortDirection] = useState<SortDirection>('desc');

  const fetchThreats = async () => {
    try {
      setLoading(true);
      setError(null);
      // Fetch threats from backend (using 300 for ample pagination slice)
      const data: ThreatsResponse = await predictionApi.getThreats(300, 0);
      setThreats(data.results);
      setTotalCount(data.total_threats);
    } catch (err: any) {
      setError(
        err?.response?.data?.detail ||
          'Failed to load threat incident data from backend.'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchThreats();
  }, []);

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection(field === 'risk_score' ? 'desc' : 'asc');
    }
    setCurrentPage(1);
  };

  const handleResetFilters = () => {
    setFilters({
      searchUser: '',
      date: '',
      riskLevel: 'ALL',
      status: 'ALL',
    });
    setCurrentPage(1);
  };

  // Filter and sort the dataset
  const filteredAndSortedThreats = useMemo(() => {
    return threats
      .filter((item) => {
        // User filter
        if (
          filters.searchUser.trim() &&
          !item.user.toLowerCase().includes(filters.searchUser.toLowerCase().trim())
        ) {
          return false;
        }

        // Date filter
        if (
          filters.date.trim() &&
          !item.date.toLowerCase().includes(filters.date.toLowerCase().trim())
        ) {
          return false;
        }

        // Risk level filter
        if (filters.riskLevel !== 'ALL') {
          const score = item.risk_score;
          if (filters.riskLevel === 'CRITICAL' && score < 80) return false;
          if (filters.riskLevel === 'HIGH' && (score < 50 || score >= 80)) return false;
          if (filters.riskLevel === 'MEDIUM' && (score < 20 || score >= 50)) return false;
          if (filters.riskLevel === 'LOW' && score >= 20) return false;
        }

        // Status filter
        if (filters.status !== 'ALL') {
          if (item.status.toLowerCase() !== filters.status.toLowerCase()) {
            return false;
          }
        }

        return true;
      })
      .sort((a, b) => {
        let valA: any = a[sortField];
        let valB: any = b[sortField];

        if (sortField === 'risk_score') {
          valA = Number(valA);
          valB = Number(valB);
        }

        if (valA < valB) return sortDirection === 'asc' ? -1 : 1;
        if (valA > valB) return sortDirection === 'asc' ? 1 : -1;
        return 0;
      });
  }, [threats, filters, sortField, sortDirection]);

  // Paginate filtered results
  const paginatedThreats = useMemo(() => {
    const startIndex = (currentPage - 1) * pageSize;
    return filteredAndSortedThreats.slice(startIndex, startIndex + pageSize);
  }, [filteredAndSortedThreats, currentPage, pageSize]);

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-3">
            <h1 className="text-xl font-bold text-white tracking-tight">Threat Detection</h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-red-950 text-red-400 border border-red-800/40">
              {totalCount} Total Incidents
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            User-days identified as potentially malicious by XGBoost behavioral anomaly model
          </p>
        </div>
      </div>

      {/* Filter Bar */}
      <ThreatFilters
        filters={filters}
        onFilterChange={(newFilters) => {
          setFilters(newFilters);
          setCurrentPage(1);
        }}
        onReset={handleResetFilters}
        totalMatches={filteredAndSortedThreats.length}
      />

      {/* Content Area */}
      {loading ? (
        <div className="h-96 rounded-xl bg-[#0f172a] border border-[#1e293b] flex items-center justify-center text-slate-500 animate-pulse">
          Loading threat incidents...
        </div>
      ) : error ? (
        <div className="p-4 rounded-xl bg-red-950/20 border border-red-900/60 text-red-300">
          <p className="font-medium text-sm">{error}</p>
        </div>
      ) : (
        <div className="space-y-0">
          <ThreatsTable
            threats={paginatedThreats}
            sortField={sortField}
            sortDirection={sortDirection}
            onSort={handleSort}
            onInspect={(user, date) => {
              if (onInspectThreat) {
                onInspectThreat(user, date);
              }
            }}
            onSelectUser={onSelectUser}
          />
          <Pagination
            currentPage={currentPage}
            totalItems={filteredAndSortedThreats.length}
            pageSize={pageSize}
            onPageChange={setCurrentPage}
            onPageSizeChange={(newSize) => {
              setPageSize(newSize);
              setCurrentPage(1);
            }}
          />
        </div>
      )}
    </div>
  );
};
