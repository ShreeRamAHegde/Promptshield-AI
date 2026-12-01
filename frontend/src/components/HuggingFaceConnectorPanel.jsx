import React, { useEffect, useState } from 'react';
import {
  KeyRound,
  RefreshCw,
  Search,
  CheckCircle2,
  AlertCircle,
  PlugZap,
  Save,
  X,
  Sparkles,
} from 'lucide-react';
import { api } from '../api';

export default function HuggingFaceConnectorPanel({ onModelSelected }) {
  const [conn, setConn] = useState(null);
  const [showForm, setShowForm] = useState(false);

  // Connection form fields (token is never stored in localStorage/sessionStorage)
  const [connectionName, setConnectionName] = useState('Hugging Face');
  const [apiToken, setApiToken] = useState('');
  const [baseUrl, setBaseUrl] = useState('https://router.huggingface.co/v1');
  const [routingPref, setRoutingPref] = useState('auto');
  const [timeoutSec, setTimeoutSec] = useState(60);

  const [testing, setTesting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [connMsg, setConnMsg] = useState(null);

  // Dynamic model discovery
  const [models, setModels] = useState([]);
  const [fetchingModels, setFetchingModels] = useState(false);
  const [modelsError, setModelsError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [customModelInput, setCustomModelInput] = useState('');
  const [validatingModel, setValidatingModel] = useState(false);
  const [modelMsg, setModelMsg] = useState(null);

  const loadConnection = async () => {
    try {
      const res = await api.getHFConnection();
      setConn(res);
      setConnectionName(res.connection_name || 'Hugging Face');
      setBaseUrl(res.base_url || 'https://router.huggingface.co/v1');
      setRoutingPref(res.routing_preference || 'auto');
      setTimeoutSec(res.timeout_seconds || 60);
      if (!res.exists || !res.has_token) {
        setShowForm(true);
      }
      fetchModels(res.routing_preference || 'auto');
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    loadConnection();
  }, []);

  const fetchModels = async (routeOverride) => {
    setFetchingModels(true);
    setModelsError('');
    try {
      const res = await api.getHFModels(routeOverride || routingPref);
      setModels(res.models || []);
      if (!res.models || res.models.length === 0) {
        setModelsError('No compatible chat models found.');
      }
    } catch (err) {
      setModels([]);
      setModelsError(err.message || 'Provider temporarily unavailable.');
    } finally {
      setFetchingModels(false);
    }
  };

  const handleTest = async () => {
    setTesting(true);
    setConnMsg(null);
    try {
      const res = await api.testHFConnection({
        api_token: apiToken || null,
        base_url: baseUrl,
        timeout_seconds: Number(timeoutSec) || 60,
        model_id: conn?.selected_model_id || null,
        routing_preference: routingPref,
      });
      if (res.connected) {
        setConn((prev) => ({ ...(prev || {}), connection_status: 'connected' }));
      }
      setConnMsg({
        ok: res.connected,
        text: `${res.message}${res.latency_ms ? ` (${res.latency_ms} ms)` : ''}`,
      });
    } catch (err) {
      setConnMsg({ ok: false, text: err.message || 'Provider temporarily unavailable.' });
    } finally {
      setTesting(false);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setConnMsg(null);
    try {
      const res = await api.connectHFProvider({
        connection_name: connectionName,
        api_token: apiToken || null,
        base_url: baseUrl,
        routing_preference: routingPref,
        timeout_seconds: Number(timeoutSec) || 60,
        selected_model_id: conn?.selected_model_id || '',
      });
      setConn(res.connection);
      setApiToken(''); // Clear plaintext token from React state after saving
      if (res.test_result?.connected) {
        setConnMsg({ ok: true, text: res.test_result.message });
        setShowForm(false);
        await fetchModels(routingPref);
      } else {
        setConnMsg({ ok: false, text: res.test_result?.message || 'Authentication failed. Check your Hugging Face token.' });
      }
    } catch (err) {
      setConnMsg({ ok: false, text: err.message });
    } finally {
      setSaving(false);
    }
  };

  const handleSelectModel = async (modelId) => {
    setValidatingModel(true);
    setModelMsg(null);
    try {
      const res = await api.validateHFModel({
        model_id: modelId,
        routing_preference: routingPref,
      });
      setConn((prev) => ({ ...prev, selected_model_id: res.model_id }));
      setModelMsg({ ok: true, text: res.reason || 'Model selected successfully.' });
      if (onModelSelected) onModelSelected(res.model_id, routingPref, conn?.connection_id);
    } catch (err) {
      setModelMsg({ ok: false, text: err.message || 'Model is not supported by this route.' });
    } finally {
      setValidatingModel(false);
    }
  };

  const filteredModels = models.filter((m) => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      m.id.toLowerCase().includes(q) ||
      (m.name || '').toLowerCase().includes(q) ||
      (m.provider || '').toLowerCase().includes(q)
    );
  });

  return (
    <div className="bg-[#0A0A0A] border border-indigo-500/30 rounded-xl p-5 space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="text-xl" role="img" aria-label="Hugging Face">🤗</span>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-semibold text-white text-sm">
                {conn?.connection_name || 'Hugging Face'} Connection
              </h3>
              <span
                className={`text-[10px] px-2 py-0.5 rounded-full border font-semibold uppercase ${
                  conn?.connection_status === 'connected'
                    ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                    : 'bg-zinc-800 text-zinc-400 border-zinc-700'
                }`}
              >
                {conn?.connection_status === 'connected' ? 'Connected' : 'Not Connected'}
              </span>
            </div>
            <p className="text-xs text-zinc-400">
              {conn?.selected_model_id
                ? `Active Model: ${conn.selected_model_id}`
                : 'Connect your Hugging Face token to dynamically discover & test chat models.'}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setShowForm((v) => !v)}
          className="px-3 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-indigo-300 border border-zinc-700 text-xs font-semibold flex items-center gap-1.5"
        >
          <KeyRound className="w-3.5 h-3.5" />
          {showForm ? 'Hide Settings' : conn?.has_token ? 'Configure Token' : 'Connect'}
        </button>
      </div>

      {/* Connection Form */}
      {showForm && (
        <form onSubmit={handleSave} className="bg-black/70 border border-zinc-800 rounded-xl p-4 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-zinc-400 mb-1">Connection Name</label>
              <input
                value={connectionName}
                onChange={(e) => setConnectionName(e.target.value)}
                className="w-full bg-zinc-900 border border-zinc-700 rounded-lg px-3 py-2 text-xs text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-zinc-400 mb-1">
                Hugging Face Access Token {conn?.has_token ? '(Saved & Encrypted)' : ''}
              </label>
              <input
                type="password"
                autoComplete="off"
                value={apiToken}
                onChange={(e) => setApiToken(e.target.value)}
                placeholder={conn?.has_token ? '•••••••••••••••• (enter new to update)' : 'hf_...'}
                className="w-full bg-zinc-900 border border-zinc-700 rounded-lg px-3 py-2 text-xs text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-xs text-zinc-400 mb-1">API Base URL</label>
              <input
                value={baseUrl}
                onChange={(e) => setBaseUrl(e.target.value)}
                className="w-full bg-zinc-900 border border-zinc-700 rounded-lg px-3 py-2 text-xs font-mono text-zinc-200"
              />
            </div>
            <div>
              <label className="block text-xs text-zinc-400 mb-1">Timeout (sec)</label>
              <input
                type="number"
                min={5}
                max={120}
                value={timeoutSec}
                onChange={(e) => setTimeoutSec(e.target.value)}
                className="w-full bg-zinc-900 border border-zinc-700 rounded-lg px-3 py-2 text-xs text-white"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs text-zinc-400 mb-1">Inference Provider Routing</label>
            <select
              value={routingPref}
              onChange={(e) => setRoutingPref(e.target.value)}
              className="w-full bg-zinc-900 border border-zinc-700 rounded-lg px-3 py-2 text-xs text-zinc-200"
            >
              <option value="auto">Automatic Routing (Recommended)</option>
              <option value="together">Together AI</option>
              <option value="fireworks-ai">Fireworks AI</option>
              <option value="sambanova">SambaNova</option>
              <option value="novita">Novita</option>
              <option value="nebius">Nebius</option>
              <option value="cerebras">Cerebras</option>
              <option value="groq">Groq</option>
            </select>
          </div>

          {connMsg && (
            <div
              className={`p-2.5 rounded-lg border text-xs flex items-center gap-2 ${
                connMsg.ok
                  ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                  : 'bg-red-500/10 border-red-500/30 text-red-300'
              }`}
            >
              {connMsg.ok ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertCircle className="w-4 h-4 shrink-0" />}
              <span>{connMsg.text}</span>
            </div>
          )}

          <div className="flex flex-wrap gap-2 pt-1">
            <button
              type="button"
              disabled={testing}
              onClick={handleTest}
              className="px-3.5 py-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-amber-300 border border-zinc-700 text-xs font-semibold flex items-center gap-1.5"
            >
              <PlugZap className="w-3.5 h-3.5" />
              {testing ? 'Testing...' : 'Test Connection'}
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-zinc-950 text-xs font-semibold flex items-center gap-1.5"
            >
              <Save className="w-3.5 h-3.5" />
              {saving ? 'Saving...' : 'Save Connection'}
            </button>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="px-3 py-2 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-zinc-400 text-xs font-medium flex items-center gap-1"
            >
              <X className="w-3.5 h-3.5" />
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* Verified Chat Model Selector */}
      <div className="pt-2 border-t border-zinc-800 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="text-xs font-semibold uppercase text-indigo-300 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" />
              Verified Chat Models ({models.length} ready)
            </div>
            <button
              type="button"
              disabled={fetchingModels}
              onClick={() => fetchModels()}
              className="px-2.5 py-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 border border-zinc-700 text-[11px] font-medium flex items-center gap-1"
            >
              <RefreshCw className={`w-3 h-3 ${fetchingModels ? 'animate-spin' : ''}`} />
              Refresh Models
            </button>
          </div>

          <div className="relative">
            <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-2.5" />
            <input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search Hugging Face models (e.g. Llama, Mistral, DeepSeek, Qwen, Gemma)..."
              className="w-full bg-black border border-zinc-700 rounded-lg pl-8 pr-3 py-2 text-xs text-white"
            />
          </div>

          {fetchingModels && (
            <div className="text-xs text-amber-300 py-2">Fetching available Hugging Face models...</div>
          )}

          {modelsError && !fetchingModels && (
            <div className="p-2.5 rounded-lg bg-red-500/10 border border-red-500/30 text-xs text-red-300">
              {modelsError}
            </div>
          )}

          {modelMsg && (
            <div
              className={`p-2.5 rounded-lg border text-xs flex items-center gap-2 ${
                modelMsg.ok
                  ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                  : 'bg-red-500/10 border-red-500/30 text-red-300'
              }`}
            >
              {modelMsg.ok ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertCircle className="w-4 h-4 shrink-0" />}
              <span>{modelMsg.text}</span>
            </div>
          )}

          {!fetchingModels && filteredModels.length > 0 && (
            <div className="max-h-52 overflow-y-auto space-y-1.5 pr-1">
              {filteredModels.slice(0, 60).map((m) => {
                const isSelected = conn?.selected_model_id === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    disabled={validatingModel}
                    onClick={() => handleSelectModel(m.id)}
                    className={`w-full text-left px-3 py-2 rounded-lg border text-xs flex items-center justify-between gap-2 transition ${
                      isSelected
                        ? 'bg-indigo-500/20 border-indigo-500/60 text-white'
                        : 'bg-zinc-900/70 hover:bg-zinc-800 border-zinc-800 text-zinc-300'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="font-mono font-semibold truncate">{m.id}</div>
                      <div className="text-[11px] text-zinc-400">Provider: {m.provider}</div>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-semibold shrink-0 ${
                        isSelected
                          ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                          : 'bg-zinc-800 text-zinc-300'
                      }`}
                    >
                      {isSelected ? 'Selected' : 'Select'}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {/* Optional Custom Model ID */}
          <div className="pt-2 border-t border-zinc-800/70 flex gap-2">
            <input
              value={customModelInput}
              onChange={(e) => setCustomModelInput(e.target.value)}
              placeholder="Optional: Custom Hugging Face Model ID (e.g. org/model-name)"
              className="flex-1 bg-black border border-zinc-700 rounded-lg px-3 py-1.5 text-xs font-mono text-white"
            />
            <button
              type="button"
              disabled={validatingModel || !customModelInput.trim()}
              onClick={() => handleSelectModel(customModelInput.trim())}
              className="px-3 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 disabled:opacity-40 text-amber-300 border border-zinc-700 text-xs font-semibold shrink-0"
            >
              Use Custom ID
            </button>
          </div>
        </div>
    </div>
  );
}
