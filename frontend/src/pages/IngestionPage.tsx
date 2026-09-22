import React, { useEffect, useState, useRef } from 'react';
import { api, type IngestStatusResponse } from '../services/api';

interface IngestionPageProps {
  onNavigateToDashboard?: () => void;
}

export const IngestionPage: React.FC<IngestionPageProps> = ({ onNavigateToDashboard }) => {
  const [status, setStatus] = useState<IngestStatusResponse | null>(null);
  const [loadingStatus, setLoadingStatus] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Selected files for upload
  const [logonFile, setLogonFile] = useState<File | null>(null);
  const [deviceFile, setDeviceFile] = useState<File | null>(null);
  const [fileFile, setFileFile] = useState<File | null>(null);
  const [emailFile, setEmailFile] = useState<File | null>(null);

  // Process execution state
  const [isUploading, setIsUploading] = useState<boolean>(false);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [pipelineResult, setPipelineResult] = useState<{
    total_user_days_evaluated: number;
    threats_detected: number;
    benign_activities: number;
    threat_percentage: number;
  } | null>(null);
  const [uploadMessage, setUploadMessage] = useState<string | null>(null);

  const logonInputRef = useRef<HTMLInputElement>(null);
  const deviceInputRef = useRef<HTMLInputElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const emailInputRef = useRef<HTMLInputElement>(null);

  const fetchStatus = async () => {
    try {
      setLoadingStatus(true);
      setError(null);
      const data = await api.getIngestStatus();
      setStatus(data);
    } catch (err: any) {
      setError(err?.message || 'Failed to connect to ingestion service.');
    } finally {
      setLoadingStatus(false);
    }
  };

  useEffect(() => {
    fetchStatus();
  }, []);

  const handleUpload = async () => {
    if (!logonFile && !deviceFile && !fileFile && !emailFile) {
      setError('Please select at least one dataset CSV file to upload.');
      return;
    }

    try {
      setIsUploading(true);
      setError(null);
      setUploadMessage(null);

      const formData = new FormData();
      if (logonFile) formData.append('logon_file', logonFile);
      if (deviceFile) formData.append('device_file', deviceFile);
      if (fileFile) formData.append('file_file', fileFile);
      if (emailFile) formData.append('email_file', emailFile);

      const res = await api.uploadDatasets(formData);
      setUploadMessage(res.message);

      // Clear staged file inputs
      setLogonFile(null);
      setDeviceFile(null);
      setFileFile(null);
      setEmailFile(null);

      // Refresh server status
      await fetchStatus();
    } catch (err: any) {
      setError(err?.message || 'Failed to upload datasets.');
    } finally {
      setIsUploading(false);
    }
  };

  const handleRunPipeline = async () => {
    try {
      setIsProcessing(true);
      setError(null);
      setPipelineResult(null);

      const res = await api.runPipeline();
      setPipelineResult(res);
      await fetchStatus();
    } catch (err: any) {
      setError(err?.message || 'Pipeline execution failed.');
    } finally {
      setIsProcessing(false);
    }
  };

  const hasSelectedFiles = Boolean(logonFile || deviceFile || fileFile || emailFile);

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2 text-[11px] font-mono text-cyan-400 uppercase tracking-wider mb-1">
            <span>Data Ingestion</span>
            <span>/</span>
            <span className="text-slate-400">ML Behavioral Telemetry</span>
          </div>
          <h1 className="text-xl font-bold text-white tracking-tight">
            Raw Activity Dataset Ingestion
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Upload the 4 core activity logs to generate behavioral deviation features and run the XGBoost threat classifier
          </p>
        </div>

        <button
          onClick={fetchStatus}
          disabled={loadingStatus}
          className="self-start sm:self-auto px-3 py-1.5 rounded-lg bg-[#1e293b] hover:bg-[#334155] text-xs font-mono text-slate-300 transition-colors flex items-center space-x-1.5"
        >
          <span className={loadingStatus ? 'animate-spin' : ''}>↻</span>
          <span>Refresh Status</span>
        </button>
      </div>

      {/* Error & Success Feedback */}
      {error && (
        <div className="p-4 rounded-xl bg-red-950/30 border border-red-800/60 text-red-300 text-xs flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <span className="text-red-400 font-bold">✕ Error:</span>
            <span>{error}</span>
          </div>
          <button onClick={() => setError(null)} className="text-slate-400 hover:text-white">
            Dismiss
          </button>
        </div>
      )}

      {uploadMessage && (
        <div className="p-4 rounded-xl bg-emerald-950/30 border border-emerald-800/60 text-emerald-300 text-xs flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <span className="text-emerald-400 font-bold">✓ Success:</span>
            <span>{uploadMessage}</span>
          </div>
          <button onClick={() => setUploadMessage(null)} className="text-slate-400 hover:text-white">
            Dismiss
          </button>
        </div>
      )}

      {pipelineResult && (
        <div className="p-5 rounded-xl bg-cyan-950/30 border border-cyan-800/60 shadow-lg shadow-cyan-950/30 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2 text-cyan-300 font-semibold text-sm">
              <span className="w-2 h-2 rounded-full bg-cyan-400 animate-ping" />
              <span>Machine Learning Inference Pipeline Completed!</span>
            </div>
            {onNavigateToDashboard && (
              <button
                onClick={onNavigateToDashboard}
                className="px-3.5 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-semibold text-xs transition-colors"
              >
                View Updated Dashboard →
              </button>
            )}
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1 text-xs">
            <div className="p-2.5 rounded bg-[#0b0f19] border border-[#1e293b]">
              <div className="text-[10px] text-slate-400 font-mono uppercase">User-Days Evaluated</div>
              <div className="text-base font-bold font-mono text-white mt-0.5">
                {pipelineResult.total_user_days_evaluated.toLocaleString()}
              </div>
            </div>
            <div className="p-2.5 rounded bg-[#0b0f19] border border-[#1e293b]">
              <div className="text-[10px] text-red-400 font-mono uppercase">Threats Flagged</div>
              <div className="text-base font-bold font-mono text-red-400 mt-0.5">
                {pipelineResult.threats_detected.toLocaleString()}
              </div>
            </div>
            <div className="p-2.5 rounded bg-[#0b0f19] border border-[#1e293b]">
              <div className="text-[10px] text-emerald-400 font-mono uppercase">Benign Baselines</div>
              <div className="text-base font-bold font-mono text-emerald-400 mt-0.5">
                {pipelineResult.benign_activities.toLocaleString()}
              </div>
            </div>
            <div className="p-2.5 rounded bg-[#0b0f19] border border-[#1e293b]">
              <div className="text-[10px] text-cyan-400 font-mono uppercase">Incident Rate</div>
              <div className="text-base font-bold font-mono text-cyan-300 mt-0.5">
                {pipelineResult.threat_percentage.toFixed(2)}%
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 4 Dataset Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* 1. Logon Dataset */}
        <div className="p-5 rounded-xl bg-[#0f172a]/80 border border-[#1e293b] space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <span className="w-8 h-8 rounded-lg bg-blue-950/60 border border-blue-800/40 text-blue-400 flex items-center justify-center font-mono text-xs font-bold">
                LOG
              </span>
              <div>
                <h3 className="text-sm font-semibold text-slate-200">logon.csv</h3>
                <p className="text-[11px] text-slate-400">Authentication &amp; Session Timestamps</p>
              </div>
            </div>
            {status?.datasets.logon.exists ? (
              <span className="px-2 py-0.5 rounded text-[11px] font-mono bg-emerald-950/60 text-emerald-400 border border-emerald-800/40">
                {status.datasets.logon.size_mb} MB • Ready
              </span>
            ) : (
              <span className="px-2 py-0.5 rounded text-[11px] font-mono bg-amber-950/60 text-amber-400 border border-amber-800/40">
                Missing
              </span>
            )}
          </div>

          <div
            onClick={() => logonInputRef.current?.click()}
            className="p-4 rounded-lg bg-[#0b0f19] border border-dashed border-[#1e293b] hover:border-cyan-500/50 cursor-pointer transition-colors text-center"
          >
            <input
              ref={logonInputRef}
              type="file"
              accept=".csv"
              className="hidden"
              onChange={(e) => setLogonFile(e.target.files?.[0] || null)}
            />
            {logonFile ? (
              <div className="text-xs text-cyan-300 font-mono">
                Selected: <span className="font-bold">{logonFile.name}</span> ({(logonFile.size / (1024 * 1024)).toFixed(2)} MB)
              </div>
            ) : (
              <div className="text-xs text-slate-400">
                Click to browse or drop <span className="text-slate-200 font-mono">logon.csv</span> here
              </div>
            )}
          </div>
        </div>

        {/* 2. Device Dataset */}
        <div className="p-5 rounded-xl bg-[#0f172a]/80 border border-[#1e293b] space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <span className="w-8 h-8 rounded-lg bg-amber-950/60 border border-amber-800/40 text-amber-400 flex items-center justify-center font-mono text-xs font-bold">
                USB
              </span>
              <div>
                <h3 className="text-sm font-semibold text-slate-200">device.csv</h3>
                <p className="text-[11px] text-slate-400">Removable Media / USB Activity</p>
              </div>
            </div>
            {status?.datasets.device.exists ? (
              <span className="px-2 py-0.5 rounded text-[11px] font-mono bg-emerald-950/60 text-emerald-400 border border-emerald-800/40">
                {status.datasets.device.size_mb} MB • Ready
              </span>
            ) : (
              <span className="px-2 py-0.5 rounded text-[11px] font-mono bg-amber-950/60 text-amber-400 border border-amber-800/40">
                Missing
              </span>
            )}
          </div>

          <div
            onClick={() => deviceInputRef.current?.click()}
            className="p-4 rounded-lg bg-[#0b0f19] border border-dashed border-[#1e293b] hover:border-cyan-500/50 cursor-pointer transition-colors text-center"
          >
            <input
              ref={deviceInputRef}
              type="file"
              accept=".csv"
              className="hidden"
              onChange={(e) => setDeviceFile(e.target.files?.[0] || null)}
            />
            {deviceFile ? (
              <div className="text-xs text-cyan-300 font-mono">
                Selected: <span className="font-bold">{deviceFile.name}</span> ({(deviceFile.size / (1024 * 1024)).toFixed(2)} MB)
              </div>
            ) : (
              <div className="text-xs text-slate-400">
                Click to browse or drop <span className="text-slate-200 font-mono">device.csv</span> here
              </div>
            )}
          </div>
        </div>

        {/* 3. File Activity Dataset */}
        <div className="p-5 rounded-xl bg-[#0f172a]/80 border border-[#1e293b] space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <span className="w-8 h-8 rounded-lg bg-emerald-950/60 border border-emerald-800/40 text-emerald-400 flex items-center justify-center font-mono text-xs font-bold">
                FIL
              </span>
              <div>
                <h3 className="text-sm font-semibold text-slate-200">file.csv</h3>
                <p className="text-[11px] text-slate-400">File Access, Transfers &amp; Deletions</p>
              </div>
            </div>
            {status?.datasets.file.exists ? (
              <span className="px-2 py-0.5 rounded text-[11px] font-mono bg-emerald-950/60 text-emerald-400 border border-emerald-800/40">
                {status.datasets.file.size_mb} MB • Ready
              </span>
            ) : (
              <span className="px-2 py-0.5 rounded text-[11px] font-mono bg-amber-950/60 text-amber-400 border border-amber-800/40">
                Missing
              </span>
            )}
          </div>

          <div
            onClick={() => fileInputRef.current?.click()}
            className="p-4 rounded-lg bg-[#0b0f19] border border-dashed border-[#1e293b] hover:border-cyan-500/50 cursor-pointer transition-colors text-center"
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv"
              className="hidden"
              onChange={(e) => setFileFile(e.target.files?.[0] || null)}
            />
            {fileFile ? (
              <div className="text-xs text-cyan-300 font-mono">
                Selected: <span className="font-bold">{fileFile.name}</span> ({(fileFile.size / (1024 * 1024)).toFixed(2)} MB)
              </div>
            ) : (
              <div className="text-xs text-slate-400">
                Click to browse or drop <span className="text-slate-200 font-mono">file.csv</span> here
              </div>
            )}
          </div>
        </div>

        {/* 4. Email Activity Dataset */}
        <div className="p-5 rounded-xl bg-[#0f172a]/80 border border-[#1e293b] space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <span className="w-8 h-8 rounded-lg bg-rose-950/60 border border-rose-800/40 text-rose-400 flex items-center justify-center font-mono text-xs font-bold">
                EML
              </span>
              <div>
                <h3 className="text-sm font-semibold text-slate-200">email.csv</h3>
                <p className="text-[11px] text-slate-400">Internal vs External Recipient Telemetry</p>
              </div>
            </div>
            {status?.datasets.email.exists ? (
              <span className="px-2 py-0.5 rounded text-[11px] font-mono bg-emerald-950/60 text-emerald-400 border border-emerald-800/40">
                {status.datasets.email.size_mb} MB • Ready
              </span>
            ) : (
              <span className="px-2 py-0.5 rounded text-[11px] font-mono bg-amber-950/60 text-amber-400 border border-amber-800/40">
                Missing
              </span>
            )}
          </div>

          <div
            onClick={() => emailInputRef.current?.click()}
            className="p-4 rounded-lg bg-[#0b0f19] border border-dashed border-[#1e293b] hover:border-cyan-500/50 cursor-pointer transition-colors text-center"
          >
            <input
              ref={emailInputRef}
              type="file"
              accept=".csv"
              className="hidden"
              onChange={(e) => setEmailFile(e.target.files?.[0] || null)}
            />
            {emailFile ? (
              <div className="text-xs text-cyan-300 font-mono">
                Selected: <span className="font-bold">{emailFile.name}</span> ({(emailFile.size / (1024 * 1024)).toFixed(2)} MB)
              </div>
            ) : (
              <div className="text-xs text-slate-400">
                Click to browse or drop <span className="text-slate-200 font-mono">email.csv</span> here
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Control Actions Card */}
      <div className="p-5 rounded-xl bg-[#0f172a]/90 border border-[#1e293b] flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="text-xs text-slate-400">
          <div>
            Status:{' '}
            <span className={status?.pipeline_ready ? 'text-emerald-400 font-mono' : 'text-amber-400 font-mono'}>
              {status?.pipeline_ready ? 'All 4 Datasets Present on Server' : 'Datasets Incomplete'}
            </span>
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">
            Operational Cache: {status?.cache_exists ? `Active (${status.cache_size_mb} MB)` : 'Not Generated'}
          </div>
        </div>

        <div className="flex items-center space-x-3 w-full sm:w-auto">
          {hasSelectedFiles && (
            <button
              onClick={handleUpload}
              disabled={isUploading}
              className="flex-1 sm:flex-initial px-4 py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold font-mono transition-colors shadow-lg shadow-cyan-950/40 disabled:opacity-50"
            >
              {isUploading ? 'Uploading Datasets...' : 'Upload Selected Files'}
            </button>
          )}

          <button
            onClick={handleRunPipeline}
            disabled={isProcessing || !status?.pipeline_ready}
            className="flex-1 sm:flex-initial px-5 py-2 rounded-lg bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 text-white text-xs font-semibold font-mono transition-all shadow-lg shadow-red-950/40 disabled:opacity-40"
          >
            {isProcessing ? 'Running ML Pipeline (Computing Features)...' : 'Run Detection Engine'}
          </button>
        </div>
      </div>
    </div>
  );
};
