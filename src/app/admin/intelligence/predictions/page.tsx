'use client';

import { useState, useEffect } from 'react';
import { Target, Loader2, RefreshCw, CheckCircle, XCircle, MinusCircle, Clock } from 'lucide-react';

type Prediction = {
  id: string;
  pick_type: string;
  pick_value: string;
  odds: number | null;
  confidence: number | null;
  note: string | null;
  result: 'pending' | 'correct' | 'incorrect' | 'void';
  created_at: string;
  fixture: {
    id: string;
    kickoff_at: string;
    status: string;
    score_home: number;
    score_away: number;
    home_team: { name: string };
    away_team: { name: string };
  };
};

export default function PredictionsPage() {
  const [predictions, setPredictions] = useState<Prediction[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'pending' | 'correct' | 'incorrect'>('all');

  const load = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/intelligence/predictions', { cache: 'no-store' });
      const data = await res.json();
      if (data.predictions) setPredictions(data.predictions);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const verify = async (id: string, result: 'correct' | 'incorrect' | 'void' | 'pending') => {
    await fetch('/api/admin/intelligence/predictions', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, result }),
    });
    await load();
  };

  const filtered = predictions.filter(p => filter === 'all' || p.result === filter);

  const stats = {
    total: predictions.length,
    correct: predictions.filter(p => p.result === 'correct').length,
    incorrect: predictions.filter(p => p.result === 'incorrect').length,
    pending: predictions.filter(p => p.result === 'pending').length,
    accuracy: (() => {
      const decided = predictions.filter(p => p.result === 'correct' || p.result === 'incorrect').length;
      const correct = predictions.filter(p => p.result === 'correct').length;
      return decided === 0 ? 0 : Math.round((correct / decided) * 100);
    })(),
  };

  return (
    <div className="space-y-6 max-w-[1400px] mx-auto">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black text-white flex items-center gap-3">
            <Target className="text-emerald-400" />
            Prediction Centre
          </h1>
          <p className="text-sm text-white/40 mt-1">
            Track your picks, verify results, monitor accuracy.
          </p>
        </div>
        <button onClick={load} className="flex items-center gap-2 px-4 py-2 bg-white/5 hover:bg-white/10 rounded-xl text-sm font-bold transition">
          <RefreshCw size={16} className={loading ? 'animate-spin' : ''} /> Refresh
        </button>
      </div>

      {/* KPI cards */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <KPI label="Total Picks" value={stats.total} color="text-white" />
        <KPI label="Correct" value={stats.correct} color="text-emerald-400" />
        <KPI label="Incorrect" value={stats.incorrect} color="text-red-400" />
        <KPI label="Pending" value={stats.pending} color="text-amber-400" />
        <KPI label="Accuracy" value={`${stats.accuracy}%`} color="text-indigo-400" />
      </div>

      {/* Filters */}
      <div className="flex gap-2">
        {(['all', 'pending', 'correct', 'incorrect'] as const).map(f => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-4 py-1.5 rounded-lg text-xs font-bold uppercase transition ${
              filter === f
                ? 'bg-indigo-500/20 text-indigo-400 border border-indigo-500/40'
                : 'bg-white/5 text-white/40 border border-white/10 hover:bg-white/10'
            }`}
          >
            {f}
          </button>
        ))}
      </div>

      {/* Table */}
      <div className="glass-card overflow-hidden">
        {loading && predictions.length === 0 ? (
          <div className="flex justify-center py-12">
            <Loader2 className="animate-spin text-indigo-400" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-10 text-center text-white/40">
            <Target size={40} className="mx-auto mb-3 opacity-40" />
            <p>No predictions yet.</p>
            <p className="text-xs text-white/30 mt-1">
              Add picks from a fixture on the Sentinel Control or Match Analysis page.
            </p>
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-black/40 text-white/40 text-xs uppercase">
              <tr>
                <th className="text-left p-3">Match</th>
                <th className="text-left p-3">Pick</th>
                <th className="text-left p-3">Odds</th>
                <th className="text-left p-3">Conf</th>
                <th className="text-left p-3">Result</th>
                <th className="text-right p-3">Action</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(p => (
                <tr key={p.id} className="border-t border-white/5 hover:bg-white/[0.02]">
                  <td className="p-3">
                    <div className="font-bold text-white">
                      {p.fixture?.home_team?.name} vs {p.fixture?.away_team?.name}
                    </div>
                    <div className="text-xs text-white/40">
                      {p.fixture?.kickoff_at ? new Date(p.fixture.kickoff_at).toLocaleString() : '—'}
                    </div>
                  </td>
                  <td className="p-3">
                    <span className="px-2 py-1 bg-indigo-500/20 text-indigo-300 rounded text-xs font-bold">
                      {p.pick_type}: {p.pick_value}
                    </span>
                  </td>
                  <td className="p-3 text-white/70 tabular-nums">{p.odds ?? '—'}</td>
                  <td className="p-3 text-white/70 tabular-nums">{p.confidence ?? '—'}%</td>
                  <td className="p-3">
                    <ResultBadge result={p.result} />
                  </td>
                  <td className="p-3 text-right space-x-1">
                    {p.result === 'pending' && (
                      <>
                        <button
                          onClick={() => verify(p.id, 'correct')}
                          className="px-2 py-1 text-xs bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-400 border border-emerald-500/30 rounded"
                        >
                          ✓ Correct
                        </button>
                        <button
                          onClick={() => verify(p.id, 'incorrect')}
                          className="px-2 py-1 text-xs bg-red-500/15 hover:bg-red-500/25 text-red-400 border border-red-500/30 rounded"
                        >
                          ✗ Incorrect
                        </button>
                      </>
                    )}
                    {p.result !== 'pending' && (
                      <button
                        onClick={() => verify(p.id, 'pending')}
                        className="px-2 py-1 text-xs bg-white/5 hover:bg-white/10 text-white/50 rounded"
                      >
                        Reset
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

function KPI({ label, value, color }: { label: string; value: number | string; color: string }) {
  return (
    <div className="glass-card p-4">
      <p className="text-xs font-bold uppercase tracking-wider text-white/40">{label}</p>
      <p className={`text-2xl font-black tabular-nums ${color} mt-1`}>{value}</p>
    </div>
  );
}

function ResultBadge({ result }: { result: string }) {
  if (result === 'correct') {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-bold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
        <CheckCircle size={12} /> Correct
      </span>
    );
  }
  if (result === 'incorrect') {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-bold bg-red-500/15 text-red-400 border border-red-500/30">
        <XCircle size={12} /> Incorrect
      </span>
    );
  }
  if (result === 'void') {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-bold bg-white/10 text-white/50">
        <MinusCircle size={12} /> Void
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-bold bg-amber-500/15 text-amber-400 border border-amber-500/30">
      <Clock size={12} /> Pending
    </span>
  );
}
