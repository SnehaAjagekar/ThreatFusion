import { useState, useEffect } from 'react';
import { Sidebar } from './components/layout/Sidebar';
import { Header } from './components/layout/Header';
import { DashboardPage } from './pages/DashboardPage';
import { ThreatsPage } from './pages/ThreatsPage';
import { UsersPage } from './pages/UsersPage';
import { AnalyticsPage } from './pages/AnalyticsPage';
import { ExplainabilityPage } from './pages/ExplainabilityPage';
import { IngestionPage } from './pages/IngestionPage';
import { EmailThreatsPage } from './pages/EmailThreatsPage';
import { SoarPage } from './pages/SoarPage';
import { ErrorBoundary } from './components/common/ErrorBoundary';
import './App.css';

export default function App() {
  const getInitialTab = (): string => {
    const path = window.location.pathname.toLowerCase();
    const hash = window.location.hash.toLowerCase();
    if (path.includes('analytics') || hash.includes('analytics')) return 'analytics';
    if (path.includes('soar') || hash.includes('soar')) return 'soar';
    if (path.includes('email-threats') || hash.includes('email-threats')) return 'email-threats';
    if (path.includes('threats') || hash.includes('threats')) return 'threats';
    if (path.includes('users') || hash.includes('users')) return 'users';
    if (path.includes('explainability') || hash.includes('explainability')) return 'explainability';
    if (path.includes('ingestion') || hash.includes('ingestion')) return 'ingestion';
    return 'dashboard';
  };

  const [activeTab, setActiveTab] = useState<string>(getInitialTab);
  const [inspectTarget, setInspectTarget] = useState<{ user: string; date: string }>({
    user: 'ABC0174',
    date: '2010-11-15',
  });

  useEffect(() => {
    const handleHashChange = () => {
      const hash = window.location.hash.toLowerCase();
      if (hash.includes('analytics')) setActiveTab('analytics');
      else if (hash.includes('soar')) setActiveTab('soar');
      else if (hash.includes('email-threats')) setActiveTab('email-threats');
      else if (hash.includes('threats')) setActiveTab('threats');
      else if (hash.includes('users')) setActiveTab('users');
      else if (hash.includes('explainability')) setActiveTab('explainability');
      else if (hash.includes('ingestion')) setActiveTab('ingestion');
      else if (hash.includes('dashboard')) setActiveTab('dashboard');
    };

    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  const handleTabChange = (tabId: string) => {
    setActiveTab(tabId);
    window.location.hash = `#/${tabId}`;
  };

  const handleInspectThreat = (user: string, date: string) => {
    setInspectTarget({ user, date });
    handleTabChange('explainability');
  };

  const handleSelectUserFromAnalytics = (userId: string) => {
    window.location.hash = `#/users/${userId}`;
    setActiveTab('users');
  };

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-[#0b0f19] text-slate-200">
      {/* Left Sidebar */}
      <Sidebar activeTab={activeTab} onTabChange={handleTabChange} />

      {/* Main Content Area */}
      <div className="flex flex-col flex-1 min-w-0">
        {/* Header */}
        <Header activeTab={activeTab} />

        {/* Main View Area */}
        <main className="flex-1 p-6 overflow-y-auto bg-[#0b0f19]">
          <div className="max-w-7xl mx-auto">
            <ErrorBoundary>
              {activeTab === 'dashboard' && (
                <DashboardPage
                  onNavigateTab={handleTabChange}
                  onInspectThreat={handleInspectThreat}
                  onSelectUser={handleSelectUserFromAnalytics}
                />
              )}

              {activeTab === 'threats' && (
                <ThreatsPage
                  onInspectThreat={handleInspectThreat}
                  onSelectUser={handleSelectUserFromAnalytics}
                />
              )}

              {activeTab === 'email-threats' && (
                <EmailThreatsPage
                  onInspectThreat={handleInspectThreat}
                  onSelectUser={handleSelectUserFromAnalytics}
                />
              )}

              {activeTab === 'soar' && (
                <SoarPage onSelectUser={handleSelectUserFromAnalytics} />
              )}

              {activeTab === 'users' && (
                <UsersPage onInspectThreat={handleInspectThreat} />
              )}

              {activeTab === 'analytics' && (
                <AnalyticsPage onSelectUser={handleSelectUserFromAnalytics} />
              )}

              {activeTab === 'explainability' && (
                <ExplainabilityPage
                  initialUser={inspectTarget.user}
                  initialDate={inspectTarget.date}
                  onBack={() => setActiveTab('threats')}
                />
              )}

              {activeTab === 'ingestion' && (
                <IngestionPage onNavigateToDashboard={() => handleTabChange('dashboard')} />
              )}

              {activeTab !== 'dashboard' &&
                activeTab !== 'threats' &&
                activeTab !== 'email-threats' &&
                activeTab !== 'soar' &&
                activeTab !== 'users' &&
                activeTab !== 'analytics' &&
                activeTab !== 'explainability' &&
                activeTab !== 'ingestion' && (
                  <div className="border border-dashed border-[#1e293b] rounded-xl p-10 text-center bg-[#0d121f]/50">
                    <div className="inline-flex items-center justify-center w-12 h-12 rounded-lg bg-cyan-950/60 border border-cyan-800/40 text-cyan-400 mb-4">
                      <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                      </svg>
                    </div>
                    <h3 className="text-base font-medium text-slate-100 mb-1">
                      Active View: <span className="text-cyan-400 capitalize">{activeTab}</span>
                    </h3>
                    <p className="text-sm text-slate-400 max-w-md mx-auto">
                      This section will be activated in subsequent phases.
                    </p>
                  </div>
                )}
            </ErrorBoundary>
          </div>
        </main>
      </div>
    </div>
  );
}


