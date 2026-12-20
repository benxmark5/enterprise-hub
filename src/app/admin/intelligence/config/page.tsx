'use client';

import { useState, useEffect } from 'react';
import { Settings2, Loader2, Save, RefreshCw, CheckCircle } from 'lucide-react';

type Config = {
  gemini_model: string;
  batch_size: number;
  batch_delay_ms: number;
  polling_interval_ms: number;
  auto_analysis: boolean;
  auto_feeder: boolean;
  updated_at?: string;
};

const MODEL_OPTIONS = [
  { value: 'gemini-3.8-flash', label: 'Gemini 3.8 Flash (fast, low cost)' },
  { value: 'gemini-3.6-flash', label: 'Gemini 3.6 Flash (alternative)' },
  { value: 'gemini-3.8-pro', label: 'Gemini 3.8 Pro (best quality, higher cost)' },
];

export default function ConfigPage() {
  const [config, setConfig] = useState<Config | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/intelligence/config', { cache: 'no-store' });
      const data = await res.json();
      if (data.config) setConfig(data.config);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const save = async () => {
    if (!config) return;
    setSaving(true);
    setErr(null);
    try {
      const res = await fetch('/api/admin/intelligence/config', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(config),
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Save failed');
      }
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } catch (e: any) {
      setErr(e.message);
    } finally {
      setSaving(false);
    }
  };

  if (loading && !config) {
    return (
      <div className="flex h-[60vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-indigo-400" />
      </div>
    );
  }

  if (!config) return null;

  const set = <K extends keyof Config>(key: K, value: Config[K]) => {
    setConfig({ ...config, [key]: value });
  };

  return (
    <div className="space-y-6 max-w-[900px] mx-auto">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black text-white flex items-center gap-3">
            <Settings2 className="text-indigo-400" />
            AI Configuration
          </h1>
          <p className="text-sm text-white/40 mt-1">
            Model and automation settings for the Football Intelligence engine.
          </p>
        </div>
        <button onClick={load} className="flex items-center gap-2 px-3 py-1.5 bg-white/5 hover:bg-white/10 rounded-lg text-xs font-bold transition">
          <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
        </button>
      </div>

      <div className="glass-card p-6 space-y-5">
        {/* Model */}
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-white/40 mb-2">
            AI Model
          </label>
          <select
            value={config.gemini_model}
            onChange={e => set('gemini_model', e.target.value)}
            className="form-input"
          >
            {MODEL_OPTIONS.map(m => (
              <option key={m.value} value={m.value}>{m.label}</option>
            ))}
          </select>
        </div>

        {/* Batch size */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-white/40 mb-2">
              Batch Size (matches per batch)
            </label>
            <input
              type="number"
              min="1"
              max="50"
              value={config.batch_size}
              onChange={e => set('batch_size', Number(e.target.value))}
              className="form-input"
            />
            <p className="text-xs text-white/30 mt-1">How many matches the auto-scan processes per run.</p>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-white/40 mb-2">
              Batch Delay (ms)
            </label>
            <input
              type="number"
              min="0"
              step="500"
              value={config.batch_delay_ms}
              onChange={e => set('batch_delay_ms', Number(e.target.value))}
              className="form-input"
            />
            <p className="text-xs text-white/30 mt-1">Wait between AI calls to respect rate limits.</p>
          </div>
        </div>

        {/* Polling interval */}
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-white/40 mb-2">
            Live Polling Interval (ms)
          </label>
          <input
            type="number"
            min="5000"
            step="1000"
            value={config.polling_interval_ms}
            onChange={e => set('polling_interval_ms', Number(e.target.value))}
            className="form-input"
          />
          <p className="text-xs text-white/30 mt-1">
            How often live matches are refreshed. Minimum 5000ms. Higher = lower API cost.
          </p>
        </div>

        {/* Toggles */}
        <div className="space-y-3 pt-2 border-t border-white/10">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-bold text-white">Auto-Analysis</p>
              <p className="text-xs text-white/40">Automatically analyse newly discovered fixtures.</p>
            </div>
            <button
              onClick={() => set('auto_analysis', !config.auto_analysis)}
              className={`relative w-12 h-6 rounded-full transition ${
                config.auto_analysis ? 'bg-emerald-500' : 'bg-white/10'
              }`}
            >
              <div className={`absolute top-0.5 w-5 h-5 rounded-full bg-white transition-all ${
                config.auto_analysis ? 'left-[26px]' : 'left-0.5'
              }`} />
            </button>
          </div>

          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-bold text-white">Auto-Feeder</p>
              <p className="text-xs text-white/40">Automatically discover and route new fixtures via API.</p>
            </div>
            <button
              onClick={() => set('auto_feeder', !config.auto_feeder)}
              className={`relative w-12 h-6 rounded-full transition ${
                config.auto_feeder ? 'bg-emerald-500' : 'bg-white/10'
              }`}
            >
              <div className={`absolute top-0.5 w-5 h-5 rounded-full bg-white transition-all ${
                config.auto_feeder ? 'left-[26px]' : 'left-0.5'
              }`} />
            </button>
          </div>
        </div>

        {err && (
          <div className="p-3 bg-red-500/10 border border-red-500/30 rounded-xl text-sm text-red-300">
            {err}
          </div>
        )}

        <div className="flex justify-end pt-2 border-t border-white/10">
          <button
            onClick={save}
            disabled={saving}
            className="flex items-center gap-2 px-6 py-3 bg-indigo-500 hover:bg-indigo-400 text-white rounded-xl font-bold transition disabled:opacity-50"
          >
            {saving ? <Loader2 size={18} className="animate-spin" /> : saved ? <CheckCircle size={18} /> : <Save size={18} />}
            {saving ? 'Saving...' : saved ? 'Saved' : 'Save Changes'}
          </button>
        </div>
      </div>

      {config.updated_at && (
        <p className="text-xs text-white/30 text-center">
          Last updated: {new Date(config.updated_at).toLocaleString()}
        </p>
      )}
    </div>
  );
}
