import React, { useState, useEffect } from 'react';
import {
  getEmailThreatSummary,
  getEmailThreatResults,
  uploadCertEmailCsv,
  analyzeEmailDataset,
  analyzeSingleEmail
} from '../api/emailThreatApi';
import type {
  EmailThreatSummary,
  EmailThreatResult,
  EmailValidationReport,
  SingleEmailAnalysisResponse
} from '../types/emailThreat';
import {
  PieChart, Pie, Cell, ResponsiveContainer, Tooltip, BarChart, Bar, XAxis, YAxis, CartesianGrid, Legend
} from 'recharts';

interface EmailThreatsPageProps {
  onInspectThreat?: (user: string, date: string) => void;
  onSelectUser?: (userId: string) => void;
}

export const EmailThreatsPage: React.FC<EmailThreatsPageProps> = ({ onInspectThreat: _onInspectThreat, onSelectUser }) => {

  const [activeSubTab, setActiveSubTab] = useState<'center' | 'upload' | 'sandbox'>('center');
  const [summary, setSummary] = useState<EmailThreatSummary | null>(null);
  const [results, setResults] = useState<EmailThreatResult[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Filters
  const [userFilter, setUserFilter] = useState<string>('');
  const [classFilter, setClassFilter] = useState<string>('');

  // CSV Upload State
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState<boolean>(false);
  const [uploadReport, setUploadReport] = useState<EmailValidationReport | null>(null);
  const [analyzing, setAnalyzing] = useState<boolean>(false);

  // Modal State
  const [selectedResult, setSelectedResult] = useState<EmailThreatResult | null>(null);

  // Single Email Manual Sandbox State
  const [singleSender, setSingleSender] = useState<string>('employee@dpsi.com');
  const [singleRecipient, setSingleRecipient] = useState<string>('external_client@untrusted.org');
  const [singleSubject, setSingleSubject] = useState<string>('Urgent file transfer request');
  const [singleBody, setSingleBody] = useState<string>('Please review the attached documents immediately.');
  const [singleAttachments, setSingleAttachments] = useState<string>('financial_report.zip');
  const [singleResult, setSingleResult] = useState<SingleEmailAnalysisResponse | null>(null);
  const [singleAnalyzing, setSingleAnalyzing] = useState<boolean>(false);

  const fetchSummaryAndResults = async () => {
    setLoading(true);
    setError(null);
    try {
      const sumData = await getEmailThreatSummary();
      setSummary(sumData);

      const resData = await getEmailThreatResults(userFilter || undefined, classFilter || undefined);
      setResults(resData.results);
    } catch (err: any) {
      setError(err?.message || 'Failed to fetch email threat data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSummaryAndResults();
  }, [userFilter, classFilter]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setUploadFile(e.target.files[0]);
    }
  };

  const handleUploadCertCsv = async () => {
    if (!uploadFile) return;
    setUploading(true);
    setError(null);
    try {
      const report = await uploadCertEmailCsv(uploadFile);
      setUploadReport(report);
    } catch (err: any) {
      setError(err?.response?.data?.detail || err?.message || 'Failed to upload CERT CSV');
    } finally {
      setUploading(false);
    }
  };

  const handleRunAnalysis = async () => {
    setAnalyzing(true);
    setError(null);
    try {
      await analyzeEmailDataset(uploadReport?.upload_id);
      await fetchSummaryAndResults();
      setActiveSubTab('center');
    } catch (err: any) {
      setError(err?.response?.data?.detail || err?.message || 'Analysis failed');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleAnalyzeSingleEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    setSingleAnalyzing(true);
    try {
      const res = await analyzeSingleEmail({
        sender: singleSender,
        recipient: singleRecipient,
        subject: singleSubject,
        body: singleBody,
        attachments: singleAttachments ? singleAttachments.split(',').map(s => s.trim()) : []
      });
      setSingleResult(res);
    } catch (err: any) {
      setError(err?.message || 'Single email analysis failed');
    } finally {
      setSingleAnalyzing(false);
    }
  };

  const getSeverityBadge = (severity: string, classification: string) => {
    if (classification === 'CRITICAL' || severity === 'Critical') {
      return 'bg-rose-500/10 text-rose-400 border-rose-500/30';
    }
    if (classification === 'HIGH' || severity === 'High') {
      return 'bg-orange-500/10 text-orange-400 border-orange-500/30';
    }
    if (classification === 'MEDIUM' || severity === 'Medium') {
      return 'bg-amber-500/10 text-amber-400 border-amber-500/30';
    }
    return 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30';
  };

  return (
    <div className="space-y-6">
      {/* Top Header & Sub-Navigation */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-[#0d121f] p-5 rounded-xl border border-[#1e293b] shadow-xl">
        <div>
          <div className="flex items-center space-x-2 text-xs font-mono text-cyan-400 mb-1">
            <span>EXTERNAL EMAIL ENGINE</span>
            <span>•</span>
            <span className="text-slate-400">CERT DATASET DETECTION MODULE</span>
          </div>
          <h2 className="text-xl font-bold text-white tracking-wide">
            Email Threat Center
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Detect suspicious external communication, volume anomalies, and timing spikes using CERT email behavior analysis.
          </p>
        </div>

        <div className="flex items-center space-x-2 bg-[#0b0f19] p-1 rounded-lg border border-[#1e293b]">
          <button
            onClick={() => setActiveSubTab('center')}
            className={`px-3 py-1.5 rounded-md text-xs font-medium transition-all ${
              activeSubTab === 'center'
                ? 'bg-cyan-950 text-cyan-300 border border-cyan-800/50 shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Threat Center
          </button>
          <button
            onClick={() => setActiveSubTab('upload')}
            className={`px-3 py-1.5 rounded-md text-xs font-medium transition-all ${
              activeSubTab === 'upload'
                ? 'bg-cyan-950 text-cyan-300 border border-cyan-800/50 shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Upload CERT CSV
          </button>
          <button
            onClick={() => setActiveSubTab('sandbox')}
            className={`px-3 py-1.5 rounded-md text-xs font-medium transition-all ${
              activeSubTab === 'sandbox'
                ? 'bg-cyan-950 text-cyan-300 border border-cyan-800/50 shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Analyze Individual Email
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

      {/* SUB-TAB 1: THREAT CENTER DASHBOARD */}
      {activeSubTab === 'center' && (
        <div className="space-y-6">
          {/* KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            <div className="bg-[#0d121f] p-4 rounded-xl border border-[#1e293b]">
              <div className="text-[11px] font-medium text-slate-400 uppercase tracking-wider">Total Emails</div>
              <div className="text-2xl font-bold text-white mt-1">
                {loading ? '...' : summary?.total_emails_analyzed?.toLocaleString() || 0}
              </div>
              <div className="text-[10px] text-slate-500 mt-1">CERT dataset records</div>
            </div>

            <div className="bg-[#0d121f] p-4 rounded-xl border border-[#1e293b]">
              <div className="text-[11px] font-medium text-cyan-400 uppercase tracking-wider">External Emails</div>
              <div className="text-2xl font-bold text-cyan-300 mt-1">
                {loading ? '...' : summary?.external_emails_detected?.toLocaleString() || 0}
              </div>
              <div className="text-[10px] text-cyan-500/80 mt-1">External recipient activity</div>
            </div>

            <div className="bg-[#0d121f] p-4 rounded-xl border border-[#1e293b]">
              <div className="text-[11px] font-medium text-amber-400 uppercase tracking-wider">Suspicious</div>
              <div className="text-2xl font-bold text-amber-300 mt-1">
                {loading ? '...' : summary?.suspicious_activities || 0}
              </div>
              <div className="text-[10px] text-amber-500/80 mt-1">Medium risk activities</div>
            </div>

            <div className="bg-[#0d121f] p-4 rounded-xl border border-[#1e293b]">
              <div className="text-[11px] font-medium text-orange-400 uppercase tracking-wider">High Risk</div>
              <div className="text-2xl font-bold text-orange-300 mt-1">
                {loading ? '...' : summary?.high_risk_activities || 0}
              </div>
              <div className="text-[10px] text-orange-500/80 mt-1">High risk activities</div>
            </div>

            <div className="bg-[#0d121f] p-4 rounded-xl border border-[#1e293b]">
              <div className="text-[11px] font-medium text-rose-400 uppercase tracking-wider">Critical Risk</div>
              <div className="text-2xl font-bold text-rose-300 mt-1">
                {loading ? '...' : summary?.critical_activities || 0}
              </div>
              <div className="text-[10px] text-rose-500/80 mt-1">Immediate SOC attention</div>
            </div>
          </div>

          {/* Charts Row */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Risk Severity Breakdown */}
            <div className="bg-[#0d121f] p-5 rounded-xl border border-[#1e293b] flex flex-col justify-between">
              <h3 className="text-sm font-semibold text-white mb-4 flex items-center justify-between">
                <span>Risk Severity Distribution</span>
                <span className="text-xs font-mono text-cyan-400">Classification</span>
              </h3>
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={summary?.severity_distribution || []}
                      cx="50%"
                      cy="50%"
                      innerRadius={50}
                      outerRadius={80}
                      paddingAngle={4}
                      dataKey="value"
                    >
                      {(summary?.severity_distribution || []).map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{ backgroundColor: '#0b0f19', borderColor: '#1e293b', borderRadius: '8px', fontSize: '12px' }}
                    />
                    <Legend wrapperStyle={{ fontSize: '11px', color: '#94a3b8' }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Top Risk Indicators */}
            <div className="bg-[#0d121f] p-5 rounded-xl border border-[#1e293b]">
              <h3 className="text-sm font-semibold text-white mb-4 flex items-center justify-between">
                <span>Top External Email Risk Indicators</span>
                <span className="text-xs font-mono text-slate-400">Detection Triggers</span>
              </h3>
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    layout="vertical"
                    data={summary?.top_risk_indicators || []}
                    margin={{ top: 5, right: 30, left: 40, bottom: 5 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" horizontal={false} />
                    <XAxis type="number" stroke="#64748b" tick={{ fontSize: 10 }} />
                    <YAxis dataKey="name" type="category" stroke="#94a3b8" tick={{ fontSize: 10 }} width={120} />
                    <Tooltip
                      contentStyle={{ backgroundColor: '#0b0f19', borderColor: '#1e293b', borderRadius: '8px', fontSize: '12px' }}
                    />
                    <Bar dataKey="count" fill="#38bdf8" radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Filterable Email Threat Results Table */}
          <div className="bg-[#0d121f] rounded-xl border border-[#1e293b] overflow-hidden">
            <div className="p-4 border-b border-[#1e293b] flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h3 className="text-sm font-semibold text-white">External Email Threat Records</h3>
                <p className="text-xs text-slate-400">Filterable detection results from CERT dataset analysis</p>
              </div>

              <div className="flex items-center space-x-3">
                <input
                  type="text"
                  placeholder="Filter by User ID (e.g. ABC0174)..."
                  value={userFilter}
                  onChange={(e) => setUserFilter(e.target.value)}
                  className="px-3 py-1.5 bg-[#0b0f19] border border-[#1e293b] rounded-lg text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500"
                />

                <select
                  value={classFilter}
                  onChange={(e) => setClassFilter(e.target.value)}
                  className="px-3 py-1.5 bg-[#0b0f19] border border-[#1e293b] rounded-lg text-xs text-slate-300 focus:outline-none focus:border-cyan-500"
                >
                  <option value="">All Classifications</option>
                  <option value="CRITICAL">CRITICAL</option>
                  <option value="HIGH">HIGH</option>
                  <option value="MEDIUM">MEDIUM (Suspicious)</option>
                  <option value="LOW">LOW (Normal)</option>
                </select>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#0b0f19] text-slate-400 uppercase text-[10px] tracking-wider border-b border-[#1e293b]">
                  <tr>
                    <th className="px-4 py-3 font-semibold">User</th>
                    <th className="px-4 py-3 font-semibold">Date</th>
                    <th className="px-4 py-3 font-semibold">External Email Activity</th>
                    <th className="px-4 py-3 font-semibold">Risk Score</th>
                    <th className="px-4 py-3 font-semibold">Classification</th>
                    <th className="px-4 py-3 font-semibold">Severity</th>
                    <th className="px-4 py-3 font-semibold">Main Detection Reason</th>
                    <th className="px-4 py-3 font-semibold text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1e293b] text-slate-300">
                  {results.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="px-4 py-8 text-center text-slate-500">
                        No email threat records match the current filter.
                      </td>
                    </tr>
                  ) : (
                    results.map((item, idx) => (
                      <tr key={idx} className="hover:bg-[#111726]/60 transition-colors">
                        <td className="px-4 py-3 font-mono font-medium text-cyan-300">
                          <button
                            onClick={() => onSelectUser && onSelectUser(item.user_id)}
                            className="hover:underline"
                          >
                            {item.user_id}
                          </button>
                        </td>
                        <td className="px-4 py-3 font-mono text-slate-400">{item.date_str}</td>
                        <td className="px-4 py-3">
                          <span className="font-semibold text-white">{item.external_email_count}</span>
                          <span className="text-slate-500 ml-1">/ {item.total_emails_sent} total</span>
                        </td>
                        <td className="px-4 py-3 font-mono font-bold">
                          <span className={item.risk_score >= 60 ? 'text-rose-400' : item.risk_score >= 30 ? 'text-amber-400' : 'text-emerald-400'}>
                            {item.risk_score} / 100
                          </span>
                        </td>
                        <td className="px-4 py-3 font-mono font-semibold">
                          {item.classification}
                        </td>
                        <td className="px-4 py-3">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-mono uppercase border ${getSeverityBadge(item.severity, item.classification)}`}>
                            {item.severity}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-slate-300 font-medium max-w-xs truncate">
                          {item.main_reason}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button
                            onClick={() => setSelectedResult(item)}
                            className="px-2.5 py-1 rounded bg-cyan-950/80 hover:bg-cyan-900 border border-cyan-700/50 text-cyan-300 text-[11px] font-medium transition-all"
                          >
                            Explain
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* SUB-TAB 2: UPLOAD CERT EMAIL CSV */}
      {activeSubTab === 'upload' && (
        <div className="space-y-6">
          <div className="bg-[#0d121f] p-6 rounded-xl border border-[#1e293b] space-y-6">
            <div>
              <h3 className="text-base font-semibold text-white">Upload CERT Email Dataset (email.csv)</h3>
              <p className="text-xs text-slate-400 mt-1">
                Upload your official CERT Insider Threat Dataset <code className="text-cyan-400 font-mono">email.csv</code> file.
                The system automatically inspects columns, validates schema, and extracts behavioral email features without fabricating missing raw contents.
              </p>
            </div>

            <div className="border-2 border-dashed border-[#1e293b] rounded-xl p-8 text-center bg-[#0b0f19]/60 hover:border-cyan-800/60 transition-colors">
              <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-cyan-950/60 border border-cyan-800/40 text-cyan-400 mb-3">
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
                </svg>
              </div>

              <div className="space-y-2">
                <input
                  type="file"
                  accept=".csv"
                  onChange={handleFileChange}
                  className="hidden"
                  id="cert-email-upload-input"
                />
                <label
                  htmlFor="cert-email-upload-input"
                  className="inline-block px-4 py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold cursor-pointer shadow-lg shadow-cyan-950/50 transition-all"
                >
                  Choose CERT email.csv File
                </label>
                <div className="text-xs text-slate-400">
                  {uploadFile ? (
                    <span className="font-mono text-cyan-300">{uploadFile.name} ({(uploadFile.size / (1024 * 1024)).toFixed(2)} MB)</span>
                  ) : (
                    'No file selected'
                  )}
                </div>
              </div>

              {uploadFile && (
                <button
                  onClick={handleUploadCertCsv}
                  disabled={uploading}
                  className="mt-4 px-5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold shadow-lg shadow-emerald-950/40 transition-all disabled:opacity-50"
                >
                  {uploading ? 'Validating CSV...' : 'Upload & Validate CSV'}
                </button>
              )}
            </div>

            {/* Validation Report */}
            {uploadReport && (
              <div className="p-5 rounded-xl bg-[#0b0f19] border border-cyan-900/50 space-y-4">
                <div className="flex items-center justify-between border-b border-[#1e293b] pb-3">
                  <span className="text-sm font-semibold text-white">CERT Email Validation Report</span>
                  <span className="px-2.5 py-0.5 rounded text-[10px] font-mono bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
                    VALIDATED
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs font-mono">
                  <div className="bg-[#0d121f] p-3 rounded-lg border border-[#1e293b]">
                    <span className="text-slate-400 block text-[10px]">Total Rows</span>
                    <span className="text-base font-bold text-white">{uploadReport.total_rows.toLocaleString()}</span>
                  </div>
                  <div className="bg-[#0d121f] p-3 rounded-lg border border-[#1e293b]">
                    <span className="text-emerald-400 block text-[10px]">Valid Records</span>
                    <span className="text-base font-bold text-emerald-300">{uploadReport.valid_rows.toLocaleString()}</span>
                  </div>
                  <div className="bg-[#0d121f] p-3 rounded-lg border border-[#1e293b]">
                    <span className="text-rose-400 block text-[10px]">Invalid Records</span>
                    <span className="text-base font-bold text-rose-300">{uploadReport.invalid_rows}</span>
                  </div>
                  <div className="bg-[#0d121f] p-3 rounded-lg border border-[#1e293b]">
                    <span className="text-cyan-400 block text-[10px]">External Email Records</span>
                    <span className="text-base font-bold text-cyan-300">{uploadReport.external_email_records.toLocaleString()}</span>
                  </div>
                </div>

                {/* Column Mapping */}
                <div className="space-y-2">
                  <span className="text-xs font-semibold text-slate-300 block">Detected CERT Columns & Feature Mapping</span>
                  <div className="flex flex-wrap gap-2 text-[11px] font-mono">
                    {Object.entries(uploadReport.detected_columns).map(([std, raw]) => (
                      <span key={std} className="px-2 py-1 bg-cyan-950/60 border border-cyan-800/40 text-cyan-300 rounded">
                        {raw} &rarr; <span className="text-white">{std}</span>
                      </span>
                    ))}
                  </div>
                </div>

                {uploadReport.unavailable_fields && uploadReport.unavailable_fields.length > 0 && (
                  <div className="text-[11px] text-amber-400 bg-amber-950/20 p-2.5 rounded border border-amber-800/30">
                    <span className="font-semibold">Note on Unavailable Columns:</span> The uploaded CSV does not contain {uploadReport.unavailable_fields.join(', ')}. Threat Fusion will derive features strictly from available attributes.
                  </div>
                )}

                <div className="pt-2">
                  <button
                    onClick={handleRunAnalysis}
                    disabled={analyzing}
                    className="w-full py-2.5 rounded-lg bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white text-xs font-semibold shadow-lg shadow-cyan-950/50 transition-all disabled:opacity-50"
                  >
                    {analyzing ? 'Analyzing Email Dataset...' : 'Analyze Email Dataset'}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* SUB-TAB 3: MANUAL INDIVIDUAL EMAIL ANALYZER SANDBOX */}
      {activeSubTab === 'sandbox' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <form onSubmit={handleAnalyzeSingleEmail} className="bg-[#0d121f] p-6 rounded-xl border border-[#1e293b] space-y-4">
              <div>
                <h3 className="text-base font-semibold text-white">Analyze Individual Email</h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Optional manual sandbox for inspecting individual email messages separately from the primary CERT CSV workflow.
                </p>
              </div>

              <div className="space-y-3 text-xs">
                <div>
                  <label className="block text-slate-300 font-medium mb-1">Sender Email</label>
                  <input
                    type="email"
                    value={singleSender}
                    onChange={(e) => setSingleSender(e.target.value)}
                    required
                    className="w-full px-3 py-2 bg-[#0b0f19] border border-[#1e293b] rounded-lg text-white font-mono focus:outline-none focus:border-cyan-500"
                  />
                </div>

                <div>
                  <label className="block text-slate-300 font-medium mb-1">Recipient Email(s)</label>
                  <input
                    type="text"
                    value={singleRecipient}
                    onChange={(e) => setSingleRecipient(e.target.value)}
                    required
                    className="w-full px-3 py-2 bg-[#0b0f19] border border-[#1e293b] rounded-lg text-white font-mono focus:outline-none focus:border-cyan-500"
                  />
                </div>

                <div>
                  <label className="block text-slate-300 font-medium mb-1">Subject</label>
                  <input
                    type="text"
                    value={singleSubject}
                    onChange={(e) => setSingleSubject(e.target.value)}
                    className="w-full px-3 py-2 bg-[#0b0f19] border border-[#1e293b] rounded-lg text-white focus:outline-none focus:border-cyan-500"
                  />
                </div>

                <div>
                  <label className="block text-slate-300 font-medium mb-1">Attachments (comma separated)</label>
                  <input
                    type="text"
                    value={singleAttachments}
                    onChange={(e) => setSingleAttachments(e.target.value)}
                    className="w-full px-3 py-2 bg-[#0b0f19] border border-[#1e293b] rounded-lg text-white font-mono focus:outline-none focus:border-cyan-500"
                  />
                </div>

                <div>
                  <label className="block text-slate-300 font-medium mb-1">Body Text</label>
                  <textarea
                    rows={3}
                    value={singleBody}
                    onChange={(e) => setSingleBody(e.target.value)}
                    className="w-full px-3 py-2 bg-[#0b0f19] border border-[#1e293b] rounded-lg text-white focus:outline-none focus:border-cyan-500"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={singleAnalyzing}
                className="w-full py-2.5 bg-cyan-600 hover:bg-cyan-500 text-white rounded-lg text-xs font-semibold transition-all disabled:opacity-50"
              >
                {singleAnalyzing ? 'Analyzing Email...' : 'Run Sandbox Threat Inspection'}
              </button>
            </form>

            {/* Sandbox Result */}
            <div className="bg-[#0d121f] p-6 rounded-xl border border-[#1e293b] space-y-4">
              <h3 className="text-base font-semibold text-white">Manual Analysis Output</h3>
              {singleResult ? (
                <div className="space-y-4 text-xs">
                  <div className="flex items-center justify-between p-4 bg-[#0b0f19] rounded-lg border border-[#1e293b]">
                    <div>
                      <div className="text-slate-400">Risk Score</div>
                      <div className="text-2xl font-bold font-mono text-cyan-300">{singleResult.risk_score} / 100</div>
                    </div>
                    <div className="text-right">
                      <span className={`px-2.5 py-1 rounded text-xs font-mono font-bold uppercase border ${getSeverityBadge(singleResult.severity, singleResult.classification)}`}>
                        {singleResult.classification}
                      </span>
                      <div className="text-[10px] text-slate-500 mt-1">{singleResult.category}</div>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <span className="font-semibold text-slate-300">Triggered Risk Indicators:</span>
                    {singleResult.indicators.map((ind, idx) => (
                      <div key={idx} className="flex justify-between items-center p-2.5 bg-[#0b0f19] rounded border border-[#1e293b]">
                        <span className="text-slate-300">{ind.type}</span>
                        <span className="font-mono text-cyan-400">+{ind.contribution}</span>
                      </div>
                    ))}
                  </div>

                  <div className="text-[10px] text-slate-500 italic">
                    {singleResult.explanation_type}
                  </div>
                </div>
              ) : (
                <div className="h-64 flex items-center justify-center text-slate-500 text-xs text-center border border-dashed border-[#1e293b] rounded-lg p-6">
                  Fill out the form on the left and click "Run Sandbox Threat Inspection" to analyze an individual email.
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* RESULT EXPLANATION MODAL */}
      {selectedResult && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <div className="bg-[#0d121f] border border-[#1e293b] rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-5 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#1e293b] pb-4">
              <div>
                <span className="text-[10px] font-mono text-cyan-400 uppercase tracking-wider">External Email Threat Analysis</span>
                <h3 className="text-lg font-bold text-white mt-0.5">
                  User: {selectedResult.user_id} &bull; {selectedResult.date_str}
                </h3>
              </div>
              <button
                onClick={() => setSelectedResult(null)}
                className="text-slate-400 hover:text-white p-1"
              >
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {/* Score Banner */}
            <div className="flex items-center justify-between p-4 bg-[#0b0f19] rounded-xl border border-[#1e293b]">
              <div>
                <div className="text-xs text-slate-400">Calculated Risk Score</div>
                <div className="text-3xl font-bold font-mono text-cyan-300">{selectedResult.risk_score} / 100</div>
              </div>

              <div className="text-right">
                <span className={`px-3 py-1 rounded text-xs font-mono font-bold uppercase border ${getSeverityBadge(selectedResult.severity, selectedResult.classification)}`}>
                  {selectedResult.classification} ({selectedResult.severity})
                </span>
                <div className="text-xs text-slate-400 mt-1">{selectedResult.category}</div>
              </div>
            </div>

            {/* Activity Stats */}
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="bg-[#0b0f19] p-3 rounded-lg border border-[#1e293b]">
                <span className="text-slate-400 block text-[10px]">External Email Count</span>
                <span className="font-mono text-sm text-white font-bold">{selectedResult.external_email_count} emails</span>
              </div>
              <div className="bg-[#0b0f19] p-3 rounded-lg border border-[#1e293b]">
                <span className="text-slate-400 block text-[10px]">Total Emails Sent</span>
                <span className="font-mono text-sm text-white font-bold">{selectedResult.total_emails_sent} emails</span>
              </div>
            </div>

            {/* Explanation Factor Waterfall Breakdown */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-white">Risk Factor Contribution Breakdown</span>
                <span className="text-[10px] font-mono text-cyan-400">
                  {selectedResult.explanation_type || 'Feature Explanation'}
                </span>
              </div>

              <div className="space-y-2">
                {(selectedResult.shap_factors || selectedResult.indicators || []).map((factor: any, i: number) => (
                  <div key={i} className="p-3 bg-[#0b0f19] rounded-lg border border-[#1e293b] space-y-1">
                    <div className="flex justify-between items-center text-xs">
                      <span className="text-slate-200 font-medium">{factor.feature || factor.type}</span>
                      <span className="font-mono text-cyan-400 font-bold">
                        {factor.importance ? `+${(factor.importance * 100).toFixed(1)}` : `+${factor.contribution}`}
                      </span>
                    </div>
                    {factor.value && (
                      <div className="text-[11px] text-slate-400">Observed Value: {String(factor.value)}</div>
                    )}
                  </div>
                ))}
              </div>
            </div>

            <div className="pt-2 text-right">
              <button
                onClick={() => setSelectedResult(null)}
                className="px-4 py-2 bg-[#1e293b] hover:bg-slate-700 text-white rounded-lg text-xs font-medium transition-all"
              >
                Close Explanation
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
