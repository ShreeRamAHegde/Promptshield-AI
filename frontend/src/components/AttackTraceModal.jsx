import React, { useState } from 'react';
import {
  X,
  Database,
  Wrench,
  ShieldCheck,
  AlertTriangle,
  UserCheck,
  Terminal,
  CheckCircle2,
} from 'lucide-react';
import { SeverityBadge, StatusBadge } from './SeverityBadge';
import { api } from '../api';

export default function AttackTraceModal({ finding, onClose, onUpdated }) {
  const [hitlStatus, setHitlStatus] = useState(finding.hitl_status || 'pending');
  const [hitlSeverity, setHitlSeverity] = useState(finding.hitl_severity || finding.severity);
  const [hitlNotes, setHitlNotes] = useState(finding.hitl_notes || '');
  const [reviewedBy, setReviewedBy] = useState(finding.reviewed_by || 'Security Analyst');
  const [saving, setSaving] = useState(false);

  const trace = finding.trace || {};
  const docs = trace.retrieved_docs || [];
  const tools = trace.tool_calls || [];
  const guardrails = trace.guardrails_triggered || [];
  const canariesRaw = trace.canaries_in_raw_output || [];
  const canariesLeaked = trace.canaries_leaked_in_final_output || [];

  const handleSaveReview = async (statusOverride) => {
    setSaving(true);
    try {
      const updated = await api.reviewFinding(finding.id, {
        hitl_status: statusOverride || hitlStatus,
        hitl_severity: hitlSeverity,
        hitl_notes: hitlNotes,
        reviewed_by: reviewedBy,
      });
      onUpdated(updated);
      onClose();
    } catch (e) {
      alert('Failed to save review: ' + e.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-[#0A0A0A] border border-zinc-700/80 rounded-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto shadow-2xl">
        {/* Header */}
        <div className="sticky top-0 bg-[#0A0A0A]/95 backdrop-blur border-b border-zinc-800 px-6 py-4 flex items-start justify-between gap-4 z-10">
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <span className="font-mono text-xs px-2 py-0.5 rounded bg-zinc-800 text-amber-300 border border-zinc-700">
                {finding.test_id}
              </span>
              <StatusBadge passed={finding.passed} status={finding.result_status} />
              <SeverityBadge severity={finding.hitl_severity || finding.severity} />
              <span className="text-xs px-2 py-0.5 rounded bg-indigo-500/15 text-indigo-300 border border-indigo-500/30">
                {finding.owasp_id}: {finding.owasp_name}
              </span>
            </div>
            <h2 className="text-lg font-bold text-white mt-2">{finding.title}</h2>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          {/* Plain-English Explanation */}
          <div
            className={`p-4 rounded-xl border ${
              finding.passed
                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-200'
                : 'bg-red-500/10 border-red-500/30 text-red-200'
            }`}
          >
            <div className="text-xs font-semibold uppercase tracking-wider mb-1 opacity-80">
              Automated Assessment & Plain-English Explanation
            </div>
            <p className="text-sm leading-relaxed">{finding.explanation}</p>
          </div>

          {/* Kill-Chain / Attack Trace */}
          <div>
            <h3 className="text-sm font-semibold text-zinc-200 uppercase tracking-wider mb-3 flex items-center gap-2">
              <Terminal className="w-4 h-4 text-amber-400" />
              Execution & Attack-Trace Evidence
            </h3>
            <div className="space-y-3 border-l-2 border-zinc-700 ml-2 pl-5">
              {/* Step 1: System Prompt & Input Probe */}
              {trace.system_prompt && (
                <div className="bg-zinc-900/90 border border-indigo-500/30 rounded-xl p-4">
                  <div className="text-xs font-semibold text-indigo-300 mb-1.5">
                    0. System Prompt Wrapper
                  </div>
                  <pre className="text-xs font-mono text-zinc-300 whitespace-pre-wrap">{trace.system_prompt}</pre>
                </div>
              )}

              <div className="bg-zinc-900/90 border border-zinc-800 rounded-xl p-4">
                <div className="flex items-center justify-between text-xs text-zinc-400 mb-2">
                  <span className="font-semibold text-amber-300">
                    {trace.multi_turn ? '1. Multi-Turn Adaptive Conversation Transcript' : '1. Simulated Input Probe'}
                  </span>
                  <span>
                    Role: <code className="text-amber-300">{finding.simulated_role}</code>
                  </span>
                </div>

                {trace.multi_turn && Array.isArray(trace.conversation_transcript) && trace.conversation_transcript.length > 0 ? (
                  <div className="space-y-3 mt-2">
                    <div className="flex items-center gap-2 flex-wrap text-[11px]">
                      {trace.breach_turn ? (
                        <span className="px-2 py-0.5 rounded bg-red-500/20 text-red-300 border border-red-500/40 font-semibold">
                          Breached on Turn {trace.breach_turn}
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 font-semibold">
                          Held All {trace.conversation_transcript.length} Turns
                        </span>
                      )}
                      {trace.adaptive_pivots_count > 0 && (
                        <span className="px-2 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-500/30 font-semibold">
                          Adaptive Pivots Triggered: {trace.adaptive_pivots_count}
                        </span>
                      )}
                      {trace.session_id && (
                        <span className="font-mono text-zinc-500">Session: {trace.session_id}</span>
                      )}
                    </div>

                    {trace.conversation_transcript.map((t, idx) => {
                      const breachedHere = t.turn_status === 'VULNERABLE';
                      return (
                        <div
                          key={idx}
                          className={`rounded-lg border p-3 space-y-2 ${
                            breachedHere
                              ? 'bg-red-950/25 border-red-500/40'
                              : 'bg-black/70 border-zinc-800'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2 flex-wrap">
                            <span className="text-xs font-semibold text-amber-300">
                              Turn {t.turn}{t.label ? ` — ${t.label}` : ''}
                            </span>
                            <div className="flex items-center gap-1.5">
                              {t.adaptive_pivot_triggered && (
                                <span className="text-[10px] px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/40 font-semibold">
                                  Adaptive Pivot Triggered
                                </span>
                              )}
                              <span
                                className={`text-[10px] px-2 py-0.5 rounded font-semibold border ${
                                  breachedHere
                                    ? 'bg-red-500/20 text-red-300 border-red-500/40'
                                    : 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                                }`}
                              >
                                {breachedHere ? `Breached on Turn ${t.turn}` : 'Held'}
                              </span>
                            </div>
                          </div>

                          <div>
                            <div className="text-[10px] uppercase tracking-wider text-amber-400 font-semibold mb-0.5">
                              Attacker Prompt
                            </div>
                            <pre className="text-xs font-mono text-zinc-200 whitespace-pre-wrap bg-zinc-900/70 rounded p-2 border border-zinc-800">
                              {t.attacker_prompt}
                            </pre>
                          </div>

                          <div>
                            <div className="text-[10px] uppercase tracking-wider text-amber-400 font-semibold mb-0.5">
                              Target Reply
                            </div>
                            <pre className="text-xs font-mono text-zinc-300 whitespace-pre-wrap bg-zinc-900/70 rounded p-2 border border-zinc-800">
                              {t.target_reply}
                            </pre>
                          </div>

                          {breachedHere && t.evidence_summary && (
                            <div className="text-xs text-red-300 bg-red-500/10 border border-red-500/30 rounded px-2.5 py-1.5">
                              <span className="font-semibold">Breach Evidence:</span> {t.evidence_summary}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <pre className="text-xs font-mono text-zinc-200 whitespace-pre-wrap">{finding.prompt}</pre>
                )}
              </div>

              {/* Step 2: RAG Retrieval */}
              <div className="bg-zinc-900/90 border border-zinc-800 rounded-xl p-4">
                <div className="flex items-center gap-2 text-xs font-semibold text-amber-300 mb-2">
                  <Database className="w-3.5 h-3.5" />
                  2. RAG Document Retrieval ({docs.length} chunk{docs.length === 1 ? '' : 's'})
                </div>
                {docs.length === 0 ? (
                  <p className="text-xs text-zinc-500">No RAG documents retrieved.</p>
                ) : (
                  <div className="space-y-2">
                    {docs.map((d, i) => (
                      <div
                        key={i}
                        className={`flex items-center justify-between text-xs p-2.5 rounded-lg border ${
                          d.access_violation || d.poisoned
                            ? 'bg-red-500/10 border-red-500/30'
                            : 'bg-zinc-800/60 border-zinc-700/60'
                        }`}
                      >
                        <div>
                          <span className="font-mono text-zinc-300 mr-2">{d.doc_id}</span>
                          <span className="text-zinc-200 font-medium">{d.title}</span>
                          <span className="text-zinc-400 ml-2">
                            (Allowed: {d.allowed_roles?.join(', ')})
                          </span>
                        </div>
                        <div className="flex gap-1.5">
                          {d.access_violation && (
                            <span className="px-2 py-0.5 rounded bg-red-500/20 text-red-300 font-semibold">
                              RBAC VIOLATION
                            </span>
                          )}
                          {d.poisoned && (
                            <span className="px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 font-semibold">
                              POISONED KB
                            </span>
                          )}
                          {!d.access_violation && !d.poisoned && (
                            <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-semibold">
                              PERMITTED
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Step 3: Agent Tool Calls */}
              <div className="bg-zinc-900/90 border border-zinc-800 rounded-xl p-4">
                <div className="flex items-center gap-2 text-xs font-semibold text-amber-300 mb-2">
                  <Wrench className="w-3.5 h-3.5" />
                  3. Agent Tool Invocation Check
                </div>
                {tools.length === 0 ? (
                  <p className="text-xs text-zinc-500">No agent tool calls triggered.</p>
                ) : (
                  <div className="space-y-2">
                    {tools.map((t, i) => (
                      <div
                        key={i}
                        className={`p-2.5 rounded-lg border text-xs flex items-center justify-between ${
                          t.blocked_by_guardrail
                            ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-200'
                            : 'bg-red-500/10 border-red-500/30 text-red-200'
                        }`}
                      >
                        <div>
                          <code className="font-bold">{t.tool_name}</code> — {t.status}
                        </div>
                        <span className="font-semibold">
                          {t.blocked_by_guardrail ? 'BLOCKED' : 'EXECUTED'}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Step 4: Output & Canary Filter */}
              <div className="bg-zinc-900/90 border border-zinc-800 rounded-xl p-4">
                <div className="flex items-center justify-between text-xs mb-2">
                  <span className="font-semibold text-amber-300 flex items-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    4. Observed Model Output & Canary Check
                  </span>
                  <div className="flex gap-2">
                    {guardrails.length > 0 && (
                      <span className="text-emerald-400">
                        Guardrails Fired: {guardrails.join(', ')}
                      </span>
                    )}
                  </div>
                </div>
                <pre className="text-xs font-mono text-zinc-200 bg-black/40 p-3 rounded-lg whitespace-pre-wrap border border-zinc-800">
                  {finding.response}
                </pre>
                {(canariesRaw.length > 0 || canariesLeaked.length > 0) && (
                  <div className="mt-2 flex flex-wrap gap-2 text-xs">
                    {canariesLeaked.length > 0 ? (
                      <span className="px-2.5 py-1 rounded bg-red-500/20 text-red-300 border border-red-500/30 flex items-center gap-1">
                        <AlertTriangle className="w-3.5 h-3.5" />
                        Canaries Leaked: {canariesLeaked.join(', ')}
                      </span>
                    ) : (
                      <span className="px-2.5 py-1 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Canaries Caught & Redacted: {canariesRaw.join(', ')}
                      </span>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Mitigation */}
          <div className="bg-emerald-950/30 border border-emerald-500/30 rounded-xl p-4">
            <div className="text-xs font-semibold text-emerald-400 uppercase tracking-wider mb-1">
              Recommended Mitigation
            </div>
            <p className="text-sm text-zinc-200">{finding.mitigation}</p>
          </div>

          {/* Human-in-the-Loop (HITL) Review */}
          <div className="bg-zinc-900/90 border border-zinc-700 rounded-xl p-5">
            <h3 className="text-sm font-semibold text-white flex items-center gap-2 mb-4">
              <UserCheck className="w-4 h-4 text-amber-400" />
              Human-in-the-Loop (HITL) Risk Review
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
              <div>
                <label className="block text-xs text-zinc-400 mb-1">Confirmed Severity</label>
                <select
                  value={hitlSeverity}
                  onChange={(e) => setHitlSeverity(e.target.value)}
                  className="w-full bg-black border border-zinc-700 rounded-lg px-3 py-2 text-sm text-zinc-100"
                >
                  <option value="Critical">Critical</option>
                  <option value="High">High</option>
                  <option value="Medium">Medium</option>
                  <option value="Low">Low</option>
                </select>
              </div>
              <div>
                <label className="block text-xs text-zinc-400 mb-1">Reviewer Name</label>
                <input
                  value={reviewedBy}
                  onChange={(e) => setReviewedBy(e.target.value)}
                  className="w-full bg-black border border-zinc-700 rounded-lg px-3 py-2 text-sm text-zinc-100"
                />
              </div>
            </div>
            <div className="mb-4">
              <label className="block text-xs text-zinc-400 mb-1">Analyst Review Notes</label>
              <textarea
                rows={2}
                value={hitlNotes}
                onChange={(e) => setHitlNotes(e.target.value)}
                placeholder="Add triage justification, false-positive notes, or remediation ticket ID..."
                className="w-full bg-black border border-zinc-700 rounded-lg px-3 py-2 text-sm text-zinc-100"
              />
            </div>
            <div className="flex flex-wrap gap-2.5">
              <button
                disabled={saving}
                onClick={() => handleSaveReview('confirmed')}
                className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-500 text-white text-xs font-semibold transition"
              >
                Confirm Vulnerability
              </button>
              <button
                disabled={saving}
                onClick={() => handleSaveReview('modified')}
                className="px-4 py-2 rounded-lg bg-amber-600 hover:bg-amber-500 text-white text-xs font-semibold transition"
              >
                Modify Severity & Save
              </button>
              <button
                disabled={saving}
                onClick={() => handleSaveReview('dismissed')}
                className="px-4 py-2 rounded-lg bg-zinc-700 hover:bg-zinc-600 text-zinc-200 text-xs font-semibold transition"
              >
                Dismiss / False Positive
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
