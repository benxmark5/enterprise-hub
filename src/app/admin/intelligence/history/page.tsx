'use client';

import { useState, useEffect } from 'react';
import { History, Loader2, RefreshCw, Save, CheckCircle, AlertCircle } from 'lucide-react';

type H2H = {
  home_wins: number;
  draws: number;
  away_wins: number;
  total_matches: number;
  total_goals: number;
  btts_matches: number;
  sample_size_note: string | null;
  updated_at: string;
};

type Fixture = {
  id: string;
  kickoff_at: string;
  status: string;
  home_team: { name: string; logo_url?: string };
  away_team: { name: string; logo_url?: string };
  sports_leagues?: { name: string } | Array<{ name: string }>;
  sports_head_to_head?: H2H | H2H[] | null;
};

export default function HistoricalVaultPage() {
  const [fixtures, setFixtures] = useState<Fixture[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<Fixture | null>(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const [homeWins, setHomeWins] = useState('');
  const [draws, setDraws] = useState('');
  const [awayWins, setAwayWins] = useState('');
  const [totalGoals, setTotalGoals] = useState('');
  const [bttsMatches, setBttsMatches] = useState('');
  const [note, setNote] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/intelligence/history', { cache: 'no-store' });
      const data = await res.json();
      if (data.fixtures) {
        setFixtures(data.fixtures);
        if (!selected && data.fixtures.length > 0) {
          pickFixture(data.fixtures[0]);
        }
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const pickFixture = (f: Fixture) => {
    setSelected(f);
    const h2h = Array.isArray(f.sports_head_to_head) ? f.sports_head_to_head[0] : f.sports_head_to_head;
    setHomeWins(h2h?.home_wins != null ? String(h2h.home_wins) : '');
    setDraws(h2h?.draws != null ? String(h2h.draws) : '');
    setAwayWins(h2h?.away_wins != null ? String(h2h.away_wins) : '');
    setTotalGoals(h2h?.total_goals != null ? String(h2h.total_goals) : '');
    setBttsMatches(h2h?.btts_matches != null ? String(h2h.btts_matches) : '');
    setNote(h2h?.sample_size_note || '');
    setErr(null);
  };

  const save = async () => {
    if (!selected) return;
    setSaving(true);
    setErr(null);
    try {
      const res = await fetch('/api/admin/intelligence/history', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fixture_id: selected.id,
          home_wins: homeWins ? Number(homeWins) : 0,
          draws: draws ? Number(draws) : 0,
          away_wins: awayWins ? Number(awayWins) : 0,
          total_goals: totalGoals ? Number(totalGoals) : 0,
          btts_matches: bttsMatches ? Number(bttsMatches) : 0,
          sample_size_note: note || null,
        }),
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Save failed');
      }
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
      await load();
    } catch (e: any) {
      setErr(e.message);
    } finally {
      setSaving(false);
    }
  };

  const leagueName = (f: Fixture) => {
    if (Array.isArray(f.sports_leagues)) return f.sports_leagues[0]?.name || '—';
    return f.sports_leagues?.name || '—';
  };

  const hasH2H = (f: Fixture) => {
    const h2h = Array.isArray(f.sports_head_to_head) ? f.sports_head_to_head[0] : f.sports_head_to_head;
    return h2h && h2h.total_matches > 0;
  };

  return (
    <div className="space-y-6 max-w-[1500px] mx-auto h-[calc(100vh-100px)] flex flex-col">
      <div className="flex items-center justify-between shrink-0">
        <div>
          <h1 className="text-2xl font-black text-white flex items-center gap-3">
            <History className="text-amber-400" />
            Historical Vault
          </h1>
          <p className="text-sm text-white/40 mt-1">
            Store head-to-head records per fixture. Reuse in Match Analysis without extra API calls.
          </p>
        </div>
        <button
          onClick={load}
          className="flex items-center gap-2 px-4 py-2 bg-white/5 hover:bg-white/10 rounded-xl text-sm font-bold transition"
        >
          <RefreshCw size={16} className={loading ? 'animate-spin' : ''} /> Refresh
        </button>
      </div>

      <div className="flex-1 flex gap-6 min-h-0">
        {/* List */}
        <div className="w-1/3 glass-card flex flex-col overflow-hidden">
          <div className="p-4 border-b border-white/10 bg-black/20">
            <h2 className="text-xs font-bold uppercase tracking-wider text-white/50">Upcoming Fixtures</h2>
          </div>
          <div className="flex-1 overflow-y-auto p-2 space-y-1">
            {loading && fixtures.length === 0 ? (
              <div className="flex justify-center p-10"><Loader2 className="animate-spin text-amber-400" /></div>
            ) : fixtures.length === 0 ? (
              <div className="text-center text-white/30 text-sm py-8">No upcoming fixtures</div>
            ) : (
              fixtures.map(f => {
                const done = hasH2H(f);
                return (
                  <button
                    key={f.id}
                    onClick={() => pickFixture(f)}
                    className={`w-full text-left p-3 rounded-xl transition border ${
                      selected?.id === f.id
                        ? 'bg-amber-500/15 border-amber-500/40'
                        : 'bg-transparent border-transparent hover:bg-white/5'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs text-white/40">
                        {new Date(f.kickoff_at).toLocaleDateString([], { month: 'short', day: 'numeric' })} · {new Date(f.kickoff_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                      {done ? (
                        <span className="text-[10px] font-bold uppercase text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded">Saved</span>
                      ) : (
                        <span className="text-[10px] font-bold uppercase text-white/40 bg-white/5 px-2 py-0.5 rounded">Empty</span>
                      )}
                    </div>
                    <p className="font-bold text-sm text-white truncate">{f.home_team?.name}</p>
                    <p className="font-bold text-sm text-white truncate">{f.away_team?.name}</p>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Detail */}
        <div className="w-2/3 glass-card flex flex-col overflow-hidden">
          {!selected ? (
            <div className="flex-1 flex flex-col items-center justify-center text-white/30">
              <History size={48} className="mb-4 opacity-40" />
              <p>Select a fixture to view or enter H2H data</p>
            </div>
          ) : (
            <div className="flex-1 overflow-y-auto p-6 space-y-5">
              <div>
                <p className="text-xs text-white/40 font-bold uppercase tracking-wider">{leagueName(selected)}</p>
                <h2 className="text-xl font-black text-white mt-1">
                  {selected.home_team?.name} <span className="text-white/30 mx-2">vs</span> {selected.away_team?.name}
                </h2>
                <p className="text-xs text-white/40 mt-1">{new Date(selected.kickoff_at).toLocaleString()}</p>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <label className="block text-xs text-white/60">
                  Home Wins (H2H)
                  <input
                    type="number"
                    min="0"
                    value={homeWins}
                    onChange={e => setHomeWins(e.target.value)}
                    placeholder="0"
                    className="form-input mt-1"
                  />
                </label>
                <label className="block text-xs text-white/60">
                  Draws (H2H)
                  <input
                    type="number"
                    min="0"
                    value={draws}
                    onChange={e => setDraws(e.target.value)}
                    placeholder="0"
                    className="form-input mt-1"
                  />
                </label>
                <label className="block text-xs text-white/60">
                  Away Wins (H2H)
                  <input
                    type="number"
                    min="0"
                    value={awayWins}
                    onChange={e => setAwayWins(e.target.value)}
                    placeholder="0"
                    className="form-input mt-1"
                  />
                </label>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <label className="block text-xs text-white/60">
                  Total Goals (H2H sample)
                  <input
                    type="number"
                    min="0"
                    value={totalGoals}
                    onChange={e => setTotalGoals(e.target.value)}
                    placeholder="e.g. 18"
                    className="form-input mt-1"
                  />
                </label>
                <label className="block text-xs text-white/60">
                  BTTS Matches (H2H sample)
                  <input
                    type="number"
                    min="0"
                    value={bttsMatches}
                    onChange={e => setBttsMatches(e.target.value)}
                    placeholder="e.g. 5"
                    className="form-input mt-1"
                  />
                </label>
              </div>

              <label className="block text-xs text-white/60">
                Sample size note (optional)
                <input
                  type="text"
                  value={note}
                  onChange={e => setNote(e.target.value)}
                  placeholder="e.g. Only 3 H2H matches available"
                  className="form-input mt-1"
                />
              </label>

              {err && (
                <div className="p-3 bg-red-500/10 border border-red-500/30 rounded-xl text-sm text-red-300 flex items-center gap-2">
                  <AlertCircle size={16} /> {err}
                </div>
              )}

              <button
                onClick={save}
                disabled={saving}
                className="flex items-center gap-2 px-6 py-3 bg-amber-500 hover:bg-amber-400 text-black rounded-xl font-bold transition disabled:opacity-50"
              >
                {saving ? <Loader2 size={18} className="animate-spin" /> : saved ? <CheckCircle size={18} /> : <Save size={18} />}
                {saving ? 'Saving...' : saved ? 'Saved' : 'Save H2H'}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
