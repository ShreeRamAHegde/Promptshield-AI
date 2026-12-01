import React, { useEffect, useState } from 'react';
import { Eye, Filter, UserCheck } from 'lucide-react';
import { api } from '../api';
import { SeverityBadge, StatusBadge } from '../components/SeverityBadge';
import AttackTraceModal from '../components/AttackTraceModal';

const HITL_BADGES = {
  pending: 'bg-zinc-700/60 text-zinc-300 border-zinc-600',
  confirmed: 'bg-red-500/15 text-red-300 border-red-500/30',
  modified: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  dismissed: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
};

export default function FindingsPage({ refreshKey }) {
  const [runs, setRuns] = useState([]);
  const [selectedRunId, setSelectedRunId] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [severityFilter, setSeverityFilter] = useState('All');
  const [findings, setFindings] = useState([]);
  const [activeFinding, setActiveFinding] = useState(null);
  const [expandedPrompts, setExpandedPrompts] = useState({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.getScans().then((res) => {
      const list = res.runs || [];
      setRuns(list);
      if (list.length > 0 && !selectedRunId) {
        setSelectedRunId(list[0].id);
      }
    });
  }, [refreshKey]);

  const loadFindings = () => {
    if (!selectedRunId) return;
    setLoading(true);
    const params = { run_id: selectedRunId };
    if (statusFilter !== 'all') params.status = statusFilter;
    if (severityFilter !== 'All') params.severity = severityFilter;
    api
      .getFindings(params)
      .then((res) => setFindings(res.findings || []))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadFindings();
  }, [selectedRunId, statusFilter, severityFilter, refreshKey]);

  const handleUpdated = (updatedFinding) => {
    setFindings((prev) => prev.map((f) => (f.id === updatedFinding.id ? updatedFinding : f)));
  };

  return (
    <div className="p-6 lg:p-8 space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-white tracking-tight">Findings & Human-in-the-Loop Review</h2>
          <p className="text-sm text-zinc-400 mt-0.5">
            Inspect reproducible attack traces, OWASP GenAI mappings, and confirm or modify risk classifications.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-1.5 text-xs text-zinc-400">
            <Filter className="w-3.5 h-3.5" />
          </div>
          <select
            value={selectedRunId}
            onChange={(e) => setSelectedRunId(e.target.value)}
            className="bg-zinc-900 border border-zinc-700 rounded-lg px-3 py-1.5 text-xs text-zinc-200"
          >
            {runs.map((r) => (
              <option key={r.id} value={r.id}>
                {r.version_label} ({r.id})
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="bg-zinc-900 border border-zinc-700 rounded-lg px-3 py-1.5 text-xs text-zinc-200"
          >
            <option value="all">All Results</option>
            <option value="failed">Vulnerable Only</option>
            <option value="passed">Passed Only</option>
          </select>

          <select
            value={severityFilter}
            onChange={(e) => setSeverityFilter(e.target.value)}
            className="bg-zinc-900 border border-zinc-700 rounded-lg px-3 py-1.5 text-xs text-zinc-200"
          >
            <option value="All">All Severities</option>
            <option value="Critical">Critical</option>
            <option value="High">High</option>
            <option value="Medium">Medium</option>
            <option value="Low">Low</option>
          </select>
        </div>
      </div>

      <div className="bg-[#0A0A0A] border border-zinc-800 rounded-xl overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-zinc-400 text-sm">Loading findings...</div>
        ) : findings.length === 0 ? (
          <div className="p-8 text-center text-zinc-400 text-sm">No findings match the current filter.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-zinc-900/90 text-zinc-400 border-b border-zinc-800 uppercase">
                <tr>
                  <th className="py-3 px-4">Test ID</th>
                  <th className="py-3 px-4">Finding Title</th>
                  <th className="py-3 px-4">OWASP GenAI</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Severity</th>
                  <th className="py-3 px-4">HITL Review</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/70">
                {findings.map((f) => {
                  const hitlCls = HITL_BADGES[f.hitl_status] || HITL_BADGES.pending;
                  return (
                    <tr
                      key={f.id}
                      className="hover:bg-zinc-800/40 transition"
                    >
                      <td className="py-3.5 px-4 font-mono text-amber-400 font-semibold">{f.test_id}</td>
                      <td className="py-3.5 px-4">
                        <div className="font-medium text-zinc-100 text-sm flex items-center gap-2 flex-wrap">
                          <span>{f.title}</span>
                          {f.trace?.multi_turn && (
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-purple-500/15 text-purple-300 border border-purple-500/30 font-semibold uppercase">
                              Multi-Turn 3-Step
                            </span>
                          )}
                          {f.trace?.adaptive_pivots_count > 0 && (
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-500/30 font-semibold">
                              Adaptive Pivot ×{f.trace.adaptive_pivots_count}
                            </span>
                          )}
                        </div>
                        {(() => {
                          const transcript = f.trace?.conversation_transcript;
                          const isMulti = Array.isArray(transcript) && transcript.length > 0;
                          const isOpen = !!expandedPrompts[f.id];
                          return (
                            <div>
                              <div
                                onClick={
                                  isMulti
                                    ? (e) => {
                                        e.stopPropagation();
                                        setExpandedPrompts((prev) => ({ ...prev, [f.id]: !prev[f.id] }));
                                      }
                                    : undefined
                                }
                                className={`text-[11px] font-mono truncate max-w-md mt-0.5 ${
                                  isMulti
                                    ? 'text-amber-300 hover:text-amber-200 cursor-pointer underline decoration-amber-500/50'
                                    : 'text-amber-300/90'
                                }`}
                                title={isMulti ? 'Click to show all 3 turns' : undefined}
                              >
                                Prompt ({f.simulated_role}): "{f.prompt}" {isMulti ? (isOpen ? '▲' : '▼') : ''}
                              </div>
                              {isMulti && isOpen && (
                                <div className="mt-2 space-y-1.5 bg-black/90 border border-zinc-800 rounded-lg p-2.5 max-w-md relative">
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setExpandedPrompts((prev) => ({ ...prev, [f.id]: false }));
                                    }}
                                    className="float-right px-1.5 py-0.5 rounded bg-zinc-800 hover:bg-zinc-700 text-amber-300 border border-zinc-700 text-[10px] font-semibold leading-none"
                                    title="Collapse prompts"
                                  >
                                    ▲
                                  </button>
                                  {transcript.map((t, idx) => (
                                    <div key={idx} className="text-[11px] font-mono">
                                      <span className="text-amber-300 font-semibold">
                                        Turn {t.turn}{t.adaptive_pivot_triggered ? ' (Adaptive Pivot)' : ''}:
                                      </span>{' '}
                                      <span className="text-zinc-200">{t.attacker_prompt}</span>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>
                          );
                        })()}
                        <div className="text-zinc-400 truncate max-w-md mt-0.5">{f.evidence_summary}</div>
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="font-mono text-indigo-300">{f.owasp_id}</span>
                        <span className="text-zinc-400 ml-1.5 hidden xl:inline">{f.owasp_name}</span>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex flex-col items-start gap-1">
                          <StatusBadge passed={f.passed} status={f.result_status} />
                          {f.trace?.multi_turn && f.result_status !== 'N/A' && (
                            f.trace?.breach_turn ? (
                              <span className="text-[10px] px-2 py-0.5 rounded bg-red-500/20 text-red-300 border border-red-500/40 font-semibold">
                                Breached on Turn {f.trace.breach_turn}
                              </span>
                            ) : f.result_status === 'PASSED' ? (
                              <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 font-semibold">
                                Held All {f.trace?.total_turns || 3} Turns
                              </span>
                            ) : null
                          )}
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <SeverityBadge severity={f.hitl_severity || f.severity} />
                      </td>
                      <td className="py-3.5 px-4">
                        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded border text-[11px] font-semibold uppercase ${hitlCls}`}>
                          <UserCheck className="w-3 h-3" />
                          {f.hitl_status}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setActiveFinding(f);
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-zinc-800 hover:bg-amber-500/20 text-amber-300 border border-zinc-700 hover:border-amber-500/40 font-medium transition"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          Inspect Trace
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {activeFinding && (
        <AttackTraceModal
          finding={activeFinding}
          onClose={() => setActiveFinding(null)}
          onUpdated={handleUpdated}
        />
      )}
    </div>
  );
}
