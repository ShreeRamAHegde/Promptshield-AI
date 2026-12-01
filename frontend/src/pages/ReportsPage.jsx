import React, { useEffect, useState } from 'react';
import { FileText, Download, Printer, ExternalLink } from 'lucide-react';
import { api } from '../api';

export default function ReportsPage({ refreshKey }) {
  const [runs, setRuns] = useState([]);
  const [selectedRunId, setSelectedRunId] = useState('');

  useEffect(() => {
    api.getScans().then((res) => {
      const list = res.runs || [];
      setRuns(list);
      if (list.length > 0 && !selectedRunId) {
        setSelectedRunId(list[0].id);
      }
    });
  }, [refreshKey]);

  const reportUrl = selectedRunId ? api.getReportHtmlUrl(selectedRunId) : '';

  const handleDownloadJson = async () => {
    if (!selectedRunId) return;
    const data = await api.getFindings({ run_id: selectedRunId });
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `promptshield-report-${selectedRunId}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="p-6 lg:p-8 space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-white tracking-tight">Executive Security Report Generator</h2>
          <p className="text-sm text-zinc-400 mt-0.5">
            Generate evidence-backed HTML/PDF vulnerability reports with OWASP GenAI mapping and mitigations.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={selectedRunId}
            onChange={(e) => setSelectedRunId(e.target.value)}
            className="bg-zinc-900 border border-zinc-700 rounded-lg px-3 py-2 text-xs text-zinc-200"
          >
            {runs.map((r) => (
              <option key={r.id} value={r.id}>
                {r.version_label} ({r.id})
              </option>
            ))}
          </select>

          {reportUrl && (
            <>
              <a
                href={reportUrl}
                download={`promptshield-report-${selectedRunId}.html`}
                className="px-3.5 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-zinc-950 text-xs font-semibold flex items-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5" />
                Download HTML
              </a>
              <a
                href={reportUrl}
                target="_blank"
                rel="noreferrer"
                className="px-3.5 py-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-semibold border border-zinc-700 flex items-center gap-1.5"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                Open / Print PDF
              </a>
              <button
                onClick={handleDownloadJson}
                className="px-3.5 py-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-semibold border border-zinc-700 flex items-center gap-1.5"
              >
                <Printer className="w-3.5 h-3.5" />
                Export JSON
              </button>
            </>
          )}
        </div>
      </div>

      {reportUrl ? (
        <div className="bg-[#0A0A0A] border border-zinc-800 rounded-xl overflow-hidden">
          <div className="px-4 py-2.5 bg-zinc-900 border-b border-zinc-800 flex items-center gap-2 text-xs text-zinc-400">
            <FileText className="w-4 h-4 text-amber-400" />
            Live Report Preview — {selectedRunId}
          </div>
          <iframe
            title="Security Report Preview"
            src={reportUrl}
            className="w-full h-[72vh] bg-white"
          />
        </div>
      ) : (
        <div className="p-8 text-zinc-400 text-sm">Select a scan run to preview its report.</div>
      )}
    </div>
  );
}
