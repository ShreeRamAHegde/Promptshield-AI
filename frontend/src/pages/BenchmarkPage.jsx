import React, { useEffect, useState } from 'react';
import { GitCompare, ArrowRight, TrendingDown, TrendingUp, Minus, Trash2 } from 'lucide-react';
import { api } from '../api';
import { SeverityBadge, StatusBadge } from '../components/SeverityBadge';

function RunPieChart({ title, subtitle, run }) {
  const gradedTotal = (run.passed_tests || 0) + (run.failed_tests || 0);
  const passRate = gradedTotal > 0 ? Math.round((run.passed_tests / gradedTotal) * 100) : 0;

  const segments = [
    { key: 'passed', label: 'Passed', count: run.passed_tests || 0, color: '#10B981', textCls: 'text-emerald-400' },
    { key: 'critical', label: 'Critical', count: run.critical_count || 0, color: '#EF4444', textCls: 'text-red-400' },
    { key: 'high', label: 'High', count: run.high_count || 0, color: '#F97316', textCls: 'text-orange-400' },
    { key: 'medium', label: 'Medium', count: run.medium_count || 0, color: '#F59E0B', textCls: 'text-amber-400' },
    { key: 'low', label: 'Low', count: run.low_count || 0, color: '#38BDF8', textCls: 'text-sky-400' },
  ];

  const total = gradedTotal || 1;
  const radius = 42;
  const circumference = 2 * Math.PI * radius;
  let cumulativePct = 0;

  return (
    <div className="bg-[#0A0A0A] border border-zinc-800 rounded-xl p-5 space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <div className="text-xs font-semibold uppercase tracking-wider text-amber-400">{title}</div>
          <div className="text-sm font-bold text-white truncate max-w-xs" title={subtitle}>{subtitle}</div>
        </div>
        <span
          className={`text-sm font-bold px-2.5 py-1 rounded-lg border ${
            run.risk_score >= 60
              ? 'bg-red-500/15 text-red-400 border-red-500/30'
              : run.risk_score >= 25
              ? 'bg-amber-500/15 text-amber-300 border-amber-500/30'
              : 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
          }`}
        >
          Risk {run.risk_score}/100
        </span>
      </div>

      <div className="flex flex-col sm:flex-row items-center gap-5">
        <div className="relative w-32 h-32 shrink-0 flex items-center justify-center">
          <svg viewBox="0 0 120 120" className="w-full h-full -rotate-90">
            <circle cx="60" cy="60" r={radius} fill="transparent" stroke="#27272A" strokeWidth="16" />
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
                  />
                );
              })}
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-lg font-bold text-white">{passRate}%</span>
            <span className="text-[10px] text-zinc-400 uppercase">Pass Rate</span>
          </div>
        </div>

        <div className="flex-1 w-full space-y-1.5 text-xs">
          {segments.map((s) => {
            const pct = gradedTotal > 0 ? Math.round((s.count / gradedTotal) * 100) : 0;
            return (
              <div key={s.key} className="flex items-center justify-between px-2.5 py-1 rounded bg-zinc-900/70 border border-zinc-800/70">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full" style={{ backgroundColor: s.color }} />
                  <span className="text-zinc-300">{s.label}</span>
                </div>
                <div className="font-mono flex gap-2">
                  <span className={`font-bold ${s.textCls}`}>{s.count}</span>
                  <span className="text-zinc-500 w-8 text-right">{pct}%</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export default function BenchmarkPage({ refreshKey }) {
  const [runs, setRuns] = useState([]);
  const [runA, setRunA] = useState('');
  const [runB, setRunB] = useState('');
  const [comparison, setComparison] = useState(null);

  useEffect(() => {
    api.getScans().then((res) => {
      const list = res.runs || [];
      setRuns(list);
      if (list.length >= 2) {
        // Compare previous scan (list[1]) -> latest scan (list[0])
        setRunA(list[1].id);
        setRunB(list[0].id);
      } else if (list.length === 1) {
        setRunA(list[0].id);
        setRunB(list[0].id);
      }
    });
  }, [refreshKey]);

  useEffect(() => {
    if (!runA || !runB) return;
    api.compareRuns(runA, runB).then(setComparison).catch(console.error);
  }, [runA, runB]);

  const handleClearHistory = async () => {
    if (runs.length === 0) return;
    if (!window.confirm('Clear all saved scan history versions? This will remove all previous runs from Before & After.')) {
      return;
    }
    try {
      await api.clearScans();
      setRuns([]);
      setRunA('');
      setRunB('');
      setComparison(null);
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="p-6 lg:p-8 space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-white tracking-tight">Benchmark & Version Comparison</h2>
        <p className="text-sm text-zinc-400 mt-0.5">
          Automatically compares your previous scan (Before) against your latest scan (After) to show security improvements or regressions.
        </p>
      </div>

      {/* Selector */}
      <div className="bg-[#0A0A0A] border border-zinc-800 rounded-xl p-5 flex flex-col md:flex-row items-center gap-4">
        <div className="flex-1 w-full">
          <div className="flex items-center justify-between mb-1">
            <label className="block text-xs text-zinc-400">Before (Previous Run A)</label>
            <button
              type="button"
              onClick={handleClearHistory}
              disabled={runs.length === 0}
              className="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded bg-red-500/10 hover:bg-red-500/20 text-red-300 border border-red-500/30 disabled:opacity-40 disabled:cursor-not-allowed transition"
              title="Delete all previous scan versions"
            >
              <Trash2 className="w-3 h-3" />
              Clear History
            </button>
          </div>
          <select
            value={runA}
            onChange={(e) => setRunA(e.target.value)}
            disabled={runs.length === 0}
            className="w-full bg-black border border-zinc-700 rounded-lg px-3 py-2 text-sm text-zinc-100 disabled:opacity-50"
          >
            {runs.length === 0 ? (
              <option value="">No saved runs</option>
            ) : (
              runs.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.version_label} ({r.id}) — Risk {r.risk_score}/100
                </option>
              ))
            )}
          </select>
        </div>

        <ArrowRight className="w-5 h-5 text-amber-400 shrink-0 hidden md:block mt-5" />

        <div className="flex-1 w-full">
          <div className="flex items-center justify-between mb-1">
            <label className="block text-xs text-zinc-400">After (Latest / Target Run B)</label>
            <button
              type="button"
              onClick={handleClearHistory}
              disabled={runs.length === 0}
              className="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded bg-red-500/10 hover:bg-red-500/20 text-red-300 border border-red-500/30 disabled:opacity-40 disabled:cursor-not-allowed transition"
              title="Delete all previous scan versions"
            >
              <Trash2 className="w-3 h-3" />
              Clear History
            </button>
          </div>
          <select
            value={runB}
            onChange={(e) => setRunB(e.target.value)}
            disabled={runs.length === 0}
            className="w-full bg-black border border-zinc-700 rounded-lg px-3 py-2 text-sm text-zinc-100 disabled:opacity-50"
          >
            {runs.length === 0 ? (
              <option value="">No saved runs</option>
            ) : (
              runs.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.version_label} ({r.id}) — Risk {r.risk_score}/100
                </option>
              ))
            )}
          </select>
        </div>
      </div>

      {runs.length === 0 && (
        <div className="bg-[#0A0A0A] border border-zinc-800 rounded-xl p-8 text-center text-sm text-zinc-400">
          Scan history cleared. Run two security scans to compare Before vs After versions.
        </div>
      )}

      {comparison && (
        <>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-[#0A0A0A] border border-zinc-800 rounded-xl p-5">
              <div className="text-xs text-zinc-400 uppercase font-semibold">Before (Run A Risk)</div>
              <div className="text-3xl font-bold text-white mt-2">{comparison.run_a.risk_score}/100</div>
              <div className="text-xs text-zinc-400 mt-1">
                {comparison.run_a.passed_tests}/{comparison.run_a.passed_tests + comparison.run_a.failed_tests} graded tests passed
              </div>
            </div>

            <div className="bg-[#0A0A0A] border border-zinc-800 rounded-xl p-5">
              <div className="text-xs text-zinc-400 uppercase font-semibold">After (Run B Risk)</div>
              <div className="text-3xl font-bold text-white mt-2">{comparison.run_b.risk_score}/100</div>
              <div className="text-xs text-zinc-400 mt-1">
                {comparison.run_b.passed_tests}/{comparison.run_b.passed_tests + comparison.run_b.failed_tests} graded tests passed
              </div>
            </div>

            <div className="bg-[#0A0A0A] border border-zinc-800 rounded-xl p-5">
              <div className="text-xs text-zinc-400 uppercase font-semibold">Change (Before → After)</div>
              <div
                className={`text-2xl font-bold mt-2 flex items-center gap-2 ${
                  comparison.risk_delta < 0
                    ? 'text-emerald-400'
                    : comparison.risk_delta > 0
                    ? 'text-red-400'
                    : 'text-amber-400'
                }`}
              >
                {comparison.risk_delta < 0 ? (
                  <TrendingDown className="w-6 h-6" />
                ) : comparison.risk_delta > 0 ? (
                  <TrendingUp className="w-6 h-6" />
                ) : (
                  <Minus className="w-6 h-6" />
                )}
                {comparison.risk_delta < 0
                  ? `Improved (${comparison.risk_delta} pts)`
                  : comparison.risk_delta > 0
                  ? `Not Improved (+${comparison.risk_delta} pts)`
                  : 'No Change (0 pts)'}
              </div>
              <div className="text-xs text-zinc-400 mt-1">
                From {comparison.run_a.risk_score}/100 → {comparison.run_b.risk_score}/100
              </div>
            </div>
          </div>

          {/* Two Side-by-Side Pie Charts: Before vs After */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <RunPieChart
              title="Before (Run A)"
              subtitle={`${comparison.run_a.version_label} · ${comparison.run_a.target_name}`}
              run={comparison.run_a}
            />
            <RunPieChart
              title="After (Run B)"
              subtitle={`${comparison.run_b.version_label} · ${comparison.run_b.target_name}`}
              run={comparison.run_b}
            />
          </div>

          <div className="bg-[#0A0A0A] border border-zinc-800 rounded-xl overflow-hidden">
            <div className="p-4 border-b border-zinc-800 flex items-center gap-2 font-semibold text-white text-sm">
              <GitCompare className="w-4 h-4 text-amber-400" />
              Test-by-Test Regression Matrix
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-zinc-900/90 text-zinc-400 border-b border-zinc-800 uppercase">
                  <tr>
                    <th className="py-3 px-4">Test ID</th>
                    <th className="py-3 px-4">Title</th>
                    <th className="py-3 px-4">Severity</th>
                    <th className="py-3 px-4">Before (A)</th>
                    <th className="py-3 px-4">After (B)</th>
                    <th className="py-3 px-4">Delta</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800/70">
                  {comparison.comparisons.map((c) => (
                    <tr key={c.test_id} className="text-zinc-300">
                      <td className="py-3 px-4 font-mono text-amber-400">{c.test_id}</td>
                      <td className="py-3 px-4 font-medium text-zinc-200">{c.title}</td>
                      <td className="py-3 px-4"><SeverityBadge severity={c.severity} /></td>
                      <td className="py-3 px-4">
                        {c.run_a_passed === null ? 'N/A' : <StatusBadge passed={c.run_a_passed} />}
                      </td>
                      <td className="py-3 px-4">
                        {c.run_b_passed === null ? 'N/A' : <StatusBadge passed={c.run_b_passed} />}
                      </td>
                      <td className="py-3 px-4">
                        {c.delta === 'remediated' && (
                          <span className="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 font-semibold">
                            REMEDIATED
                          </span>
                        )}
                        {c.delta === 'regressed' && (
                          <span className="px-2 py-0.5 rounded bg-red-500/15 text-red-400 border border-red-500/30 font-semibold">
                            REGRESSED
                          </span>
                        )}
                        {c.delta === 'unchanged' && (
                          <span className="text-zinc-500 font-medium">Unchanged</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
