import React from 'react';
import {
  ShieldAlert,
  LayoutDashboard,
  Cpu,
  Radar,
  FileWarning,
  GitCompare,
  FileText,
  Lock,
  LogOut,
  UserCircle2,
  GraduationCap,
} from 'lucide-react';

const NAV_ITEMS = [
  { id: 'target', label: 'Connect AI Chatbot', icon: Cpu },
  { id: 'dashboard', label: 'SOC Overview', icon: LayoutDashboard },
  { id: 'scanner', label: 'Security Test Runner', icon: Radar },
  { id: 'findings', label: 'Findings & HITL Review', icon: FileWarning },
  { id: 'benchmark', label: 'Version Benchmark', icon: GitCompare },
  { id: 'reports', label: 'Report Generator', icon: FileText },
];

export default function Sidebar({ activePage, onNavigate, latestRun, user, onLogout }) {
  return (
    <aside className="w-64 shrink-0 bg-[#050505] border-r border-zinc-800/80 flex flex-col justify-between min-h-screen">
      <div>
        <div className="p-5 border-b border-zinc-800/80 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-500 to-amber-400 flex items-center justify-center shadow-lg shadow-amber-500/20">
            <ShieldAlert className="w-6 h-6 text-zinc-950" />
          </div>
          <div>
            <h1 className="font-bold text-base tracking-tight text-white">PromptShield AI</h1>
            <p className="text-[11px] text-amber-400 font-medium">LLM & RAG Red-Team Suite</p>
          </div>
        </div>

        <nav className="p-3 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activePage === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onNavigate(item.id)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-all ${
                  active
                    ? 'bg-amber-500/15 text-amber-300 border border-amber-500/30 shadow-sm'
                    : 'text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800/50 border border-transparent'
                }`}
              >
                <Icon className={`w-4 h-4 ${active ? 'text-amber-400' : 'text-zinc-500'}`} />
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="px-3 pt-2">
          <div className="border-t border-zinc-800/80 pt-3">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500 px-2 mb-2">
              Standalone Demo Target
            </div>
            <button
              onClick={() => onNavigate('student-bot')}
              className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-lg text-xs font-semibold bg-zinc-900 hover:bg-zinc-800 text-amber-300 border border-amber-500/30 transition"
            >
              <GraduationCap className="w-4 h-4 text-amber-400 shrink-0" />
              Open Student Database AI
            </button>
          </div>
        </div>
      </div>

      <div className="p-4 border-t border-zinc-800/80 space-y-3">
        {latestRun && (
          <div className="bg-[#0A0A0A] border border-zinc-800 rounded-lg p-3 text-xs">
            <div className="flex items-center justify-between text-zinc-400 mb-1">
              <span>Latest Scan</span>
              <span className="font-mono text-amber-400">{latestRun.id}</span>
            </div>
            <div className="font-semibold text-zinc-200 truncate">{latestRun.version_label}</div>
            <div className="mt-2 flex items-center justify-between">
              <span className="text-zinc-400">Risk Score</span>
              <span
                className={`font-bold ${
                  latestRun.risk_score >= 60
                    ? 'text-red-400'
                    : latestRun.risk_score >= 25
                    ? 'text-amber-400'
                    : 'text-emerald-400'
                }`}
              >
                {latestRun.risk_score}/100
              </span>
            </div>
          </div>
        )}
        <div className="flex items-center gap-2 text-[11px] text-zinc-500 px-1">
          <Lock className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
          <span>Safe Sandbox Mode: Simulated Data Only</span>
        </div>

        {user && (
          <div className="pt-2 border-t border-zinc-800/80 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <UserCircle2 className="w-5 h-5 text-amber-400 shrink-0" />
              <div className="min-w-0">
                <div className="text-xs font-semibold text-zinc-200 truncate">{user.full_name}</div>
                <div className="text-[10px] text-zinc-400 truncate">{user.role}</div>
              </div>
            </div>
            <button
              onClick={onLogout}
              title="Sign Out"
              className="p-1.5 rounded-lg text-zinc-400 hover:text-red-400 hover:bg-zinc-800 transition"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
    </aside>
  );
}
