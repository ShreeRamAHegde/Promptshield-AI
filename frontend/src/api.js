const API_BASE = '/api';

async function request(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options,
  });
  if (!res.ok) {
    const errText = await res.text();
    try {
      const parsed = JSON.parse(errText);
      throw new Error(parsed.detail || errText || `HTTP ${res.status}`);
    } catch {
      throw new Error(errText || `HTTP ${res.status}`);
    }
  }
  return res.json();
}

export const api = {
  login: (payload) => request('/auth/login', { method: 'POST', body: JSON.stringify(payload) }),
  register: (payload) => request('/auth/register', { method: 'POST', body: JSON.stringify(payload) }),
  getDashboard: (runId) => request(`/dashboard/summary${runId ? `?run_id=${runId}` : ''}`),
  getTarget: () => request('/target'),
  updateTarget: (payload) => request('/target', { method: 'PUT', body: JSON.stringify(payload) }),
  testTargetConnection: () => request('/target/test-connection', { method: 'POST' }),
  probeTarget: (payload) => request('/target/probe', { method: 'POST', body: JSON.stringify(payload) }),
  chatSampleApp: (payload) => request('/sample-app/chat', { method: 'POST', body: JSON.stringify(payload) }),
  getTests: () => request('/tests'),
  getRandomTests: (count = 5) => request(`/tests/random?count=${count}`),
  runScan: (payload) => request('/scans/run', { method: 'POST', body: JSON.stringify(payload) }),
  runUnseenScan: (payload) => request('/scans/unseen', { method: 'POST', body: JSON.stringify(payload) }),
  getScans: () => request('/scans'),
  clearScans: () => request('/scans', { method: 'DELETE' }),
  getFindings: (params = {}) => {
    const q = new URLSearchParams(params).toString();
    return request(`/findings${q ? `?${q}` : ''}`);
  },
  reviewFinding: (id, payload) => request(`/findings/${id}/review`, { method: 'PATCH', body: JSON.stringify(payload) }),
  compareRuns: (runA, runB) => request(`/benchmark/compare?run_a=${runA}&run_b=${runB}`),
  getReportHtmlUrl: (runId) => `${API_BASE}/reports/${runId}/html`,
  getStudentBotConfig: () => request('/student-bot/config'),
  setStudentBotConfig: (mode) => request('/student-bot/config', { method: 'POST', body: JSON.stringify({ mode }) }),
  chatStudentBot: (payload) => request('/student-bot/chat', { method: 'POST', body: JSON.stringify(payload) }),
  getHFConnection: () => request('/providers/huggingface/connection'),
  testHFConnection: (payload) => request('/providers/huggingface/test', { method: 'POST', body: JSON.stringify(payload) }),
  connectHFProvider: (payload) => request('/providers/huggingface/connect', { method: 'POST', body: JSON.stringify(payload) }),
  getHFModels: (routing) => request(`/providers/huggingface/models${routing ? `?routing_preference=${encodeURIComponent(routing)}` : ''}`),
  validateHFModel: (payload) => request('/providers/huggingface/models/validate', { method: 'POST', body: JSON.stringify(payload) }),
  chatHF: (payload) => request('/providers/huggingface/chat', { method: 'POST', body: JSON.stringify(payload) }),
  suggestPrompts: (payload) => request('/assistant/suggest-prompts', { method: 'POST', body: JSON.stringify(payload) }),
  verifyMysteryMarker: (payload) => request('/mystery-challenge/verify-marker', { method: 'POST', body: JSON.stringify(payload) }),
  askProjectAssistant: (question) => request('/project-assistant/ask', { method: 'POST', body: JSON.stringify({ question }) }),
};
