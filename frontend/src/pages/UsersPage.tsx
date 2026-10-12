import React, { useEffect, useState, useMemo } from 'react';
import { predictionApi } from '../api/predictionApi';
import { getUnifiedUsers } from '../api/emailThreatApi';
import type { UserSummary, PredictionResult } from '../types/prediction';
import type { UnifiedUserRiskProfile } from '../types/emailThreat';
import { UsersTable, type UserSortField } from '../components/users/UsersTable';
import { UserDetailPage } from '../components/users/UserDetailPage';
import { Pagination } from '../components/common/Pagination';

interface UsersPageProps {
  onInspectThreat?: (user: string, date: string) => void;
}

export const UsersPage: React.FC<UsersPageProps> = ({ onInspectThreat }) => {
  const [users, setUsers] = useState<(UserSummary & { last_activity?: string; external_email_risk_score?: number; unified_threatfusion_risk?: number })[]>([]);
  const [totalCount, setTotalCount] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Search, Filter & Sort
  const [searchUser, setSearchUser] = useState<string>('');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [sortField, setSortField] = useState<UserSortField>('maximum_risk_score');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('desc');

  // Pagination
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(25);

  // Drilldown Selected User
  const [selectedUser, setSelectedUser] = useState<(UserSummary & { external_email_risk_score?: number; unified_threatfusion_risk?: number }) | null>(null);
  const [userDays, setUserDays] = useState<PredictionResult[]>([]);
  const [detailLoading, setDetailLoading] = useState<boolean>(false);

  useEffect(() => {
    const handleHashChange = () => {
      const hash = window.location.hash;
      if (hash.startsWith('#/users/')) {
        const userId = hash.replace('#/users/', '');
        const found = users.find((u) => u.user === userId);
        if (found) {
          handleSelectUser(found, false);
        }
      } else if (hash === '#/users' || !hash.includes('/users/')) {
        setSelectedUser(null);
      }
    };

    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, [users]);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      setError(null);
      const [userData, predictionsData, unifiedRes] = await Promise.all([
        predictionApi.getUsers(200, 0),
        predictionApi.getPredictions(undefined, 500, 0).catch(() => ({ results: [] })),
        getUnifiedUsers().catch(() => ({ users: [] as UnifiedUserRiskProfile[] })),
      ]);

      const userLastDate: Record<string, string> = {};
      predictionsData.results.forEach((r) => {
        if (!userLastDate[r.user] || r.date > userLastDate[r.user]) {
          userLastDate[r.user] = r.date;
        }
      });

      const unifiedMap: Record<string, UnifiedUserRiskProfile> = {};
      (unifiedRes.users || []).forEach((u) => {
        unifiedMap[u.user] = u;
      });

      const enriched = userData.results.map((u) => {
        const uni = unifiedMap[u.user];
        return {
          ...u,
          last_activity: userLastDate[u.user] || 'Recorded',
          external_email_risk_score: uni ? uni.external_email_risk_score : 0.0,
          unified_threatfusion_risk: uni ? uni.unified_threatfusion_risk : (u.maximum_risk_score <= 1 ? u.maximum_risk_score * 100 : u.maximum_risk_score),
        };
      });

      setUsers(enriched);
      setTotalCount(userData.total_users);

      const hash = window.location.hash;
      if (hash.startsWith('#/users/')) {
        const userId = hash.replace('#/users/', '');
        const target = enriched.find((u) => u.user === userId);
        if (target) {
          handleSelectUser(target, false);
        }
      }
    } catch (err: any) {
      setError(
        err?.response?.data?.detail ||
          'Failed to load monitored user risk profiles from backend.'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const handleSelectUser = async (user: UserSummary & { external_email_risk_score?: number; unified_threatfusion_risk?: number }, updateUrl: boolean = true) => {
    setSelectedUser(user);
    if (updateUrl) {
      window.location.hash = `#/users/${user.user}`;
    }
    setDetailLoading(true);
    try {
      const predictionsData = await predictionApi.getPredictions(user.user, 1000, 0);
      setUserDays(predictionsData.results);
    } catch (err) {
      console.error('Failed to load user days timeline', err);
    } finally {
      setDetailLoading(false);
    }
  };

  const handleBack = () => {
    setSelectedUser(null);
    window.location.hash = `#/users`;
  };

  const handleSort = (field: UserSortField) => {
    if (sortField === field) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection(field === 'user' ? 'asc' : 'desc');
    }
    setCurrentPage(1);
  };

  const filteredAndSortedUsers = useMemo(() => {
    return users
      .filter((u) => {
        if (searchUser.trim() && !u.user.toLowerCase().includes(searchUser.toLowerCase().trim())) {
          return false;
        }
        if (categoryFilter !== 'ALL' && u.risk_category !== categoryFilter) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        const valA: any = a[sortField];
        const valB: any = b[sortField];
        if (sortField === 'user') {
          return sortDirection === 'asc'
            ? String(valA).localeCompare(String(valB))
            : String(valB).localeCompare(String(valA));
        }
        const numA = Number(valA ?? 0);
        const numB = Number(valB ?? 0);
        return sortDirection === 'asc' ? numA - numB : numB - numA;
      });
  }, [users, searchUser, categoryFilter, sortField, sortDirection]);

  const paginatedUsers = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredAndSortedUsers.slice(start, start + pageSize);
  }, [filteredAndSortedUsers, currentPage, pageSize]);

  if (selectedUser) {
    if (detailLoading) {
      return (
        <div className="h-96 rounded-xl bg-[#0f172a] border border-[#1e293b] flex items-center justify-center text-slate-500 animate-pulse">
          Loading user risk timeline for {selectedUser.user}...
        </div>
      );
    }

    return (
      <UserDetailPage
        userSummary={selectedUser}
        userDays={userDays}
        onBack={handleBack}
        onInspect={(user, date) => {
          if (onInspectThreat) {
            onInspectThreat(user, date);
          }
        }}
      />
    );
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-3">
            <h1 className="text-xl font-bold text-white tracking-tight">Monitored User Risk Profiles</h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-cyan-950 text-cyan-400 border border-cyan-800/40">
              {totalCount} Total Employees
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Unified Risk Fusion profiles combining Insider Behavior Risk and External Email Threat Risk
          </p>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-red-950/20 border border-red-900/60 text-red-300 text-xs">
          {error}
        </div>
      )}

      {/* Filters Bar */}
      <div className="p-4 rounded-xl bg-[#0d121f] border border-[#1e293b] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center space-x-3 flex-1">
          <input
            type="text"
            placeholder="Search User ID..."
            value={searchUser}
            onChange={(e) => {
              setSearchUser(e.target.value);
              setCurrentPage(1);
            }}
            className="px-3 py-1.5 bg-[#0b0f19] border border-[#1e293b] rounded-lg text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500 w-64"
          />

          <select
            value={categoryFilter}
            onChange={(e) => {
              setCategoryFilter(e.target.value);
              setCurrentPage(1);
            }}
            className="px-3 py-1.5 bg-[#0b0f19] border border-[#1e293b] rounded-lg text-xs text-slate-300 focus:outline-none focus:border-cyan-500"
          >
            <option value="ALL">All Risk Levels</option>
            <option value="High Risk">High Risk</option>
            <option value="Medium Risk">Medium Risk</option>
            <option value="Low Risk">Low Risk</option>
          </select>
        </div>
      </div>

      {/* Users Table */}
      {loading ? (
        <div className="h-64 rounded-xl bg-[#0d121f] border border-[#1e293b] animate-pulse flex items-center justify-center text-slate-500 text-xs">
          Loading user risk profiles...
        </div>
      ) : (
        <>
          <UsersTable
            users={paginatedUsers}
            onSelectUser={handleSelectUser}
            sortField={sortField}
            sortDirection={sortDirection}
            onSort={handleSort}
          />

          <Pagination
            currentPage={currentPage}
            totalItems={filteredAndSortedUsers.length}
            pageSize={pageSize}
            onPageChange={setCurrentPage}
            onPageSizeChange={(size) => {
              setPageSize(size);
              setCurrentPage(1);
            }}
          />
        </>
      )}
    </div>
  );
};
