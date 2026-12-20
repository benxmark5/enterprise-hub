'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  BrainCircuit, Crosshair, UploadCloud, Target, BarChart3,
  Radio, History, Settings2, Loader2, RefreshCw, ArrowRight,
  Activity, Database, Cpu, TrendingUp,
} from 'lucide-react';

export default function AnalystOverviewPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const [statusRes, logsRes] = await Promise.all([
        fetch('/api/admin/intelligence/status', { cache: 'no-store' }),
        fetch('/api/admin/intelligence/logs', { cache: 'no-store' }),
      ]);
      const statusData = await statusRes.json();
      const logsData = await logsRes.json();
      setData({
        totalFixtures: statusData?.stats?.totalFixtures || 0,
        pendingAnalysis: statusData?.stats?.pendingAnalysis || 0,
        apiCalls: statusData?.stats?.apiCalls || 0,
        engineStatus: statusData?.settings?.status || 'stopped',
        recentLogs: logsData?.logs || [],
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  if (loading && !data) {
    return (
      <div className="flex h-[60vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-indigo-400" />
      </div>
    );
  }

  const d = data || { totalFixtures: 0, pendingAnalysis: 0, apiCalls: 0, engineStatus: 'stopped', recentLogs: [] };

  const quickLinks = [
    { label: 'Sentinel Control', desc: 'Engine status and controls', href: '/admin/intelligence/sentinel', icon: Crosshair, color: 'text-purple-400' },
    { label: 'Data Feeder', desc: 'Import fixtures from text', href: '/admin/intelligence/feeder', icon: UploadCloud, color: 'text-emerald-400' },
    { label: 'Match Analysis', desc: 'View or generate reports', href: '/admin/intelligence/analysis', icon: BrainCircuit, color: 'text-indigo-400' },
    { label: 'Prediction Centre', desc: 'Track picks and accuracy', href: '/admin/intelligence/predictions', icon: Target, color: 'text-rose-400' },
    { label: 'Football Analytics', desc: 'Performance dashboards', href: '/admin/intelligence/analytics', icon: BarChart3, color: 'text-amber-400' },
    { label: 'Live Tracker', desc: 'Monitored live matches', href: '/admin/intelligence/live', icon: Radio, color: 'text-rose-400' },
    { label: 'Historical Vault', desc: 'Head-to-head records', href: '/admin/intelligence/history', icon: History, color: 'text-amber-400' },
    { label: 'AI Configuration', desc: 'Model and automation settings', href: '/admin/intelligence/config', icon: Settings2, color: 'text-sky-400' },
  ];

  return (
    <div className="space-y-6 max-w-[1500px] mx-auto">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-black text-white flex items-center gap-3">
            <BrainCircuit className="text-indigo-400" />
            The Analyst
          </h1>
          <p className="text-sm text-white/40 mt-1">
            Football Intelligence overview. All sections in one place.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className={`flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs font-bold ${
            d.engineStatus === 'running'
              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
              : d.engineStatus === 'paused'
              ? 'bg-amber-500/10 border-amber-500/30 text-amber-400'
              : 'bg-red-500/10 border-red-500/30 text-red-400'
          }`}>
            <div className={`w-2 h-2 rounded-full ${
              d.engineStatus === 'running' ? 'bg-emerald-400 animate-pulse'
                : d.engineStatus === 'paused' ? 'bg-amber-400' : 'bg-red-400'
            }`} />
            ENGINE {d.engineStatus.toUpperCase()}
          </div>
          <button
            onClick={load}
            className="flex items-center gap-2 px-3 py-1.5 bg-white/5 hover:bg-white/10 rounded-lg text-xs font-bold transition"
          >
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <KPICard label="Upcoming Fixtures" value={d.totalFixtures} icon={<Database size={16} className="text-blue-400" />} />
        <KPICard label="Pending Analysis" value={d.pendingAnalysis} icon={<Cpu size={16} className="text-purple-400" />} />
        <KPICard label="API Calls (24h)" value={d.apiCalls} icon={<Activity size={16} className="text-amber-400" />} />
        <KPICard label="Engine" value={d.engineStatus.toUpperCase()} icon={<TrendingUp size={16} className="text-emerald-400" />} />
      </div>

      <div>
        <h2 className="text-xs font-bold uppercase tracking-wider text-white/40 mb-3">Quick Access</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {quickLinks.map(q => {
            const Icon = q.icon;
            return (
              <Link key={q.href} href={q.href}
                className="glass-card p-5 hover:border-white/20 transition-all group cursor-pointer">
                <div className="flex items-start justify-between mb-3">
                  <div className="p-2.5 rounded-xl bg-white/5">
                    <Icon size={20} className={q.color} />
                  </div>
                  <ArrowRight size={16} className="text-white/30 group-hover:text-white/70 transition" />
                </div>
                <h3 className="text-sm font-bold text-white mb-1">{q.label}</h3>
                <p className="text-xs text-white/40">{q.desc}</p>
              </Link>
            );
          })}
        </div>
      </div>

      <div>
        <h2 className="text-xs font-bold uppercase tracking-wider text-white/40 mb-3">Recent Activity</h2>
        <div className="glass-card p-4">
          {(!d.recentLogs || d.recentLogs.length === 0) ? (
            <div className="text-center text-white/30 text-sm py-8">No recent activity recorded.</div>
          ) : (
            <div className="space-y-1">
              {d.recentLogs.slice(0, 10).map((log: any) => (
                <div key={log.id} className="flex items-center gap-3 p-2 rounded-lg hover:bg-white/[0.02] text-xs">
                  <span className="text-white/30 tabular-nums shrink-0">
                    {new Date(log.created_at).toLocaleTimeString()}
                  </span>
                  <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase shrink-0 ${
                    log.status === 'error' ? 'bg-red-500/15 text-red-400'
                      : log.status === 'success' ? 'bg-emerald-500/15 text-emerald-400'
                      : 'bg-white/5 text-white/50'
                  }`}>
                    {log.job_type}
                  </span>
                  <span className="text-white/70 truncate">{log.message}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function KPICard({ label, value, icon }: { label: string; value: number | string; icon: React.ReactNode }) {
  return (
    <div className="glass-card p-4">
      <div className="flex items-center justify-between mb-2">
        <p className="text-[10px] font-bold uppercase tracking-wider text-white/40">{label}</p>
        {icon}
      </div>
      <p className="text-2xl font-black text-white tabular-nums">{value}</p>
    </div>
  );
}
