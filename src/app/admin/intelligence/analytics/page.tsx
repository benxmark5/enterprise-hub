'use client';

import { useState, useEffect } from 'react';
import { BarChart3, Loader2, RefreshCw } from 'lucide-react';
import {
  PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend,
  BarChart, Bar, XAxis, YAxis, CartesianGrid, LineChart, Line,
} from 'recharts';

const COLORS = ['#8B5CF6', '#3B82F6', '#06B6D4', '#10B981', '#F59E0B', '#EF4444', '#EC4899', '#6366F1'];

export default function AnalyticsPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/intelligence/analytics', { cache: 'no-store' });
      const json = await res.json();
      setData(json);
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

  const kpi = data?.kpi || {};
  const charts = data?.charts || {};

  return (
    <div className="space-y-6 max-w-[1500px] mx-auto">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black text-white flex items-center gap-3">
            <BarChart3 className="text-indigo-400" />
            Football Analytics
          </h1>
          <p className="text-sm text-white/40 mt-1">Operational statistics and performance overview.</p>
        </div>
        <button onClick={load} className="flex items-center gap-2 px-4 py-2 bg-white/5 hover:bg-white/10 rounded-xl text-sm font-bold transition">
          <RefreshCw size={16} className={loading ? 'animate-spin' : ''} /> Refresh
        </button>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <KPI label="Total Fixtures" value={kpi.totalFixtures ?? 0} color="text-blue-400" />
        <KPI label="Analysed" value={kpi.analysed ?? 0} color="text-purple-400" />
        <KPI label="Live" value={kpi.live ?? 0} color="text-rose-400" />
        <KPI label="Finished" value={kpi.finished ?? 0} color="text-emerald-400" />
        <KPI label="Accuracy" value={`${kpi.predictions?.accuracy ?? 0}%`} color="text-indigo-400" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <ChartCard title="Fixtures by League">
          {charts.fixturesByLeague?.length ? (
            <ResponsiveContainer width="100%" height={280}>
              <PieChart>
                <Pie data={charts.fixturesByLeague} dataKey="value" nameKey="name" innerRadius={60} outerRadius={100} paddingAngle={2}>
                  {charts.fixturesByLeague.map((_: any, i: number) => (
                    <Cell key={i} fill={COLORS[i % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ background: '#0A0A0F', border: '1px solid #ffffff20', borderRadius: 8 }} />
                <Legend wrapperStyle={{ fontSize: 12, color: '#ffffffaa' }} />
              </PieChart>
            </ResponsiveContainer>
          ) : <Empty />}
        </ChartCard>

        <ChartCard title="Prediction Outcomes">
          {charts.outcomeSplit?.some((s: any) => s.value > 0) ? (
            <ResponsiveContainer width="100%" height={280}>
              <PieChart>
                <Pie data={charts.outcomeSplit} dataKey="value" nameKey="name" innerRadius={60} outerRadius={100} paddingAngle={2}>
                  {charts.outcomeSplit.map((_: any, i: number) => (
                    <Cell key={i} fill={COLORS[i % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ background: '#0A0A0F', border: '1px solid #ffffff20', borderRadius: 8 }} />
                <Legend wrapperStyle={{ fontSize: 12, color: '#ffffffaa' }} />
              </PieChart>
            </ResponsiveContainer>
          ) : <Empty />}
        </ChartCard>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <ChartCard title="Prediction Results">
          {charts.accuracySplit?.some((s: any) => s.value > 0) ? (
            <ResponsiveContainer width="100%" height={260}>
              <PieChart>
                <Pie data={charts.accuracySplit} dataKey="value" nameKey="name" innerRadius={50} outerRadius={90} paddingAngle={2}>
                  {charts.accuracySplit.map((_: any, i: number) => (
                    <Cell key={i} fill={COLORS[i % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ background: '#0A0A0F', border: '1px solid #ffffff20', borderRadius: 8 }} />
                <Legend wrapperStyle={{ fontSize: 12, color: '#ffffffaa' }} />
              </PieChart>
            </ResponsiveContainer>
          ) : <Empty />}
        </ChartCard>

        <ChartCard title="Fixtures per Day (14d)" className="lg:col-span-2">
          <ResponsiveContainer width="100%" height={260}>
            <LineChart data={charts.fixturesPerDay || []}>
              <CartesianGrid strokeDasharray="3 3" stroke="#ffffff10" />
              <XAxis dataKey="day" stroke="#ffffff60" fontSize={12} />
              <YAxis stroke="#ffffff60" fontSize={12} allowDecimals={false} />
              <Tooltip contentStyle={{ background: '#0A0A0F', border: '1px solid #ffffff20', borderRadius: 8 }} />
              <Line type="monotone" dataKey="fixtures" stroke="#8B5CF6" strokeWidth={2.5} dot={{ r: 3, fill: '#8B5CF6' }} />
            </LineChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      <ChartCard title="Accuracy by Confidence Bucket">
        {charts.accuracyByConfidence?.some((b: any) => b.total > 0) ? (
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={charts.accuracyByConfidence}>
              <CartesianGrid strokeDasharray="3 3" stroke="#ffffff10" />
              <XAxis dataKey="label" stroke="#ffffff60" fontSize={12} />
              <YAxis stroke="#ffffff60" fontSize={12} />
              <Tooltip contentStyle={{ background: '#0A0A0F', border: '1px solid #ffffff20', borderRadius: 8 }} />
              <Bar dataKey="accuracy" fill="#10B981" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        ) : <Empty />}
      </ChartCard>
    </div>
  );
}

function KPI({ label, value, color }: { label: string; value: number | string; color: string }) {
  return (
    <div className="glass-card p-4">
      <p className="text-[10px] font-bold uppercase tracking-wider text-white/40">{label}</p>
      <p className={`text-2xl font-black tabular-nums ${color} mt-1`}>{value}</p>
    </div>
  );
}

function ChartCard({ title, children, className = '' }: { title: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={`glass-card p-5 ${className}`}>
      <h3 className="text-xs font-bold uppercase tracking-wider text-white/40 mb-4">{title}</h3>
      {children}
    </div>
  );
}

function Empty() {
  return (
    <div className="flex h-[260px] items-center justify-center text-white/30 text-sm">
      No data yet
    </div>
  );
}

