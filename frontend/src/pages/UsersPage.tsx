import React, { useEffect, useState, useMemo } from 'react';
import { predictionApi } from '../api/predictionApi';
import type { UserSummary, PredictionResult } from '../types/prediction';
import { UsersTable, type UserSortField } from '../components/users/UsersTable';
import { UserDetailPage } from '../components/users/UserDetailPage';
import { Pagination } from '../components/common/Pagination';

interface UsersPageProps {
  onInspectThreat?: (user: string, date: string) => void;
}

export const UsersPage: React.FC<UsersPageProps> = ({ onInspectThreat }) => {
  const [users, setUsers] = useState<(UserSummary & { last_activity?: string })[]>([]);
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
  const [selectedUser, setSelectedUser] = useState<UserSummary | null>(null);
  const [userDays, setUserDays] = useState<PredictionResult[]>([]);
  const [detailLoading, setDetailLoading] = useState<boolean>(false);

  // Check if browser URL has a user deep link e.g. #/users/AAE0190 or state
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
      // Fetch users and recent predictions to annotate last_activity
      const [userData, predictionsData] = await Promise.all([
        predictionApi.getUsers(200, 0),
        predictionApi.getPredictions(undefined, 500, 0).catch(() => ({ results: [] })),
      ]);

      // Map last_activity per user
      const userLastDate: Record<string, string> = {};
      predictionsData.results.forEach((r) => {
        if (!userLastDate[r.user] || r.date > userLastDate[r.user]) {
          userLastDate[r.user] = r.date;
        }
      });

      const enriched = userData.results.map((u) => ({
        ...u,
        last_activity: userLastDate[u.user] || 'Recorded',
      }));

      setUsers(enriched);
      setTotalCount(userData.total_users);

      // If URL already has deep link on initial load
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

  // Handle drilldown into /users/{user}
  const handleSelectUser = async (user: UserSummary, updateUrl: boolean = true) => {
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

  // If a specific user is selected, render the User Details page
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
            Aggregated behavioral anomaly scores, activity dates, and threat counts per employee
          </p>
        </div>
      </div>

      {/* Filter / Search Bar */}
      <div className="bg-[#0f172a]/80 border border-[#1e293b] rounded-xl p-4 shadow-sm flex flex-col sm:flex-row items-center gap-3">
        <div className="w-full sm:w-72 relative">
          <input
            type="text"
            placeholder="Search User ID (e.g. AAE0190)..."
            value={searchUser}
            onChange={(e) => {
              setSearchUser(e.target.value);
              setCurrentPage(1);
            }}
            className="w-full bg-[#0b0f19] border border-[#1e293b] rounded-lg pl-3 pr-8 py-1.5 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-cyan-500 font-mono"
          />
          {searchUser && (
            <button
              onClick={() => {
                setSearchUser('');
                setCurrentPage(1);
              }}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300 text-xs"
              title="Clear search"
            >
              ✕
            </button>
          )}
        </div>

        <div className="w-full sm:w-56">
          <select
            value={categoryFilter}
            onChange={(e) => {
              setCategoryFilter(e.target.value);
              setCurrentPage(1);
            }}
            className="w-full bg-[#0b0f19] border border-[#1e293b] rounded-lg px-3 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-cyan-500"
          >
            <option value="ALL">All Risk Levels</option>
            <option value="High Risk">High Risk Only</option>
            <option value="Medium Risk">Medium Risk Only</option>
            <option value="Low Risk">Low Risk Only</option>
          </select>
        </div>

        {(searchUser || categoryFilter !== 'ALL') && (
          <button
            onClick={() => {
              setSearchUser('');
              setCategoryFilter('ALL');
              setCurrentPage(1);
            }}
            className="px-3 py-1.5 bg-[#1e293b] hover:bg-[#334155] text-slate-300 rounded-lg text-xs font-medium transition-colors font-mono"
          >
            Clear Filters
          </button>
        )}

        <div className="sm:ml-auto text-xs font-mono text-slate-400">
          Showing {filteredAndSortedUsers.length} employee{filteredAndSortedUsers.length !== 1 ? 's' : ''}
        </div>
      </div>

      {/* Content Area */}
      {loading ? (
        <div className="h-96 rounded-xl bg-[#0f172a] border border-[#1e293b] flex items-center justify-center text-slate-500 animate-pulse">
          Loading users...
        </div>
      ) : error ? (
        <div className="p-4 rounded-xl bg-red-950/20 border border-red-900/60 text-red-300">
          <p className="font-medium text-sm">{error}</p>
        </div>
      ) : (
        <div className="space-y-0">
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
