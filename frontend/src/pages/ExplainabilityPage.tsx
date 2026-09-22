import React, { useEffect, useState } from 'react';
import { predictionApi } from '../api/predictionApi';
import type { ExplanationResponse } from '../types/prediction';
import { ShapBarChart } from '../components/explainability/ShapBarChart';
import { TopContributingFactors } from '../components/explainability/TopContributingFactors';

interface ExplainabilityPageProps {
  initialUser?: string;
  initialDate?: string;
  onBack?: () => void;
}

export const ExplainabilityPage: React.FC<ExplainabilityPageProps> = ({
  initialUser = 'ABC0174',
  initialDate = '2010-11-15',
  onBack,
}) => {
  const [userInput, setUserInput] = useState<string>(initialUser);
  const [dateInput, setDateInput] = useState<string>(initialDate);

  const [currentUser, setCurrentUser] = useState<string>(initialUser);
  const [currentDate, setCurrentDate] = useState<string>(initialDate);

  const [explanation, setExplanation] = useState<ExplanationResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Sync if props change
  useEffect(() => {
    if (initialUser && initialDate) {
      setUserInput(initialUser);
      setDateInput(initialDate);
      setCurrentUser(initialUser);
      setCurrentDate(initialDate);
    }
  }, [initialUser, initialDate]);

  const fetchExplanation = async (user: string, date: string) => {
    try {
      setLoading(true);
      setError(null);
      const data = await predictionApi.getExplanation(user, date);
      setExplanation(data);
    } catch (err: any) {
      setError(
        err?.message ||
          err?.response?.data?.detail ||
          `Failed to generate explanation for user '${user}' on '${date}'. Ensure the date exists for this user.`
      );
      setExplanation(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchExplanation(currentUser, currentDate);
  }, [currentUser, currentDate]);

  const handleLookup = (e: React.FormEvent) => {
    e.preventDefault();
    if (userInput.trim() && dateInput.trim()) {
      setCurrentUser(userInput.trim());
      setCurrentDate(dateInput.trim());
    }
  };

  const isThreat = explanation?.prediction === 1;

  return (
    <div className="space-y-6">
      {/* Header with breadcrumbs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center space-x-3">
          {onBack && (
            <button
              onClick={onBack}
              className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-[#111827] hover:bg-[#1e293b] text-slate-300 hover:text-white border border-[#1e293b] transition-colors text-xs font-mono"
              title="Return to detections"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
              </svg>
              <span>Back to Threats</span>
            </button>
          )}
          <div>
            <div className="flex items-center space-x-2 text-[11px] font-mono text-slate-400 mb-0.5">
              <span>Explainable AI</span>
              <span>/</span>
              <span className="text-cyan-300 font-semibold">{currentUser}</span>
              <span className="text-slate-600">•</span>
              <span className="text-slate-300">{currentDate}</span>
            </div>
            <h1 className="text-xl font-bold text-white tracking-tight">
              SHAP Explainability &amp; Model Interpretability
            </h1>
            <p className="text-xs text-slate-400 mt-0.5">
              TreeExplainer behavioral feature attribution for anomaly classification
            </p>
          </div>
        </div>
      </div>

      {/* Target User & Date Lookup Card */}
      <div className="bg-[#0f172a]/80 border border-[#1e293b] rounded-xl p-4 shadow-sm">
        <form onSubmit={handleLookup} className="flex flex-col sm:flex-row items-end gap-3">
          <div className="flex-1 w-full">
            <label className="block text-[11px] font-medium text-slate-400 uppercase tracking-wider mb-1">
              Target User ID
            </label>
            <input
              type="text"
              placeholder="e.g. ABC0174"
              value={userInput}
              onChange={(e) => setUserInput(e.target.value)}
              className="w-full bg-[#0b0f19] border border-[#1e293b] rounded-lg px-3 py-1.5 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-cyan-500 font-mono"
            />
          </div>

          <div className="flex-1 w-full">
            <label className="block text-[11px] font-medium text-slate-400 uppercase tracking-wider mb-1">
              Activity Date (YYYY-MM-DD)
            </label>
            <input
              type="text"
              placeholder="e.g. 2010-11-15"
              value={dateInput}
              onChange={(e) => setDateInput(e.target.value)}
              className="w-full bg-[#0b0f19] border border-[#1e293b] rounded-lg px-3 py-1.5 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-cyan-500 font-mono"
            />
          </div>

          <button
            type="submit"
            className="w-full sm:w-auto px-5 py-2 bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white font-medium text-xs rounded-lg transition-all shadow-md shadow-cyan-950/40"
          >
            Generate AI Explanation
          </button>
        </form>
      </div>

      {/* Main Analysis Section */}
      {loading ? (
        <div className="h-96 rounded-xl bg-[#0f172a] border border-[#1e293b] flex flex-col items-center justify-center space-y-3 text-slate-400">
          <div className="w-10 h-10 rounded-full border-2 border-cyan-400 border-t-transparent animate-spin" />
          <span className="text-sm font-medium text-slate-200">Computing SHAP Model Feature Attribution...</span>
          <span className="text-xs font-mono text-slate-500 max-w-sm text-center">
            Extracting exact behavioral metrics across historical logs and computing tree explainer marginal attributions.
          </span>
        </div>
      ) : error ? (
        <div className="p-5 rounded-xl bg-red-950/20 border border-red-900/60 text-red-300">
          <div className="flex items-center space-x-2 font-semibold mb-1">
            <svg className="w-5 h-5 text-red-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <span>Explanation Request Error</span>
          </div>
          <p className="text-xs text-slate-300">{error}</p>
        </div>
      ) : explanation ? (
        <div className="space-y-6">
          {/* Section: "Why was this user-day classified as a threat?" */}
          <div className="p-5 rounded-xl bg-[#0f172a]/90 border border-[#1e293b] shadow-sm">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-[#1e293b] pb-4">
              <div>
                <span className="text-[11px] font-mono text-cyan-400 uppercase tracking-wider">
                  AI Explanation
                </span>
                <h2 className="text-base font-semibold text-white mt-0.5">
                  Why was this user-day classified as {isThreat ? 'a threat' : 'benign'}?
                </h2>
                <p className="text-xs text-slate-400 mt-1">
                  Evaluated entity: <span className="font-mono text-cyan-300">{explanation.user}</span> on{' '}
                  <span className="font-mono text-slate-200">{explanation.date}</span>
                </p>
              </div>

              <div className="flex items-center space-x-3">
                <div className="text-right">
                  <div className="text-[11px] text-slate-400 uppercase font-mono">Risk Score</div>
                  <div className="text-xl font-bold font-mono text-red-400">
                    {(explanation.risk_probability !== undefined ? explanation.risk_probability : (explanation.risk_score > 1 ? explanation.risk_score / 100 : explanation.risk_score)).toFixed(4)}
                  </div>
                </div>
                <div className="text-right pl-3 border-l border-[#1e293b]">
                  <div className="text-[11px] text-slate-400 uppercase font-mono">Raw Probability</div>
                  <div className="text-xl font-bold font-mono text-cyan-300">
                    {explanation.risk_probability.toFixed(4)}
                  </div>
                </div>
                <span
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold border ml-2 ${
                    isThreat
                      ? 'bg-red-950 text-red-400 border-red-800/60 shadow-lg shadow-red-950/30'
                      : 'bg-emerald-950 text-emerald-400 border-emerald-800/60'
                  }`}
                >
                  {isThreat ? 'CRITICAL THREAT' : 'BENIGN BASELINE'}
                </span>
              </div>
            </div>

            <div className="pt-4 text-xs text-slate-300 leading-relaxed">
              {isThreat ? (
                <span>
                  The model identified significant anomalous deviations in behavioral patterns during this session.
                  The features below pushed the threat probability above the decision boundary, primarily driven by
                  elevated activity metrics and off-hours activity.
                </span>
              ) : (
                <span>
                  All observed behaviors fall well within the user&apos;s established historical baseline.
                  Negative SHAP contributions suppressed the predicted anomaly score below the alert threshold.
                </span>
              )}
            </div>
          </div>

          {/* Divergent SHAP Chart */}
          <ShapBarChart features={explanation.top_features} />

          {/* Ranked Table: Top Contributing Factors */}
          <TopContributingFactors features={explanation.top_features} />
        </div>
      ) : null}
    </div>
  );
};
