import React, { useState, useEffect } from 'react';
import {
  getSOARSummary,
  getSOARIncidents,
  getIncidentDetails,
  getSOARAuditLogs,
  getQuarantinedEmails,
  getSuspendedUsers,
  manualRestoreUser,
  manualSuspendUser,
  manualReleaseEmail,
  manualQuarantineEmail
} from '../api/soarApi';
import type {
  SOARSummary,
  SOARIncident,
  SOARAuditLog,
  UserSecurityStatus,
  EmailSecurityStatus
} from '../types/soar';

interface SoarPageProps {
  onSelectUser?: (userId: string) => void;
}

export const SoarPage: React.FC<SoarPageProps> = ({ onSelectUser }) => {
  const [activeSubTab, setActiveSubTab] = useState<'incidents' | 'quarantine' | 'users' | 'audit'>('incidents');
  const [summary, setSummary] = useState<SOARSummary | null>(null);
  const [incidents, setIncidents] = useState<SOARIncident[]>([]);
  const [quarantinedEmails, setQuarantinedEmails] = useState<EmailSecurityStatus[]>([]);
  const [suspendedUsers, setSuspendedUsers] = useState<UserSecurityStatus[]>([]);
  const [auditLogs, setAuditLogs] = useState<SOARAuditLog[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Filters & Action State
  const [threatFilter, setThreatFilter] = useState<string>('');

  // Incident Modal State
  const [selectedIncident, setSelectedIncident] = useState<SOARIncident | null>(null);


  // Manual Input Actions State
  const [suspendInput, setSuspendInput] = useState<string>('');
  const [quarantineInput, setQuarantineInput] = useState<string>('');

  const fetchSOARData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [sumRes, incRes, quarRes, suspRes, auditRes] = await Promise.all([
        getSOARSummary().catch(() => null),
        getSOARIncidents(undefined, threatFilter || undefined).catch(() => ({ total: 0, incidents: [] })),
        getQuarantinedEmails().catch(() => ({ total: 0, quarantined_emails: [] })),
        getSuspendedUsers().catch(() => ({ total: 0, suspended_users: [] })),
        getSOARAuditLogs().catch(() => ({ total: 0, logs: [] })),
      ]);

      if (sumRes) setSummary(sumRes);
      setIncidents(incRes.incidents);
      setQuarantinedEmails(quarRes.quarantined_emails);
      setSuspendedUsers(suspRes.suspended_users);
      setAuditLogs(auditRes.logs);
    } catch (err: any) {
      setError(err?.message || 'Failed to load SOAR security data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSOARData();
  }, [threatFilter]);

  const handleViewIncidentDetails = async (incidentId: string) => {
    try {
      const details = await getIncidentDetails(incidentId);
      setSelectedIncident(details);
    } catch (err: any) {
      setError(err?.message || 'Failed to fetch incident details');
    }
  };


  const handleRestoreUser = async (userId: string) => {
    try {
      await manualRestoreUser(userId, 'Restored by SOC Administrator from SOAR Center');
      await fetchSOARData();
    } catch (err: any) {
      setError(err?.message || 'Failed to restore user');
    }
  };

  const handleSuspendUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!suspendInput) return;
    try {
      await manualSuspendUser(suspendInput.trim(), 'Manual SOAR suspension by SOC Administrator');
      setSuspendInput('');
      await fetchSOARData();
    } catch (err: any) {
      setError(err?.message || 'Failed to suspend user');
    }
  };

  const handleReleaseEmail = async (emailId: string) => {
    try {
      await manualReleaseEmail(emailId, 'Released from quarantine by SOC Administrator');
      await fetchSOARData();
    } catch (err: any) {
      setError(err?.message || 'Failed to release email');
    }
  };

  const handleQuarantineEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quarantineInput) return;
    try {
      await manualQuarantineEmail(quarantineInput.trim(), 'Manual SOAR quarantine by SOC Administrator');
      setQuarantineInput('');
      await fetchSOARData();
    } catch (err: any) {
      setError(err?.message || 'Failed to quarantine email');
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Header & Sub-Navigation */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-[#0d121f] p-5 rounded-xl border border-[#1e293b] shadow-xl">
        <div>
          <div className="flex items-center space-x-2 text-xs font-mono text-cyan-400 mb-1">
            <span>AUTOMATED SOAR LAYER</span>
            <span>•</span>
            <span className="text-[#38bdf8]">CRITICAL THREAT AUTOMATION ENGINE</span>
          </div>
          <h2 className="text-xl font-bold text-white tracking-wide">
            SOAR Security Center
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Controlled Security Orchestration, Automation & Response for Critical Threat Remediation.
          </p>
        </div>

        <div className="flex items-center space-x-2 bg-[#0b0f19] p-1 rounded-lg border border-[#1e293b]">
          <button
            onClick={() => setActiveSubTab('incidents')}
            className={`px-3 py-1.5 rounded-md text-xs font-medium transition-all ${
              activeSubTab === 'incidents'
                ? 'bg-cyan-950 text-cyan-300 border border-cyan-800/50 shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Active Incidents ({incidents.length})
          </button>
          <button
            onClick={() => setActiveSubTab('quarantine')}
            className={`px-3 py-1.5 rounded-md text-xs font-medium transition-all ${
              activeSubTab === 'quarantine'
                ? 'bg-cyan-950 text-cyan-300 border border-cyan-800/50 shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Email Quarantine ({quarantinedEmails.length})
          </button>
          <button
            onClick={() => setActiveSubTab('users')}
            className={`px-3 py-1.5 rounded-md text-xs font-medium transition-all ${
              activeSubTab === 'users'
                ? 'bg-cyan-950 text-cyan-300 border border-cyan-800/50 shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            User Security Status ({suspendedUsers.length})
          </button>
          <button
            onClick={() => setActiveSubTab('audit')}
            className={`px-3 py-1.5 rounded-md text-xs font-medium transition-all ${
              activeSubTab === 'audit'
                ? 'bg-cyan-950 text-cyan-300 border border-cyan-800/50 shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Audit Log ({auditLogs.length})
          </button>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-rose-950/40 border border-rose-800/40 text-rose-300 text-xs flex items-center space-x-2">
          <svg className="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <span>{error}</span>
        </div>
      )}

      {/* SOAR KPI Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="bg-[#0d121f] p-4 rounded-xl border border-rose-900/50">
          <div className="text-[11px] font-medium text-rose-400 uppercase tracking-wider">Critical Incidents</div>
          <div className="text-2xl font-bold text-rose-300 mt-1">
            {loading ? '...' : summary?.critical_incidents || 0}
          </div>
          <div className="text-[10px] text-rose-500/80 mt-1">SOAR playbooks executed</div>
        </div>

        <div className="bg-[#0d121f] p-4 rounded-xl border border-orange-900/50">
          <div className="text-[11px] font-medium text-orange-400 uppercase tracking-wider">Suspended Users</div>
          <div className="text-2xl font-bold text-orange-300 mt-1">
            {loading ? '...' : summary?.suspended_users || 0}
          </div>
          <div className="text-[10px] text-orange-500/80 mt-1">Application accounts suspended</div>
        </div>

        <div className="bg-[#0d121f] p-4 rounded-xl border border-amber-900/50">
          <div className="text-[11px] font-medium text-amber-400 uppercase tracking-wider">Quarantined Emails</div>
          <div className="text-2xl font-bold text-amber-300 mt-1">
            {loading ? '...' : summary?.quarantined_emails || 0}
          </div>
          <div className="text-[10px] text-amber-500/80 mt-1">Held in email quarantine</div>
        </div>

        <div className="bg-[#0d121f] p-4 rounded-xl border border-cyan-900/50">
          <div className="text-[11px] font-medium text-cyan-400 uppercase tracking-wider">Blocked Senders</div>
          <div className="text-2xl font-bold text-cyan-300 mt-1">
            {loading ? '...' : summary?.blocked_senders || 0}
          </div>
          <div className="text-[10px] text-cyan-500/80 mt-1">Blocked in ThreatFusion</div>
        </div>

        <div className="bg-[#0d121f] p-4 rounded-xl border border-[#1e293b]">
          <div className="text-[11px] font-medium text-slate-400 uppercase tracking-wider">SOAR Actions</div>
          <div className="text-2xl font-bold text-white mt-1">
            {loading ? '...' : summary?.total_soar_actions || 0}
          </div>
          <div className="text-[10px] text-slate-500 mt-1">Threshold: Risk &ge; {summary?.critical_threshold || 80}</div>
        </div>
      </div>

      {/* SUB-TAB 1: INCIDENTS TABLE */}
      {activeSubTab === 'incidents' && (
        <div className="bg-[#0d121f] rounded-xl border border-[#1e293b] overflow-hidden shadow-xl">
          <div className="p-4 border-b border-[#1e293b] flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h3 className="text-sm font-semibold text-white">SOAR Security Incidents</h3>
              <p className="text-xs text-slate-400">Automated incident response log triggered by critical threat score threshold</p>
            </div>

            <div className="flex items-center space-x-3">
              <select
                value={threatFilter}
                onChange={(e) => setThreatFilter(e.target.value)}
                className="px-3 py-1.5 bg-[#0b0f19] border border-[#1e293b] rounded-lg text-xs text-slate-300 focus:outline-none focus:border-cyan-500"
              >
                <option value="">All Threat Types</option>
                <option value="INSIDER">INSIDER</option>
                <option value="EXTERNAL_EMAIL">EXTERNAL_EMAIL</option>
                <option value="INTERNAL_EMAIL">INTERNAL_EMAIL</option>
                <option value="COMBINED">COMBINED</option>
              </select>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#0b0f19] text-slate-400 uppercase text-[10px] tracking-wider border-b border-[#1e293b] font-mono">
                <tr>
                  <th className="px-4 py-3 font-semibold">Incident ID</th>
                  <th className="px-4 py-3 font-semibold">Threat Type</th>
                  <th className="px-4 py-3 font-semibold">Target / User</th>
                  <th className="px-4 py-3 font-semibold">Risk Score</th>
                  <th className="px-4 py-3 font-semibold">Severity</th>
                  <th className="px-4 py-3 font-semibold">SOAR Status</th>
                  <th className="px-4 py-3 font-semibold">Timestamp</th>
                  <th className="px-4 py-3 font-semibold text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1e293b] text-slate-300 font-mono">
                {incidents.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="px-4 py-8 text-center text-slate-500">
                      No critical SOAR incidents created yet.
                    </td>
                  </tr>
                ) : (
                  incidents.map((inc) => (
                    <tr key={inc.incident_id} className="hover:bg-[#111726]/60 transition-colors">
                      <td className="px-4 py-3 font-bold text-rose-400">
                        {inc.incident_id}
                      </td>
                      <td className="px-4 py-3 font-semibold text-cyan-300">
                        {inc.threat_type}
                      </td>
                      <td className="px-4 py-3 font-medium text-white">
                        {inc.user_id ? (
                          <button onClick={() => onSelectUser && onSelectUser(inc.user_id!)} className="hover:underline text-cyan-300">
                            {inc.user_id}
                          </button>
                        ) : (
                          inc.email_id || 'N/A'
                        )}
                      </td>
                      <td className="px-4 py-3 font-bold text-rose-400">
                        {inc.risk_score} / 100
                      </td>
                      <td className="px-4 py-3">
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-rose-950 text-rose-300 border border-rose-800">
                          {inc.severity}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-950 text-emerald-300 border border-emerald-800">
                          {inc.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-slate-400 text-[11px]">
                        {inc.created_at}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          onClick={() => handleViewIncidentDetails(inc.incident_id)}
                          className="px-2.5 py-1 rounded bg-cyan-950 hover:bg-cyan-900 border border-cyan-800 text-cyan-300 text-[11px] font-medium transition-all"
                        >
                          View Details &rarr;
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* SUB-TAB 2: EMAIL QUARANTINE VIEW */}
      {activeSubTab === 'quarantine' && (
        <div className="space-y-6">
          <div className="bg-[#0d121f] p-5 rounded-xl border border-[#1e293b] flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h3 className="text-sm font-semibold text-white">Quarantined Emails</h3>
              <p className="text-xs text-slate-400">Emails isolated from normal view by SOAR automation. Admin can release or block.</p>
            </div>

            <form onSubmit={handleQuarantineEmail} className="flex items-center space-x-2">
              <input
                type="text"
                placeholder="Enter Email ID (e.g. EMAIL-001)..."
                value={quarantineInput}
                onChange={(e) => setQuarantineInput(e.target.value)}
                className="px-3 py-1.5 bg-[#0b0f19] border border-[#1e293b] rounded-lg text-xs text-white placeholder-slate-500 font-mono focus:outline-none focus:border-cyan-500"
              />
              <button
                type="submit"
                className="px-3 py-1.5 bg-amber-600 hover:bg-amber-500 text-white rounded-lg text-xs font-semibold transition-all shrink-0"
              >
                Manual Quarantine
              </button>
            </form>
          </div>

          <div className="bg-[#0d121f] rounded-xl border border-[#1e293b] overflow-hidden">
            <table className="w-full text-left text-xs font-mono">
              <thead className="bg-[#0b0f19] text-slate-400 uppercase text-[10px] tracking-wider border-b border-[#1e293b]">
                <tr>
                  <th className="px-4 py-3 font-semibold">Email ID</th>
                  <th className="px-4 py-3 font-semibold">Sender</th>
                  <th className="px-4 py-3 font-semibold">Recipient</th>
                  <th className="px-4 py-3 font-semibold">Quarantine Time</th>
                  <th className="px-4 py-3 font-semibold">Incident ID</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold text-right">Admin Override</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1e293b] text-slate-300">
                {quarantinedEmails.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-8 text-center text-slate-500 font-sans">
                      No emails currently held in quarantine.
                    </td>
                  </tr>
                ) : (
                  quarantinedEmails.map((q) => (
                    <tr key={q.email_id} className="hover:bg-[#111726]/60">
                      <td className="px-4 py-3 font-bold text-amber-400">{q.email_id}</td>
                      <td className="px-4 py-3 text-cyan-300">{q.sender || 'N/A'}</td>
                      <td className="px-4 py-3 text-slate-300">{q.recipient || 'N/A'}</td>
                      <td className="px-4 py-3 text-slate-400 text-[11px]">{q.quarantined_at}</td>
                      <td className="px-4 py-3 text-rose-400 font-bold">{q.incident_id || 'N/A'}</td>
                      <td className="px-4 py-3">
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-950 text-amber-300 border border-amber-800">
                          {q.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          onClick={() => handleReleaseEmail(q.email_id)}
                          className="px-2.5 py-1 rounded bg-emerald-950 hover:bg-emerald-900 border border-emerald-800 text-emerald-300 text-[11px] font-medium transition-all"
                        >
                          Release Email
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* SUB-TAB 3: USER SECURITY STATUS */}
      {activeSubTab === 'users' && (
        <div className="space-y-6">
          <div className="bg-[#0d121f] p-5 rounded-xl border border-[#1e293b] flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h3 className="text-sm font-semibold text-white">Application User Security Status</h3>
              <p className="text-xs text-slate-400">Suspended users are prevented from logging in or making authenticated API requests.</p>
            </div>

            <form onSubmit={handleSuspendUser} className="flex items-center space-x-2">
              <input
                type="text"
                placeholder="Enter User ID (e.g. ABC0174)..."
                value={suspendInput}
                onChange={(e) => setSuspendInput(e.target.value)}
                className="px-3 py-1.5 bg-[#0b0f19] border border-[#1e293b] rounded-lg text-xs text-white placeholder-slate-500 font-mono focus:outline-none focus:border-cyan-500"
              />
              <button
                type="submit"
                className="px-3 py-1.5 bg-rose-600 hover:bg-rose-500 text-white rounded-lg text-xs font-semibold transition-all shrink-0"
              >
                Manual Suspend
              </button>
            </form>
          </div>

          <div className="bg-[#0d121f] rounded-xl border border-[#1e293b] overflow-hidden">
            <table className="w-full text-left text-xs font-mono">
              <thead className="bg-[#0b0f19] text-slate-400 uppercase text-[10px] tracking-wider border-b border-[#1e293b]">
                <tr>
                  <th className="px-4 py-3 font-semibold">User ID</th>
                  <th className="px-4 py-3 font-semibold">Security Status</th>
                  <th className="px-4 py-3 font-semibold">Suspended At</th>
                  <th className="px-4 py-3 font-semibold">Incident ID</th>
                  <th className="px-4 py-3 font-semibold">Suspension Reason</th>
                  <th className="px-4 py-3 font-semibold text-right">Admin Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1e293b] text-slate-300">
                {suspendedUsers.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-slate-500 font-sans">
                      No user accounts currently suspended.
                    </td>
                  </tr>
                ) : (
                  suspendedUsers.map((u) => (
                    <tr key={u.user_id} className="hover:bg-[#111726]/60">
                      <td className="px-4 py-3 font-bold text-cyan-300">
                        <button onClick={() => onSelectUser && onSelectUser(u.user_id)} className="hover:underline">
                          {u.user_id}
                        </button>
                      </td>
                      <td className="px-4 py-3">
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-rose-950 text-rose-300 border border-rose-800">
                          {u.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-slate-400 text-[11px]">{u.suspended_at || 'N/A'}</td>
                      <td className="px-4 py-3 text-rose-400 font-bold">{u.incident_id || 'N/A'}</td>
                      <td className="px-4 py-3 text-slate-300 font-sans max-w-xs truncate">{u.reason}</td>
                      <td className="px-4 py-3 text-right">
                        <button
                          onClick={() => handleRestoreUser(u.user_id)}
                          className="px-2.5 py-1 rounded bg-emerald-950 hover:bg-emerald-900 border border-emerald-800 text-emerald-300 text-[11px] font-medium transition-all"
                        >
                          Restore User
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* SUB-TAB 4: AUDIT LOG */}
      {activeSubTab === 'audit' && (
        <div className="bg-[#0d121f] rounded-xl border border-[#1e293b] overflow-hidden shadow-xl">
          <div className="p-4 border-b border-[#1e293b]">
            <h3 className="text-sm font-semibold text-white">SOAR Immutable Audit History</h3>
            <p className="text-xs text-slate-400">Complete, timestamped record of all automated playbooks and administrator actions</p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs font-mono">
              <thead className="bg-[#0b0f19] text-slate-400 uppercase text-[10px] tracking-wider border-b border-[#1e293b]">
                <tr>
                  <th className="px-4 py-3 font-semibold">Timestamp</th>
                  <th className="px-4 py-3 font-semibold">Incident ID</th>
                  <th className="px-4 py-3 font-semibold">Action Executed</th>
                  <th className="px-4 py-3 font-semibold">Actor</th>
                  <th className="px-4 py-3 font-semibold">Target</th>
                  <th className="px-4 py-3 font-semibold">Result</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1e293b] text-slate-300">
                {auditLogs.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-slate-500 font-sans">
                      No SOAR audit log entries recorded.
                    </td>
                  </tr>
                ) : (
                  auditLogs.map((log) => (
                    <tr key={log.id} className="hover:bg-[#111726]/60">
                      <td className="px-4 py-3 text-slate-400 text-[11px]">{log.timestamp}</td>
                      <td className="px-4 py-3 text-rose-400 font-bold">{log.incident_id || 'N/A'}</td>
                      <td className="px-4 py-3 font-bold text-cyan-300">{log.action}</td>
                      <td className="px-4 py-3 text-slate-400">{log.actor}</td>
                      <td className="px-4 py-3 text-white">{log.target}</td>
                      <td className="px-4 py-3">
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-950 text-emerald-300 border border-emerald-800">
                          {log.result}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* INCIDENT DETAILS MODAL */}
      {selectedIncident && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <div className="bg-[#0d121f] border border-[#1e293b] rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-5 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#1e293b] pb-4">
              <div>
                <span className="text-[10px] font-mono text-rose-400 uppercase tracking-wider font-bold">SOAR CRITICAL INCIDENT REPORT</span>
                <h3 className="text-xl font-bold text-white font-mono mt-0.5">
                  {selectedIncident.incident_id}
                </h3>
              </div>
              <button
                onClick={() => setSelectedIncident(null)}
                className="text-slate-400 hover:text-white p-1"
              >
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {/* Banner */}
            <div className="flex items-center justify-between p-4 bg-[#0b0f19] rounded-xl border border-rose-900/50 font-mono">
              <div>
                <div className="text-xs text-slate-400">Threat Type & Score</div>
                <div className="text-lg font-bold text-white">{selectedIncident.threat_type} &bull; <span className="text-rose-400">{selectedIncident.risk_score} / 100</span></div>
              </div>

              <div className="text-right">
                <span className="px-3 py-1 rounded text-xs font-bold uppercase bg-emerald-950 text-emerald-300 border border-emerald-800">
                  SOAR Status: {selectedIncident.status}
                </span>
                <div className="text-[11px] text-slate-400 mt-1">{selectedIncident.created_at}</div>
              </div>
            </div>

            {/* Target information */}
            <div className="grid grid-cols-2 gap-3 text-xs font-mono">
              <div className="bg-[#0b0f19] p-3 rounded-lg border border-[#1e293b]">
                <span className="text-slate-400 block text-[10px]">Target User</span>
                <span className="text-cyan-300 font-bold">{selectedIncident.user_id || 'N/A'}</span>
              </div>
              <div className="bg-[#0b0f19] p-3 rounded-lg border border-[#1e293b]">
                <span className="text-slate-400 block text-[10px]">Target Email ID</span>
                <span className="text-amber-300 font-bold">{selectedIncident.email_id || 'N/A'}</span>
              </div>
            </div>

            {/* Executed Actions Checklist */}
            <div className="space-y-3">
              <span className="text-xs font-semibold text-white">Automated Response Playbook Execution</span>
              <div className="space-y-2 font-mono text-xs">
                {(selectedIncident.actions || []).map((act, i) => (
                  <div key={i} className="flex items-center space-x-3 p-3 bg-[#0b0f19] rounded-lg border border-[#1e293b]">
                    <span className="text-emerald-400 font-bold text-base">&check;</span>
                    <div className="flex-1">
                      <div className="text-white font-bold">{act.action_type}</div>
                      <div className="text-[11px] text-slate-400">{act.message}</div>
                    </div>
                    <span className="px-2 py-0.5 rounded text-[10px] bg-emerald-950 text-emerald-300 border border-emerald-800">
                      {act.status}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="pt-2 text-right">
              <button
                onClick={() => setSelectedIncident(null)}
                className="px-4 py-2 bg-[#1e293b] hover:bg-slate-700 text-white rounded-lg text-xs font-medium transition-all"
              >
                Close Incident Details
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
