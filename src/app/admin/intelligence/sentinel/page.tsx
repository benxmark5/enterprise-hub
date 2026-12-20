'use client';

import { useState, useEffect, useCallback } from 'react';
import { 
  ShieldCheck, Play, Pause, Square, 
  RefreshCw, AlertTriangle, Cpu, Database, 
  Terminal, Zap, Crosshair
} from 'lucide-react';

type EngineStatus = 'running' | 'paused' | 'stopped';

interface LogEntry {
  id: string;
  job_type: string;
  status: string;
  message: string;
  created_at: string;
}

export default function SentinelControlPage() {
  const [status, setStatus] = useState<EngineStatus>('stopped');
  const [stats, setStats] = useState({ totalFixtures: 0, pendingAnalysis: 0, apiCalls: 0 });
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [scanLoading, setScanLoading] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);

  const fetchStatus = useCallback(async () => {
    try {
      const res = await fetch('/api/admin/intelligence/status', { cache: 'no-store' });
      if (!res.ok) return;
      const data = await res.json();
      if (data.settings) {
        setStatus(data.settings.status);
        setStats(data.stats);
      }
    } catch (err) {
      // Silently ignore background network errors
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchLogs = useCallback(async () => {
    try {
      const res = await fetch('/api/admin/intelligence/logs', { cache: 'no-store' });
      if (!res.ok) return;
      const data = await res.json();
      if (data.logs) setLogs(data.logs);
    } catch (err) {
      // Silently ignore background network errors
    }
  }, []);

  useEffect(() => {
    fetchStatus();
    fetchLogs();
    const interval = setInterval(() => {
      fetchStatus();
      fetchLogs();
    }, 5000);
    return () => clearInterval(interval);
  }, [fetchStatus, fetchLogs]);

  const handleAction = async (action: 'start' | 'pause' | 'stop') => {
    setActionLoading(true);
    try {
      const res = await fetch('/api/admin/intelligence/engine', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action }),
      });
      if (res.ok) {
        setStatus(action === 'start' ? 'running' : action === 'pause' ? 'paused' : 'stopped');
        fetchLogs();
      }
    } catch (err) {
      console.error('Action failed', err);
    } finally {
      setActionLoading(false);
    }
  };

  const handleManualScan = async () => {
    setScanLoading(true);
    try {
      await fetch('/api/admin/intelligence/sync', { method: 'POST' });
      fetchLogs();
      fetchStatus();
    } catch (err) {
      console.error('Manual scan failed', err);
    } finally {
      setScanLoading(false);
    }
  };

  const handleAiAnalysis = async () => {
    setAiLoading(true);
    try {
      await fetch('/api/admin/intelligence/analyse', { method: 'POST' });
      fetchLogs();
      fetchStatus();
    } catch (err) {
      console.error('AI analysis failed', err);
    } finally {
      setAiLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex h-[60vh] items-center justify-center">
        <RefreshCw className="h-8 w-8 animate-spin text-purple-500" />
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-[1400px] mx-auto">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-white flex items-center gap-3">
            <Crosshair className="text-purple-400" />
            Sentinel Control
          </h1>
          <p className="text-sm text-white/40 mt-1">
            Manage The Analyst engine. Discover fixtures, generate AI reports, and monitor live matches.
          </p>
        </div>
        
        <div className={`flex items-center gap-2 px-4 py-2 rounded-xl border font-bold text-sm ${
          status === 'running' ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400' :
          status === 'paused' ? 'bg-amber-500/10 border-amber-500/30 text-amber-400' :
          'bg-red-500/10 border-red-500/30 text-red-400'
        }`}>
          <div className={`w-2 h-2 rounded-full ${
            status === 'running' ? 'bg-emerald-400 animate-pulse' :
            status === 'paused' ? 'bg-amber-400' : 'bg-red-400'
          }`} />
          {status.toUpperCase()}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <StatCard title="Total Fixtures" value={stats.totalFixtures} icon={<Database className="text-blue-400" />} desc="Discovered in DB" />
        <StatCard title="Pending Analysis" value={stats.pendingAnalysis} icon={<Cpu className="text-purple-400" />} desc="Waiting for Gemini" />
        <StatCard title="API Calls (24h)" value={stats.apiCalls} icon={<Zap className="text-amber-400" />} desc="API-Football usage" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-1 space-y-4">
          <div className="glass-card p-5">
            <h2 className="text-sm font-bold uppercase tracking-wider text-white/40 mb-4 flex items-center gap-2">
              <ShieldCheck size={16} /> Engine Controls
            </h2>
            <div className="space-y-3">
              <button
                onClick={() => handleAction('start')}
                disabled={actionLoading || status === 'running'}
                className="w-full flex items-center justify-center gap-2 py-3 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 rounded-xl font-bold transition disabled:opacity-50"
              >
                <Play size={18} /> START ENGINE
              </button>
              <button
                onClick={() => handleAction('pause')}
                disabled={actionLoading || status !== 'running'}
                className="w-full flex items-center justify-center gap-2 py-3 bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 border border-amber-500/30 rounded-xl font-bold transition disabled:opacity-50"
              >
                <Pause size={18} /> PAUSE ENGINE
              </button>
              <button
                onClick={() => handleAction('stop')}
                disabled={actionLoading || status === 'stopped'}
                className="w-full flex items-center justify-center gap-2 py-3 bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/30 rounded-xl font-bold transition disabled:opacity-50"
              >
                <Square size={18} /> STOP ENGINE
              </button>
            </div>
          </div>

          <div className="glass-card p-5">
            <h2 className="text-sm font-bold uppercase tracking-wider text-white/40 mb-4 flex items-center gap-2">
              <Zap size={16} /> Manual Actions
            </h2>
            <div className="space-y-2">
              <button
                onClick={handleManualScan}
                disabled={scanLoading || status !== 'running'}
                className="w-full flex items-center justify-center gap-2 py-2 bg-white/5 hover:bg-white/10 text-white/70 rounded-xl text-sm font-bold transition disabled:opacity-30"
              >
                <RefreshCw size={14} className={scanLoading ? 'animate-spin' : ''} />
                {scanLoading ? 'SCANNING...' : 'RUN MANUAL SCAN'}
              </button>
              <button
                onClick={handleAiAnalysis}
                disabled={aiLoading || status !== 'running'}
                className="w-full flex items-center justify-center gap-2 py-2 bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-400 border border-indigo-500/30 rounded-xl text-sm font-bold transition disabled:opacity-30"
              >
                <Cpu size={14} className={aiLoading ? 'animate-spin' : ''} />
                {aiLoading ? 'ANALYSING...' : 'RUN AI ANALYSIS'}
              </button>
            </div>
          </div>

          <div className="glass-card p-5 bg-purple-500/5 border-purple-500/20">
            <h3 className="text-sm font-bold text-purple-300 mb-2 flex items-center gap-2">
              <AlertTriangle size={16} /> Stage 3 Preview
            </h3>
            <p className="text-xs text-white/50 leading-relaxed">
              The engine controls are live. In Stage 4, we will connect the &quot;START&quot; action to the actual API-Football scanning logic.
            </p>
          </div>
        </div>

        <div className="lg:col-span-2">
          <div className="glass-card h-full flex flex-col border-white/10 bg-black/40">
            <div className="p-4 border-b border-white/10 flex items-center justify-between">
              <h2 className="text-sm font-bold uppercase tracking-wider text-white/40 flex items-center gap-2">
                <Terminal size={16} /> Automation Logs
              </h2>
              <button onClick={fetchLogs} className="text-white/40 hover:text-white transition" type="button">
                <RefreshCw size={14} />
              </button>
            </div>
            <div className="flex-1 p-4 overflow-y-auto font-mono text-xs space-y-2 max-h-[500px]">
              {logs.length === 0 ? (
                <p className="text-white/30 italic text-center py-10">No logs recorded yet. Start the engine to see activity.</p>
              ) : (
                logs.map((log) => (
                  <div key={log.id} className="flex gap-3 text-white/70">
                    <span className="text-white/30 shrink-0">
                      {new Date(log.created_at).toLocaleTimeString()}
                    </span>
                    <span className={`shrink-0 font-bold ${
                      log.status === 'error' ? 'text-red-400' : 'text-emerald-400'
                    }`}>
                      [{log.job_type}]
                    </span>
                    <span className="break-all">{log.message}</span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function StatCard({ title, value, icon, desc }: { title: string; value: number; icon: React.ReactNode; desc: string }) {
  return (
    <div className="glass-card p-5 relative overflow-hidden group hover:border-white/20 transition-all">
      <div className="flex items-start justify-between mb-4">
        <p className="text-sm font-bold text-white/40 uppercase tracking-wider">{title}</p>
        <div className="p-2 rounded-xl bg-white/5">{icon}</div>
      </div>
      <div>
        <p className="text-3xl font-black text-white">{value.toLocaleString()}</p>
        <p className="text-xs text-white/30 mt-1">{desc}</p>
      </div>
      <div className="absolute -bottom-6 -right-6 w-24 h-24 bg-white/5 rounded-full blur-2xl group-hover:bg-white/10 transition-all" />
    </div>
  );
}
