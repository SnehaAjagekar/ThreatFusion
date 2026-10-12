import React, { useEffect, useState } from 'react';
import { predictionApi } from '../api/predictionApi';
import { getEmailThreatSummary, getEmailThreatResults } from '../api/emailThreatApi';
import { getSOARSummary } from '../api/soarApi';
import type { SummaryResponse, UsersResponse, ThreatsResponse } from '../types/prediction';
import type { EmailThreatSummary, EmailThreatResult } from '../types/emailThreat';
import type { SOARSummary } from '../types/soar';
import { StatCard } from '../components/dashboard/StatCard';
import { RiskCharts } from '../components/dashboard/RiskCharts';
import { RecentThreatsTable } from '../components/dashboard/RecentThreatsTable';

interface DashboardPageProps {
  onNavigateTab: (tabId: string) => void;
  onInspectThreat?: (user: string, date: string) => void;
  onSelectUser?: (userId: string) => void;
}

export const DashboardPage: React.FC<DashboardPageProps> = ({
  onNavigateTab,
  onInspectThreat,
  onSelectUser,
}) => {
  const [summary, setSummary] = useState<SummaryResponse | null>(null);
  const [usersData, setUsersData] = useState<UsersResponse | null>(null);
  const [threatsData, setThreatsData] = useState<ThreatsResponse | null>(null);
  const [emailSummary, setEmailSummary] = useState<EmailThreatSummary | null>(null);
  const [recentEmailThreats, setRecentEmailThreats] = useState<EmailThreatResult[]>([]);
  const [soarSummary, setSoarSummary] = useState<SOARSummary | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      setError(null);
      const [sumRes, usrRes, thrRes, emailSumRes, emailThreatsRes, soarSumRes] = await Promise.all([
        predictionApi.getSummary(),
        predictionApi.getUsers(50, 0),
        predictionApi.getThreats(8, 0),
        getEmailThreatSummary().catch(() => null),
        getEmailThreatResults(undefined, undefined, 5, 0).catch(() => ({ results: [] })),
        getSOARSummary().catch(() => null),
      ]);
      setSummary(sumRes);
      setUsersData(usrRes);
      setThreatsData(thrRes);
      if (emailSumRes) setEmailSummary(emailSumRes);
      if (emailThreatsRes) setRecentEmailThreats(emailThreatsRes.results);
      if (soarSumRes) setSoarSummary(soarSumRes);
    } catch (err: any) {

      setError(
        err?.response?.data?.detail ||
          'Failed to connect to FastAPI backend at http://127.0.0.1:8000. Ensure the backend server is running.'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="h-24 bg-[#0f172a] rounded-xl border border-[#1e293b]" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="h-72 bg-[#0f172a] rounded-xl border border-[#1e293b]" />
          <div className="h-72 bg-[#0f172a] rounded-xl border border-[#1e293b]" />
        </div>
        <div className="h-64 bg-[#0f172a] rounded-xl border border-[#1e293b]" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6 rounded-xl bg-red-950/20 border border-red-900/60 text-red-300">
        <div className="flex items-center space-x-3 mb-2">
          <svg className="w-6 h-6 text-red-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
          </svg>
          <h3 className="text-base font-semibold text-red-200">Backend Communication Error</h3>
        </div>
        <p className="text-sm text-slate-300 mb-4">{error}</p>
        <button
          onClick={fetchDashboardData}
          className="px-4 py-2 bg-red-900/40 hover:bg-red-800/40 text-red-200 border border-red-700/60 rounded-lg text-xs font-medium transition-colors"
        >
          Retry Connection
        </button>
      </div>
    );
  }

  if (!summary || !usersData || !threatsData) {
    return null;
  }

  return (
    <div className="space-y-6">
      {/* Top Summary Cards - Insider Threats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <StatCard
          title="Monitored Employees"
          value={usersData.total_users.toLocaleString()}
          subtitle="Unique Enterprise Personnel"
          description="Total individual employees whose digital workplace activities (logon, file, USB, email) are monitored."
          tooltip="Total distinct employee accounts currently enrolled under behavioral intelligence."
          variant="default"
          icon={
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
            </svg>
          }
        />
        <StatCard
          title="Evaluated Workdays"
          value={summary.total_user_days.toLocaleString()}
          subtitle="Total Daily Activity Sessions"
          description="Every workday is evaluated individually (1,000 employees monitored across ~330 working days)."
          tooltip="A user-day is 24 hours of employee actions. Every single workday is scored individually by the AI model."
          variant="default"
          icon={
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
          }
        />
        <StatCard
          title="Threat Incidents Flagged"
          value={summary.total_threats.toLocaleString()}
          subtitle="1,990 Threat Days across 73 Users"
          description="Specific workdays flagged as malicious by AI (an employee can perform threats across multiple days)."
          tooltip="Alert incidents: 1,990 specific dates where behavioral anomalies exceeded the risk threshold across 73 high-risk employees."
          variant="danger"
          icon={
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
          }
        />
        <StatCard
          title="Normal / Safe Workdays"
          value={summary.total_benign.toLocaleString()}
          subtitle="99.40% Routine Activity Baseline"
          description="Daily employee sessions confirmed completely safe with zero unauthorized actions or exfiltration."
          tooltip="Benign events: 328,462 work sessions matching standard organizational behavior."
          variant="success"
          icon={
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
            </svg>
          }
        />
        <StatCard
          title="Average Org Risk Score"
          value={summary.average_risk_score <= 1.0 ? summary.average_risk_score.toFixed(4) : (summary.average_risk_score / 100).toFixed(4)}
          subtitle={`Max Risk: ${summary.maximum_risk_score <= 1.0 ? summary.maximum_risk_score.toFixed(4) : (summary.maximum_risk_score / 100).toFixed(4)}`}
          description="Mean behavioral threat probability score across all sessions, computed by the XGBoost model."
          tooltip="Model probability scale is 0.0000 to 1.0000. Scores exceeding the trained threshold trigger security alerts."
          variant="cyan"
          icon={
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
            </svg>
          }
        />
      </div>

      {/* External Email Threat KPIs Bar */}
      {emailSummary && (
        <div className="bg-[#0d121f] p-4 rounded-xl border border-[#1e293b]">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center space-x-2">
              <span className="w-2 h-2 rounded-full bg-cyan-400"></span>
              <h3 className="text-xs font-semibold text-white uppercase tracking-wider">External Email Threat KPIs</h3>
            </div>
            <button
              onClick={() => onNavigateTab('email-threats')}
              className="text-[11px] font-medium text-cyan-400 hover:underline"
            >
              Open Email Threat Center &rarr;
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-mono">
            <div className="bg-[#0b0f19] p-3 rounded-lg border border-[#1e293b]">
              <span className="text-slate-400 block text-[10px]">External Emails Analyzed</span>
              <span className="text-base font-bold text-white">{emailSummary.external_emails_detected.toLocaleString()}</span>
            </div>
            <div className="bg-[#0b0f19] p-3 rounded-lg border border-[#1e293b]">
              <span className="text-amber-400 block text-[10px]">Suspicious External Emails</span>
              <span className="text-base font-bold text-amber-300">{emailSummary.suspicious_activities}</span>
            </div>
            <div className="bg-[#0b0f19] p-3 rounded-lg border border-[#1e293b]">
              <span className="text-orange-400 block text-[10px]">High-Risk Email Activity</span>
              <span className="text-base font-bold text-orange-300">{emailSummary.high_risk_activities}</span>
            </div>
            <div className="bg-[#0b0f19] p-3 rounded-lg border border-[#1e293b]">
              <span className="text-rose-400 block text-[10px]">Critical Email Activity</span>
              <span className="text-base font-bold text-rose-300">{emailSummary.critical_activities}</span>
            </div>
          </div>
        </div>
      )}

      {/* SOAR Security Automation Bar */}
      {soarSummary && (
        <div className="bg-[#0d121f] p-4 rounded-xl border border-rose-900/50">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center space-x-2">
              <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse"></span>
              <h3 className="text-xs font-semibold text-white uppercase tracking-wider">SOAR Security Automation & Response</h3>
            </div>
            <button
              onClick={() => onNavigateTab('soar')}
              className="text-[11px] font-medium text-rose-400 hover:underline"
            >
              Open SOAR Security Center &rarr;
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-mono">
            <div className="bg-[#0b0f19] p-3 rounded-lg border border-[#1e293b]">
              <span className="text-rose-400 block text-[10px]">Critical SOAR Incidents</span>
              <span className="text-base font-bold text-rose-300">{soarSummary.critical_incidents}</span>
            </div>
            <div className="bg-[#0b0f19] p-3 rounded-lg border border-[#1e293b]">
              <span className="text-orange-400 block text-[10px]">Suspended Users</span>
              <span className="text-base font-bold text-orange-300">{soarSummary.suspended_users}</span>
            </div>
            <div className="bg-[#0b0f19] p-3 rounded-lg border border-[#1e293b]">
              <span className="text-amber-400 block text-[10px]">Quarantined Emails</span>
              <span className="text-base font-bold text-amber-300">{soarSummary.quarantined_emails}</span>
            </div>
            <div className="bg-[#0b0f19] p-3 rounded-lg border border-[#1e293b]">
              <span className="text-cyan-400 block text-[10px]">Blocked Senders</span>
              <span className="text-base font-bold text-cyan-300">{soarSummary.blocked_senders}</span>
            </div>
          </div>
        </div>
      )}

      {/* Middle Charts */}
      <RiskCharts summary={summary} usersData={usersData} />


      {/* Recent Threats Table */}
      <RecentThreatsTable
        threats={threatsData.results}
        onViewAll={() => onNavigateTab('threats')}
        onInspect={(user, date) => {
          if (onInspectThreat) {
            onInspectThreat(user, date);
          } else {
            onNavigateTab('explainability');
          }
        }}
        onSelectUser={onSelectUser}
      />

      {/* Recent External Email Threats Card */}
      {recentEmailThreats.length > 0 && (
        <div className="bg-[#0d121f] rounded-xl border border-[#1e293b] p-5 space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold text-white">Recent External Email Threats</h3>
              <p className="text-xs text-slate-400">Flagged external email volume & recipient anomalies</p>
            </div>
            <button
              onClick={() => onNavigateTab('email-threats')}
              className="text-xs text-cyan-400 font-medium hover:underline"
            >
              View All Email Threats &rarr;
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#0b0f19] text-slate-400 uppercase text-[10px] tracking-wider border-b border-[#1e293b]">
                <tr>
                  <th className="px-3 py-2 font-semibold">User</th>
                  <th className="px-3 py-2 font-semibold">Date</th>
                  <th className="px-3 py-2 font-semibold">External Email Activity</th>
                  <th className="px-3 py-2 font-semibold">Risk Score</th>
                  <th className="px-3 py-2 font-semibold">Severity</th>
                  <th className="px-3 py-2 font-semibold">Main Reason</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1e293b] text-slate-300">
                {recentEmailThreats.map((item, idx) => (
                  <tr key={idx} className="hover:bg-[#111726]/60">
                    <td className="px-3 py-2 font-mono font-medium text-cyan-300">{item.user_id}</td>
                    <td className="px-3 py-2 font-mono text-slate-400">{item.date_str}</td>
                    <td className="px-3 py-2">{item.external_email_count} emails</td>
                    <td className="px-3 py-2 font-mono font-bold text-rose-400">{item.risk_score} / 100</td>
                    <td className="px-3 py-2">
                      <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-rose-500/10 text-rose-400 border border-rose-500/30">
                        {item.severity}
                      </span>
                    </td>
                    <td className="px-3 py-2 text-slate-300 font-medium">{item.main_reason}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

