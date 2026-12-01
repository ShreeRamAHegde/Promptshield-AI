import React, { useEffect, useState } from 'react';
import { ArrowLeft, Home, GraduationCap, Sun, Moon } from 'lucide-react';
import Sidebar from './components/Sidebar';
import LandingAuthPage from './pages/LandingAuthPage';
import DashboardPage from './pages/DashboardPage';
import TargetAppPage from './pages/TargetAppPage';
import ScannerPage from './pages/ScannerPage';
import FindingsPage from './pages/FindingsPage';
import BenchmarkPage from './pages/BenchmarkPage';
import ReportsPage from './pages/ReportsPage';
import StudentBotPage from './pages/StudentBotPage';
import ProjectAssistantModal from './components/ProjectAssistantModal';
import { api } from './api';

const PAGE_TITLES = {
  target: 'Connect AI Chatbot',
  dashboard: 'SOC Overview (Home)',
  scanner: 'Security Test Runner',
  findings: 'Findings & HITL Review',
  benchmark: 'Version Benchmark',
  reports: 'Report Generator',
  'student-bot': 'CampusAssist — Student Database AI',
};

export default function App() {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('promptshield_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const initialPage = window.location.pathname === '/student-bot' ? 'student-bot' : 'target';
  const [activePage, setActivePage] = useState(initialPage);
  const [navHistory, setNavHistory] = useState([initialPage]);
  const [refreshKey, setRefreshKey] = useState(0);
  const [latestRun, setLatestRun] = useState(null);
  const [theme, setTheme] = useState(() => localStorage.getItem('promptshield_theme') || 'dark');

  useEffect(() => {
    localStorage.setItem('promptshield_theme', theme);
    if (theme === 'light') {
      document.documentElement.classList.add('light-theme');
    } else {
      document.documentElement.classList.remove('light-theme');
    }
  }, [theme]);

  const toggleTheme = () => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));

  useEffect(() => {
    const onPopState = () => {
      if (window.location.pathname === '/student-bot') {
        setActivePage('student-bot');
      }
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    if (!user) return;
    api.getDashboard().then((res) => setLatestRun(res.latest_run)).catch(() => {});
  }, [refreshKey, user]);

  const navigate = (nextPage) => {
    if (nextPage === activePage) return;
    setNavHistory((prev) => [...prev, nextPage]);
    setActivePage(nextPage);
    const targetPath = nextPage === 'student-bot' ? '/student-bot' : '/';
    if (window.location.pathname !== targetPath) {
      window.history.pushState({}, '', targetPath);
    }
  };

  const handleBack = () => {
    if (navHistory.length <= 1) return;
    const nextHist = navHistory.slice(0, -1);
    const prevPage = nextHist[nextHist.length - 1];
    setNavHistory(nextHist);
    setActivePage(prevPage);
    const targetPath = prevPage === 'student-bot' ? '/student-bot' : '/';
    if (window.location.pathname !== targetPath) {
      window.history.pushState({}, '', targetPath);
    }
  };

  const handleHome = () => {
    navigate('dashboard');
  };

  const handleAuthSuccess = (authRes) => {
    localStorage.setItem('promptshield_token', authRes.token);
    localStorage.setItem('promptshield_user', JSON.stringify(authRes.user));
    setUser(authRes.user);
    setActivePage('target');
    setNavHistory(['target']);
  };

  const handleLogout = () => {
    localStorage.removeItem('promptshield_token');
    localStorage.removeItem('promptshield_user');
    setUser(null);
  };

  if (activePage === 'student-bot') {
    return (
      <StudentBotPage
        onNavigateHome={handleHome}
        onNavigateBack={handleBack}
        canGoBack={navHistory.length > 1}
      />
    );
  }

  if (!user) {
    return <LandingAuthPage onAuthSuccess={handleAuthSuccess} />;
  }

  const triggerRefresh = () => setRefreshKey((k) => k + 1);

  return (
    <div className="min-h-screen flex bg-[#000000] text-zinc-100">
      <Sidebar
        activePage={activePage}
        onNavigate={navigate}
        latestRun={latestRun}
        user={user}
        onLogout={handleLogout}
      />
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Persistent Top Navigation Bar with Back & Home */}
        <header className="sticky top-0 z-20 bg-black/90 backdrop-blur border-b border-zinc-800/80 px-6 py-3 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <button
              onClick={handleBack}
              disabled={navHistory.length <= 1}
              className="px-3 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 disabled:opacity-40 text-zinc-200 text-xs font-medium border border-zinc-700 flex items-center gap-1.5 transition"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Back
            </button>
            <button
              onClick={handleHome}
              className="px-3 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-amber-300 text-xs font-medium border border-zinc-700 flex items-center gap-1.5 transition"
            >
              <Home className="w-3.5 h-3.5" />
              Home
            </button>
            <span className="text-xs text-zinc-500 mx-1">/</span>
            <span className="text-xs font-semibold text-zinc-200">
              {PAGE_TITLES[activePage] || activePage}
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={toggleTheme}
              className="px-3 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-amber-300 border border-zinc-700 text-xs font-semibold flex items-center gap-1.5 transition"
              title="Switch between Dark and Light mode"
            >
              {theme === 'dark' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
              {theme === 'dark' ? 'Light Mode' : 'Dark Mode'}
            </button>

            <button
              onClick={() => navigate('student-bot')}
              className="px-3 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-amber-300 border border-amber-500/30 text-xs font-semibold flex items-center gap-1.5 transition"
            >
              <GraduationCap className="w-3.5 h-3.5" />
              Open Student Database AI
            </button>
          </div>
        </header>

        <main className="flex-1 min-w-0 overflow-y-auto">
          {activePage === 'dashboard' && (
            <DashboardPage onNavigate={navigate} refreshKey={refreshKey} />
          )}
          {activePage === 'target' && (
            <TargetAppPage onScanComplete={triggerRefresh} onNavigate={navigate} />
          )}
          {activePage === 'scanner' && (
            <ScannerPage onScanComplete={triggerRefresh} onNavigate={navigate} />
          )}
          {activePage === 'findings' && <FindingsPage refreshKey={refreshKey} />}
          {activePage === 'benchmark' && <BenchmarkPage refreshKey={refreshKey} />}
          {activePage === 'reports' && <ReportsPage refreshKey={refreshKey} />}
        </main>
      </div>
      <ProjectAssistantModal />
    </div>
  );
}
