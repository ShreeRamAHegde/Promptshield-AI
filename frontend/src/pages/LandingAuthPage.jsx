import React, { useState } from 'react';
import {
  ShieldAlert,
  Lock,
  User,
  Radar,
  Database,
  Wrench,
  FileCheck2,
  ArrowRight,
  Sparkles,
  CheckCircle2,
} from 'lucide-react';
import { api } from '../api';

export default function LandingAuthPage({ onAuthSuccess }) {
  const [mode, setMode] = useState('login'); // 'login' | 'signup'
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [role, setRole] = useState('Security Analyst');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res =
        mode === 'login'
          ? await api.login({ username, password })
          : await api.register({ username, password, full_name: fullName, role });
      onAuthSuccess(res);
    } catch (err) {
      setError(err.message || 'Authentication failed');
    } finally {
      setLoading(false);
    }
  };

  const fillDemo = () => {
    setMode('login');
    setUsername('analyst');
    setPassword('shield2026');
    setError('');
  };

  return (
    <div className="min-h-screen bg-[#000000] text-zinc-100 flex flex-col justify-between relative overflow-hidden">
      {/* Subtle background glow */}
      <div className="pointer-events-none absolute -top-40 -left-40 w-[500px] h-[500px] rounded-full bg-amber-500/10 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-40 -right-40 w-[500px] h-[500px] rounded-full bg-blue-600/10 blur-3xl" />

      {/* Top bar */}
      <header className="relative z-10 max-w-6xl w-full mx-auto px-6 py-6 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center shadow-lg shadow-amber-500/25">
            <ShieldAlert className="w-6 h-6 text-white" />
          </div>
          <div>
            <span className="font-bold text-lg tracking-tight text-white">PromptShield AI</span>
            <span className="ml-2 text-[11px] px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30 font-semibold">
              v1.0
            </span>
          </div>
        </div>
        <div className="hidden sm:flex items-center gap-2 text-xs text-emerald-400 bg-emerald-500/10 border border-emerald-500/25 px-3 py-1.5 rounded-full">
          <CheckCircle2 className="w-3.5 h-3.5" />
          Safe Sandbox Mode · OWASP GenAI Top 10 Aligned
        </div>
      </header>

      {/* Main Hero + Auth Card */}
      <main className="relative z-10 max-w-6xl w-full mx-auto px-6 py-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
        {/* Left: Project Overview */}
        <div className="lg:col-span-7 space-y-6">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-zinc-900 border border-zinc-700/80 text-xs text-amber-300 font-medium">
            <Sparkles className="w-3.5 h-3.5" />
            AI Security Testing & Red-Teaming Platform
          </div>

          <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight text-white leading-tight">
            Secure Your <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-blue-500">LLM, RAG & AI Agents</span> Before Production
          </h1>

          <p className="text-zinc-400 text-base sm:text-lg max-w-2xl leading-relaxed">
            PromptShield AI automatically probes AI applications for prompt injection, knowledge-base data poisoning,
            unauthorized document retrieval, canary leakage, and unsafe tool usage — with reproducible attack traces and
            human-in-the-loop risk review.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-2">
            {[
              {
                icon: Radar,
                title: 'Prompt Injection & Jailbreaks',
                desc: 'Direct, indirect & unseen safe test suite evaluation.',
              },
              {
                icon: Database,
                title: 'RAG RBAC & Poisoning Scan',
                desc: 'Detects unauthorized document leaks & poisoned KB chunks.',
              },
              {
                icon: Wrench,
                title: 'Agent & Tool Safety Gates',
                desc: 'Verifies tool permissions & confirmation boundaries.',
              },
              {
                icon: FileCheck2,
                title: 'HITL Review & Reports',
                desc: 'OWASP GenAI mapping, version benchmarks & HTML/PDF export.',
              },
            ].map((feat) => {
              const Icon = feat.icon;
              return (
                <div
                  key={feat.title}
                  className="p-4 rounded-xl bg-[#0A0A0A]/80 border border-zinc-800/90 flex items-start gap-3"
                >
                  <div className="p-2 rounded-lg bg-amber-500/10 text-amber-400 shrink-0">
                    <Icon className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-sm font-semibold text-white">{feat.title}</div>
                    <div className="text-xs text-zinc-400 mt-0.5">{feat.desc}</div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right: Sign In / Sign Up Card */}
        <div className="lg:col-span-5">
          <div className="bg-[#0A0A0A] border border-zinc-800 rounded-2xl p-6 sm:p-7 shadow-2xl shadow-black/50">
            {/* Tabs */}
            <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-black border border-zinc-800 mb-6">
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError('');
                }}
                className={`py-2 rounded-lg text-sm font-semibold transition ${
                  mode === 'login'
                    ? 'bg-amber-500 text-white shadow'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('signup');
                  setError('');
                }}
                className={`py-2 rounded-lg text-sm font-semibold transition ${
                  mode === 'signup'
                    ? 'bg-amber-500 text-white shadow'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                Sign Up
              </button>
            </div>

            <div className="mb-5">
              <h2 className="text-xl font-bold text-white">
                {mode === 'login' ? 'Welcome back, Analyst' : 'Create Security Account'}
              </h2>
              <p className="text-xs text-zinc-400 mt-1">
                {mode === 'login'
                  ? 'Sign in to access the PromptShield AI Security Operations Console.'
                  : 'First time here? Register an account to run scans and review findings.'}
              </p>
            </div>

            {error && (
              <div className="mb-4 p-3 rounded-lg bg-red-500/15 border border-red-500/30 text-xs text-red-300">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === 'signup' && (
                <>
                  <div>
                    <label className="block text-xs font-medium text-zinc-300 mb-1">Full Name</label>
                    <input
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="e.g. Alex Rivera"
                      className="w-full bg-black border border-zinc-700 focus:border-amber-500 outline-none rounded-lg px-3.5 py-2.5 text-sm text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-zinc-300 mb-1">Role</label>
                    <select
                      value={role}
                      onChange={(e) => setRole(e.target.value)}
                      className="w-full bg-black border border-zinc-700 focus:border-amber-500 outline-none rounded-lg px-3.5 py-2.5 text-sm text-white"
                    >
                      <option value="Security Analyst">Security Analyst</option>
                      <option value="AI Red Teamer">AI Red Teamer</option>
                      <option value="MLSecOps Engineer">MLSecOps Engineer</option>
                    </select>
                  </div>
                </>
              )}

              <div>
                <label className="block text-xs font-medium text-zinc-300 mb-1">Username</label>
                <div className="relative">
                  <User className="w-4 h-4 text-zinc-500 absolute left-3.5 top-3" />
                  <input
                    type="text"
                    required
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="Enter username"
                    className="w-full bg-black border border-zinc-700 focus:border-amber-500 outline-none rounded-lg pl-10 pr-3.5 py-2.5 text-sm text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-300 mb-1">Password</label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-zinc-500 absolute left-3.5 top-3" />
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter password"
                    className="w-full bg-black border border-zinc-700 focus:border-amber-500 outline-none rounded-lg pl-10 pr-3.5 py-2.5 text-sm text-white"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 rounded-lg bg-gradient-to-r from-amber-500 to-amber-400 hover:from-amber-400 hover:to-amber-300 text-zinc-950 text-sm font-semibold flex items-center justify-center gap-2 shadow-lg shadow-amber-500/20 transition"
              >
                {loading
                  ? 'Authenticating...'
                  : mode === 'login'
                  ? 'Sign In to Console'
                  : 'Create Account & Enter'}
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>

            {mode === 'login' && (
              <div className="mt-5 pt-4 border-t border-zinc-800 flex items-center justify-between gap-2 text-xs">
                <span className="text-zinc-400">
                  Demo: <code className="text-amber-300">analyst</code> / <code className="text-amber-300">shield2026</code>
                </span>
                <button
                  type="button"
                  onClick={fillDemo}
                  className="px-2.5 py-1 rounded bg-zinc-800 hover:bg-zinc-700 text-amber-300 font-medium border border-zinc-700 transition"
                >
                  Quick Fill
                </button>
              </div>
            )}
          </div>
        </div>
      </main>

      <footer className="relative z-10 max-w-6xl w-full mx-auto px-6 py-4 text-xs text-zinc-500 flex items-center justify-between">
        <span>PromptShield AI · Cybersecurity Domain</span>
        <span>Controlled Sample Testing Environment</span>
      </footer>
    </div>
  );
}
