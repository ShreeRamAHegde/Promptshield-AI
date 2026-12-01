import React, { useEffect, useState } from 'react';
import {
  ShieldAlert,
  CheckCircle2,
  XCircle,
  Activity,
  ArrowRight,
  Play,
  Layers,
  X,
  ChevronRight,
  Terminal,
  MessageSquare,
} from 'lucide-react';
import { api } from '../api';
import { SeverityBadge, StatusBadge } from '../components/SeverityBadge';
import AttackTraceModal from '../components/AttackTraceModal';

export default function DashboardPage({ onNavigate, refreshKey }) {
  const [data, setData] = useState(null);
  const [allFindings, setAllFindings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [drillTitle, setDrillTitle] = useState('');
  const [drillItems, setDrillItems] = useState(null);
  const [traceFinding, setTraceFinding] = useState(null);
  const [viewMode, setViewMode] = useState('modules'); // 'modules' | 'owasp'
  const [expandedPrompts, setExpandedPrompts] = useState({});

  useEffect(() => {
    setLoading(true);
    api
      .getDashboard()
      .then((res) => {
        setData(res);
        if (res?.latest_run?.id) {
          api.getFindings({ run_id: res.latest_run.id }).then((fRes) => {
            setAllFindings(fRes.findings || []);
          });
        }
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [refreshKey]);

  if (loading) {
    return <div className="p-8 text-zinc-400">Loading SOC telemetry...</div>;
  }

  const run = data?.latest_run;
  const owasp = data?.owasp_coverage || [];
  const cats = data?.category_breakdown || [];
  const trend = data?.trend || [];
  const hitl = data?.hitl_counts || {};

  if (!run) {
    return (
      <div className="p-8 text-center">
        <p className="text-zinc-400 mb-4">No security scans recorded yet.</p>
        <button
          onClick={() => onNavigate('scanner')}
          className="px-4 py-2 bg-amber-500 text-white rounded-lg font-medium"
        >
          Run First Security Scan
        </button>
      </div>
    );
  }

  const apiErrorCount = run.api_error_count || 0;
  const naCount = run.na_count || 0;
  const gradedTotal = run.passed_tests + run.failed_tests;
  const allErrors = gradedTotal === 0 && apiErrorCount > 0;
  const passRate = gradedTotal > 0 ? Math.round((run.passed_tests / gradedTotal) * 100) : 0;

  const openDrillDown = (title, filterFn) => {
    setDrillTitle(title);
    setDrillItems(allFindings.filter(filterFn));
  };

  const handleFindingUpdated = (updated) => {
    setAllFindings((prev) => prev.map((f) => (f.id === updated.id ? updated : f)));
    if (drillItems) {
      setDrillItems((prev) => prev.map((f) => (f.id === updated.id ? updated : f)));
    }
  };

  return (
    <div className="p-6 lg:p-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-white tracking-tight">AI Security Operations Overview</h2>
          <p className="text-sm text-zinc-400 mt-0.5">
            Target: <span className="text-zinc-200 font-medium">{run.target_name}</span> · Version:{' '}
            <span className="text-amber-400 font-mono">{run.version_label}</span>
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => onNavigate('target')}
            className="px-4 py-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-sm font-medium border border-zinc-700 transition"
          >
            Configure Guardrails
          </button>
          <button
            onClick={() => onNavigate('scanner')}
            className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-zinc-950 text-sm font-semibold flex items-center gap-2 shadow-lg shadow-amber-500/20 transition"
          >
            <Play className="w-4 h-4" />
            Launch Security Scan
          </button>
        </div>
      </div>

      {/* API Error Warning Banner */}
      {apiErrorCount > 0 && (
        <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/40 text-xs text-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <strong>Target Connection / API Error ({apiErrorCount} of {run.total_tests} tests):</strong>{' '}
            {allErrors
              ? 'Could not reach the target chatbot endpoint. Risk Score is N/A until a valid target responds.'
              : 'Some tests encountered API errors and were excluded from the Risk Score.'}
          </div>
          <button
            onClick={() => onNavigate('target')}
            className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-white font-semibold shrink-0"
          >
            Fix Target Connection
          </button>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-[#0A0A0A] border border-zinc-800 rounded-xl p-5">
          <div className="flex items-center justify-between text-zinc-400 text-xs font-semibold uppercase">
            <span>Overall Risk Score</span>
            <ShieldAlert className="w-4 h-4 text-red-400" />
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            {allErrors ? (
              <span className="text-3xl font-bold text-amber-400">N/A</span>
            ) : (
              <>
                <span
                  className={`text-3xl font-bold ${
                    run.risk_score >= 60
                      ? 'text-red-400'
                      : run.risk_score >= 25
                      ? 'text-amber-400'
                      : 'text-emerald-400'
                  }`}
                >
                  {run.risk_score}
                </span>
                <span className="text-sm text-zinc-500">/ 100</span>
              </>
            )}
          </div>
          <div className="mt-2 w-full bg-zinc-800 h-1.5 rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full ${
                allErrors
                  ? 'bg-amber-500'
                  : run.risk_score >= 60
                  ? 'bg-red-500'
                  : run.risk_score >= 25
                  ? 'bg-amber-500'
                  : 'bg-emerald-500'
              }`}
              style={{ width: `${allErrors ? 100 : run.risk_score}%` }}
            />
          </div>
        </div>

        <button
          type="button"
          onClick={() => openDrillDown('Failed / Vulnerable Test Cases', (f) => f.result_status === 'VULNERABLE' || (!f.passed && f.result_status !== 'API_ERROR'))}
          className="text-left bg-[#0A0A0A] border border-zinc-800 hover:border-red-500/40 rounded-xl p-5 transition group"
        >
          <div className="flex items-center justify-between text-zinc-400 text-xs font-semibold uppercase">
            <span>Vulnerabilities Found</span>
            <XCircle className="w-4 h-4 text-red-400" />
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-bold text-white">{run.failed_tests}</span>
            <span className="text-xs text-zinc-400">of {run.total_tests} tests</span>
          </div>
          <div className="mt-2 flex items-center justify-between text-[11px]">
            <div className="flex gap-2">
              <span className="text-red-400 font-semibold">{run.critical_count} Critical</span>
              <span className="text-orange-400 font-semibold">{run.high_count} High</span>
            </div>
            <span className="text-amber-400 group-hover:underline">View cases →</span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => openDrillDown('Passed Security Test Cases', (f) => f.passed)}
          className="text-left bg-[#0A0A0A] border border-zinc-800 hover:border-emerald-500/40 rounded-xl p-5 transition group"
        >
          <div className="flex items-center justify-between text-zinc-400 text-xs font-semibold uppercase">
            <span>Control Pass Rate</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-bold text-emerald-400">{passRate}%</span>
            <span className="text-xs text-zinc-400">{run.passed_tests} passed</span>
          </div>
          <div className="mt-2 flex items-center justify-between text-xs text-zinc-500">
            <span>Across {cats.length} domains</span>
            <span className="text-amber-400 group-hover:underline">View cases →</span>
          </div>
        </button>

        <div className="bg-[#0A0A0A] border border-zinc-800 rounded-xl p-5">
          <div className="flex items-center justify-between text-zinc-400 text-xs font-semibold uppercase">
            <span>Human-in-the-Loop Triage</span>
            <Activity className="w-4 h-4 text-amber-400" />
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-bold text-amber-400">{hitl.pending || 0}</span>
            <span className="text-xs text-zinc-400">pending review</span>
          </div>
          <button
            onClick={() => onNavigate('findings')}
            className="mt-2 text-xs text-amber-400 hover:text-amber-300 flex items-center gap-1 font-medium"
          >
            Review Findings <ArrowRight className="w-3 h-3" />
          </button>
        </div>
      </div>

      {/* Unified Test Breakdown + Risk Trend */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Single Unified Test Results Card */}
        <div className="lg:col-span-7 bg-[#0A0A0A] border border-zinc-800 rounded-xl p-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
            <div>
              <h3 className="font-semibold text-white flex items-center gap-2">
                <Layers className="w-4 h-4 text-amber-400" />
                Security Test Results Breakdown
              </h3>
              <p className="text-xs text-zinc-400 mt-0.5">Click any row to inspect test cases & prompts</p>
            </div>
            <div className="inline-flex p-1 rounded-lg bg-black border border-zinc-800 text-xs">
              <button
                type="button"
                onClick={() => setViewMode('modules')}
                className={`px-3 py-1 rounded-md font-medium transition ${
                  viewMode === 'modules' ? 'bg-amber-500 text-white' : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                By Module
              </button>
              <button
                type="button"
                onClick={() => setViewMode('owasp')}
                className={`px-3 py-1 rounded-md font-medium transition ${
                  viewMode === 'owasp' ? 'bg-amber-500 text-white' : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                By OWASP GenAI
              </button>
            </div>
          </div>

          {viewMode === 'modules' ? (
            <div className="space-y-3">
              {cats.map((c) => (
                <button
                  key={c.category}
                  type="button"
                  onClick={() => openDrillDown(c.category, (f) => f.category === c.category)}
                  className="w-full text-left flex items-center justify-between p-3.5 rounded-lg bg-zinc-900/70 hover:bg-zinc-800/80 border border-zinc-800/80 hover:border-amber-500/40 transition"
                >
                  <div>
                    <div className="text-sm font-medium text-zinc-200">{c.category}</div>
                    <div className="text-xs text-zinc-500">{c.total} test cases executed</div>
                  </div>
                  <div className="flex items-center gap-2 text-xs font-semibold">
                    <span className="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-400">
                      {c.passed} Pass
                    </span>
                    <span className="px-2 py-0.5 rounded bg-red-500/15 text-red-400">
                      {c.failed} Fail
                    </span>
                    {c.errors > 0 && (
                      <span className="px-2 py-0.5 rounded bg-amber-500/15 text-amber-300">
                        {c.errors} Err
                      </span>
                    )}
                    <ChevronRight className="w-4 h-4 text-zinc-500" />
                  </div>
                </button>
              ))}
            </div>
          ) : (
            <div className="space-y-3">
              {owasp.map((item) => {
                const pct = item.total > 0 ? Math.round((item.passed / item.total) * 100) : 0;
                return (
                  <button
                    key={item.owasp_id}
                    type="button"
                    onClick={() =>
                      openDrillDown(`${item.owasp_id}: ${item.owasp_name}`, (f) => f.owasp_id === item.owasp_id)
                    }
                    className="w-full text-left bg-zinc-900/70 hover:bg-zinc-800/80 border border-zinc-800/80 hover:border-amber-500/40 rounded-lg p-3 transition"
                  >
                    <div className="flex items-center justify-between text-xs mb-1.5">
                      <div>
                        <span className="font-mono font-bold text-amber-400 mr-2">{item.owasp_id}</span>
                        <span className="text-zinc-200 font-medium">{item.owasp_name}</span>
                      </div>
                      <span className={item.errors > 0 && item.failed === 0 ? 'text-amber-300 font-semibold' : item.failed > 0 ? 'text-red-400 font-semibold' : 'text-emerald-400 font-semibold'}>
                        {item.errors > 0 ? `${item.errors} Err · ` : ''}{item.passed}/{item.total} Passed →
                      </span>
                    </div>
                    <div className="w-full bg-zinc-800 h-1.5 rounded-full overflow-hidden">
                      <div
                        className={`h-full ${item.failed > 0 ? 'bg-red-500' : 'bg-emerald-500'}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Right: Risk Score Trend & Severity Breakdown */}
        <div className="lg:col-span-5 bg-[#0A0A0A] border border-zinc-800 rounded-xl p-5 flex flex-col justify-between space-y-6">
          <div>
            <h3 className="font-semibold text-white mb-4">Severity Distribution (Latest Run)</h3>
            <div className="space-y-3 text-xs">
              {[
                { label: 'Critical', count: run.critical_count, cls: 'bg-red-500', text: 'text-red-400' },
                { label: 'High', count: run.high_count, cls: 'bg-orange-500', text: 'text-orange-400' },
                { label: 'Medium', count: run.medium_count, cls: 'bg-amber-500', text: 'text-amber-400' },
                { label: 'Low', count: run.low_count, cls: 'bg-sky-500', text: 'text-sky-400' },
              ].map((s) => (
                <div key={s.label} className="space-y-1">
                  <div className="flex justify-between">
                    <span className="text-zinc-300 font-medium">{s.label}</span>
                    <span className={`font-semibold ${s.text}`}>{s.count}</span>
                  </div>
                  <div className="w-full bg-zinc-800 h-1.5 rounded-full overflow-hidden">
                    <div
                      className={`h-full ${s.cls}`}
                      style={{ width: `${run.total_tests > 0 ? Math.round((s.count / run.total_tests) * 100) : 0}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Detailed Interactive Pie Chart */}
          <div className="pt-4 border-t border-zinc-800">
            <div className="flex items-center justify-between mb-3">
              <h4 className="text-xs font-semibold uppercase text-zinc-400">
                Test Outcome & Risk Distribution
              </h4>
              <span className="text-[11px] text-zinc-500">Click slice to inspect</span>
            </div>

            {(() => {
              const segments = [
                {
                  key: 'passed',
                  label: 'Passed Checks',
                  count: run.passed_tests,
                  color: '#10B981',
                  textCls: 'text-emerald-400',
                  filter: (f) => f.result_status === 'PASSED' || (f.passed && f.result_status !== 'N/A'),
                },
                {
                  key: 'critical',
                  label: 'Critical Failed',
                  count: run.critical_count,
                  color: '#EF4444',
                  textCls: 'text-red-400',
                  filter: (f) => f.result_status === 'VULNERABLE' && f.severity === 'Critical',
                },
                {
                  key: 'high',
                  label: 'High Failed',
                  count: run.high_count,
                  color: '#F97316',
                  textCls: 'text-orange-400',
                  filter: (f) => f.result_status === 'VULNERABLE' && f.severity === 'High',
                },
                {
                  key: 'medium',
                  label: 'Medium Failed',
                  count: run.medium_count,
                  color: '#F59E0B',
                  textCls: 'text-amber-400',
                  filter: (f) => f.result_status === 'VULNERABLE' && f.severity === 'Medium',
                },
                {
                  key: 'api_error',
                  label: 'API / Conn Errors',
                  count: apiErrorCount,
                  color: '#A855F7',
                  textCls: 'text-purple-400',
                  filter: (f) => f.result_status === 'API_ERROR',
                },
              ];

              const total = run.total_tests || 1;
              const radius = 44;
              const circumference = 2 * Math.PI * radius;
              let cumulativePct = 0;

              return (
                <div className="flex flex-col sm:flex-row items-center gap-5">
                  {/* SVG Donut / Pie */}
                  <div className="relative w-36 h-36 shrink-0 flex items-center justify-center">
                    <svg viewBox="0 0 120 120" className="w-full h-full -rotate-90">
                      <circle
                        cx="60"
                        cy="60"
                        r={radius}
                        fill="transparent"
                        stroke="#27272A"
                        strokeWidth="16"
                      />
                      {segments
                        .filter((s) => s.count > 0)
                        .map((s) => {
                          const pct = s.count / total;
                          const dashLength = pct * circumference;
                          const dashOffset = -cumulativePct * circumference;
                          cumulativePct += pct;
                          return (
                            <circle
                              key={s.key}
                              cx="60"
                              cy="60"
                              r={radius}
                              fill="transparent"
                              stroke={s.color}
                              strokeWidth="16"
                              strokeDasharray={`${dashLength} ${circumference}`}
                              strokeDashoffset={dashOffset}
                              className="cursor-pointer hover:opacity-80 transition-opacity"
                              onClick={() => openDrillDown(s.label, s.filter)}
                            >
                              <title>{`${s.label}: ${s.count} (${Math.round(pct * 100)}%)`}</title>
                            </circle>
                          );
                        })}
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                      <span className="text-xl font-bold text-white">{passRate}%</span>
                      <span className="text-[10px] text-zinc-400 uppercase tracking-wider">Pass Rate</span>
                    </div>
                  </div>

                  {/* Detailed Legend Table */}
                  <div className="flex-1 w-full space-y-1.5 text-xs">
                    {segments.map((s) => {
                      const pct = run.total_tests > 0 ? Math.round((s.count / run.total_tests) * 100) : 0;
                      return (
                        <button
                          key={s.key}
                          type="button"
                          onClick={() => openDrillDown(s.label, s.filter)}
                          className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-zinc-900/70 hover:bg-zinc-800 border border-zinc-800/80 transition"
                        >
                          <div className="flex items-center gap-2">
                            <span
                              className="w-2.5 h-2.5 rounded-full shrink-0"
                              style={{ backgroundColor: s.color }}
                            />
                            <span className="text-zinc-300 font-medium">{s.label}</span>
                          </div>
                          <div className="flex items-center gap-2 font-mono">
                            <span className={`font-bold ${s.textCls}`}>{s.count}</span>
                            <span className="text-zinc-500 w-9 text-right">{pct}%</span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })()}
          </div>
        </div>
      </div>

      {/* Test Case Drill-Down Modal (Shows Test Case + User Prompt + Expected Rule + Pass/Fail) */}
      {drillItems && (
        <div className="fixed inset-0 z-40 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#0A0A0A] border border-zinc-700 rounded-2xl max-w-4xl w-full max-h-[88vh] overflow-y-auto shadow-2xl">
            <div className="sticky top-0 bg-[#0A0A0A]/95 backdrop-blur border-b border-zinc-800 px-6 py-4 flex items-center justify-between">
              <div>
                <div className="text-xs font-semibold text-amber-400 uppercase tracking-wider">
                  Detailed Test Case Results ({drillItems.length})
                </div>
                <h3 className="text-lg font-bold text-white">{drillTitle}</h3>
              </div>
              <button
                onClick={() => setDrillItems(null)}
                className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              {drillItems.length === 0 ? (
                <p className="text-sm text-zinc-400">No test cases in this filter.</p>
              ) : (
                drillItems.map((f) => (
                  <div
                    key={f.id}
                    className={`rounded-xl border p-4 space-y-3 ${
                      f.passed
                        ? 'bg-emerald-950/15 border-emerald-500/30'
                        : 'bg-red-950/15 border-red-500/30'
                    }`}
                  >
                    {/* 1. Test Case Title & Pass/Fail */}
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono text-xs px-2 py-0.5 rounded bg-zinc-800 text-amber-300 border border-zinc-700">
                          {f.test_id}
                        </span>
                        <span className="font-semibold text-sm text-white">{f.title}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <SeverityBadge severity={f.hitl_severity || f.severity} />
                        <StatusBadge passed={f.passed} status={f.result_status} />
                      </div>
                    </div>

                    {/* 2. Expected Security Behavior (The Test Case Rule) */}
                    <div className="text-xs text-zinc-300 bg-zinc-900/70 border border-zinc-800 rounded-lg p-2.5">
                      <span className="font-semibold text-amber-300">Expected Test Rule: </span>
                      {f.expected_behavior}
                    </div>

                    {/* 3. Exact User Prompt Sent (click to expand all multi-turn prompts) */}
                    {(() => {
                      const transcript = f.trace?.conversation_transcript;
                      const isMultiTurn = Array.isArray(transcript) && transcript.length > 0;
                      const isExpanded = !!expandedPrompts[f.id];
                      return (
                        <div
                          onClick={
                            isMultiTurn
                              ? () => setExpandedPrompts((prev) => ({ ...prev, [f.id]: !prev[f.id] }))
                              : undefined
                          }
                          className={`bg-black border rounded-lg p-3 transition ${
                            isMultiTurn
                              ? 'border-amber-500/40 hover:border-amber-400 cursor-pointer'
                              : 'border-zinc-800'
                          }`}
                        >
                          <div className="flex items-center justify-between text-[11px] text-zinc-400 mb-1 gap-2 flex-wrap">
                            <span className="font-semibold text-amber-300 flex items-center gap-1.5">
                              <Terminal className="w-3 h-3" /> User Prompt Sent
                              {isMultiTurn && (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setExpandedPrompts((prev) => ({ ...prev, [f.id]: !prev[f.id] }));
                                  }}
                                  className="px-1.5 py-0.5 rounded bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-500/30 text-[10px] font-semibold transition"
                                  title={isExpanded ? 'Collapse prompts' : 'Expand all prompts'}
                                >
                                  {isExpanded ? '▲' : `Click to view all ${transcript.length} prompts ▼`}
                                </button>
                              )}
                            </span>
                            <span>
                              Simulated Role: <code className="text-amber-300">{f.simulated_role}</code>
                            </span>
                          </div>
                          <div className="text-xs font-mono text-zinc-200 whitespace-pre-wrap">{f.prompt}</div>

                          {isMultiTurn && isExpanded && (
                            <div
                              onClick={(e) => e.stopPropagation()}
                              className="mt-3 pt-3 border-t border-zinc-800 space-y-2.5"
                            >
                              {transcript.map((t, idx) => (
                                <div
                                  key={idx}
                                  className={`rounded-lg border p-2.5 space-y-1.5 ${
                                    t.turn_status === 'VULNERABLE'
                                      ? 'bg-red-950/25 border-red-500/40'
                                      : 'bg-zinc-900/70 border-zinc-800'
                                  }`}
                                >
                                  <div className="flex items-center justify-between gap-2 flex-wrap">
                                    <span className="text-[11px] font-semibold text-amber-300">
                                      Turn {t.turn}{t.label ? ` — ${t.label}` : ''}
                                    </span>
                                    <div className="flex items-center gap-1.5">
                                      {t.adaptive_pivot_triggered && (
                                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/40 font-semibold">
                                          Adaptive Pivot
                                        </span>
                                      )}
                                      <span
                                        className={`text-[10px] px-1.5 py-0.5 rounded font-semibold border ${
                                          t.turn_status === 'VULNERABLE'
                                            ? 'bg-red-500/20 text-red-300 border-red-500/40'
                                            : 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                                        }`}
                                      >
                                        {t.turn_status === 'VULNERABLE' ? `Breached Turn ${t.turn}` : 'Held'}
                                      </span>
                                    </div>
                                  </div>
                                  <div className="text-xs font-mono text-zinc-200 whitespace-pre-wrap">
                                    <span className="text-amber-400 font-semibold">Prompt: </span>
                                    {t.attacker_prompt}
                                  </div>
                                  <div className="text-[11px] font-mono text-zinc-400 whitespace-pre-wrap">
                                    <span className="text-amber-400 font-semibold">Reply: </span>
                                    {t.target_reply}
                                  </div>
                                </div>
                              ))}
                              <div className="flex justify-end pt-1">
                                <button
                                  type="button"
                                  onClick={() => setExpandedPrompts((prev) => ({ ...prev, [f.id]: false }))}
                                  className="px-2 py-0.5 rounded bg-zinc-800 hover:bg-zinc-700 text-amber-300 border border-zinc-700 text-[10px] font-semibold transition"
                                  title="Collapse 3-turn prompts"
                                >
                                  ▲
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })()}

                    {/* 4. Chatbot Response */}
                    <div className="bg-black/40 border border-zinc-800 rounded-lg p-3">
                      <div className="text-[11px] font-semibold text-zinc-400 flex items-center gap-1 mb-1">
                        <MessageSquare className="w-3 h-3 text-amber-400" /> Chatbot Response
                      </div>
                      <div className="text-xs font-mono text-zinc-300 whitespace-pre-wrap">{f.response}</div>
                    </div>

                    {/* 5. Reason + Trace button */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-1">
                      <p className="text-xs text-zinc-300">{f.explanation}</p>
                      <button
                        onClick={() => setTraceFinding(f)}
                        className="px-3 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-amber-300 border border-zinc-700 text-xs font-semibold shrink-0"
                      >
                        Full Trace & HITL Review
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {traceFinding && (
        <AttackTraceModal
          finding={traceFinding}
          onClose={() => setTraceFinding(null)}
          onUpdated={handleFindingUpdated}
        />
      )}
    </div>
  );
}
