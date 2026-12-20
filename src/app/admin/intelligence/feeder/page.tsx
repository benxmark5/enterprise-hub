'use client';

import { useState } from 'react';
import { Loader2, Play, AlertCircle, CheckCircle, UploadCloud } from 'lucide-react';

export default function DataFeederPage() {
  const [rawData, setRawData] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  const handleFeed = async () => {
    if (!rawData.trim()) {
      setError('Please paste some match data first.');
      return;
    }
    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const res = await fetch('/api/admin/intelligence/feed', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rawData }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Feed failed');
      setResult(data);
      setRawData('');
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6 max-w-[1400px] mx-auto">
      <div>
        <h1 className="text-2xl font-black text-white flex items-center gap-3">
          <UploadCloud className="text-emerald-400" />
          Data Feeder
        </h1>
        <p className="text-sm text-white/40 mt-1">
          Paste raw text, JSON, or CSV from any football source. The Analyst AI will extract, route, and organize the matches into your database.
        </p>
      </div>

      <div className="glass-card p-6 space-y-4">
        <label className="text-xs font-bold uppercase tracking-wider text-white/50">
          Raw Data Input
        </label>
        <textarea
          value={rawData}
          onChange={(e) => setRawData(e.target.value)}
          placeholder="Paste match fixtures here... e.g. 'Arsenal vs Chelsea, Premier League, Dec 20 2026, 20:00 UTC, Emirates Stadium. Real Madrid vs Barcelona, La Liga, Dec 21, 21:00' OR raw JSON list."
          rows={10}
          className="w-full bg-black/50 border border-white/10 rounded-xl p-4 text-sm text-white font-mono focus:border-emerald-500 focus:outline-none"
        />
        <div className="flex justify-between items-center">
          <p className="text-xs text-white/30">{rawData.length} characters</p>
          <button
            onClick={handleFeed}
            disabled={loading || !rawData.trim()}
            className="flex items-center gap-2 px-6 py-3 bg-emerald-500 hover:bg-emerald-400 text-black rounded-xl font-bold transition disabled:opacity-50"
          >
            {loading ? <Loader2 size={18} className="animate-spin" /> : <Play size={18} />}
            {loading ? 'Parsing & Routing...' : 'Feed & Route Matches'}
          </button>
        </div>
      </div>

      {error && (
        <div className="p-4 bg-red-500/10 border border-red-500/20 rounded-xl flex items-center gap-3 text-red-400">
          <AlertCircle size={20} />
          <p className="text-sm font-bold">{error}</p>
        </div>
      )}

      {result && (
        <div className="glass-card p-6 space-y-4 border-emerald-500/30 bg-emerald-500/5">
          <h3 className="text-lg font-bold text-emerald-400 flex items-center gap-2">
            <CheckCircle size={20} /> Feeder Result
          </h3>
          <p className="text-sm text-white/80">
            Successfully inserted <strong className="text-white">{result.insertedCount}</strong> matches into the database.
          </p>
          {result.parsedMatches && result.parsedMatches.length > 0 && (
            <div className="mt-4 space-y-2">
              <h4 className="text-xs font-bold uppercase tracking-wider text-white/50">Extracted Matches</h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                {result.parsedMatches.map((m: any, i: number) => (
                  <div key={i} className="p-3 bg-black/40 border border-white/5 rounded-lg">
                    <p className="text-sm font-bold text-white">{m.home_team} vs {m.away_team}</p>
                    <p className="text-xs text-white/40">{m.competition} ({m.country})</p>
                    <p className="text-xs text-indigo-400">{new Date(m.kickoff_at).toLocaleString()}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
