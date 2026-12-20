'use client';

import { useState, useEffect } from 'react';
import { Radio, Loader2, RefreshCw, Clock, MapPin } from 'lucide-react';

type LiveMatch = {
  id: string;
  kickoff_at: string;
  status: string;
  score_home: number;
  score_away: number;
  home_team: { name: string; logo_url?: string };
  away_team: { name: string; logo_url?: string };
  sports_leagues?: { name: string; country?: string } | Array<{ name: string; country?: string }>;
};

export default function LiveTrackerPage() {
  const [matches, setMatches] = useState<LiveMatch[]>([]);
  const [loading, setLoading] = useState(true);
  const [lastUpdate, setLastUpdate] = useState<Date | null>(null);

  const load = async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const res = await fetch('/api/admin/intelligence/live', { cache: 'no-store' });
      const data = await res.json();
      if (data.live) {
        setMatches(data.live);
        setLastUpdate(new Date());
      }
    } finally {
      if (!silent) setLoading(false);
    }
  };

  useEffect(() => {
    load();
    const interval = setInterval(() => load(true), 30000);
    return () => clearInterval(interval);
  }, []);

  const leagueOf = (m: LiveMatch) => {
    if (Array.isArray(m.sports_leagues)) return m.sports_leagues[0];
    return m.sports_leagues;
  };

  return (
    <div className="space-y-6 max-w-[1500px] mx-auto">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black text-white flex items-center gap-3">
            <Radio className="text-rose-400" />
            Live Tracker
          </h1>
          <p className="text-sm text-white/40 mt-1">
            {matches.length} match{matches.length === 1 ? '' : 'es'} in play
            {lastUpdate && ` · updated ${lastUpdate.toLocaleTimeString()}`}
          </p>
        </div>
        <button
          onClick={() => load()}
          className="flex items-center gap-2 px-4 py-2 bg-white/5 hover:bg-white/10 rounded-xl text-sm font-bold transition"
        >
          <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
          Refresh
        </button>
      </div>

      {loading && matches.length === 0 ? (
        <div className="flex justify-center py-12">
          <Loader2 className="animate-spin text-rose-400" />
        </div>
      ) : matches.length === 0 ? (
        <div className="glass-card p-10 text-center">
          <Radio size={48} className="mx-auto mb-4 text-white/20" />
          <p className="text-white/50 font-bold">No matches currently live</p>
          <p className="text-xs text-white/30 mt-1">
            Matches will appear here automatically when their status becomes live.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {matches.map(m => {
            const league = leagueOf(m);
            return (
              <div key={m.id} className="glass-card p-5 border-rose-500/20 bg-rose-500/[0.02]">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs font-bold uppercase tracking-wider text-rose-400 flex items-center gap-2">
                    <Radio size={12} className="animate-pulse" /> LIVE
                  </span>
                  <span className="text-xs text-white/40">
                    {league?.name}
                    {league?.country ? ` · ${league.country}` : ''}
                  </span>
                </div>

                <div className="grid grid-cols-3 items-center gap-3 py-2">
                  <div className="text-right">
                    <p className="text-sm font-bold text-white">{m.home_team?.name}</p>
                  </div>
                  <div className="text-center">
                    <p className="text-3xl font-black text-white tabular-nums">
                      {m.score_home} <span className="text-white/30">-</span> {m.score_away}
                    </p>
                  </div>
                  <div className="text-left">
                    <p className="text-sm font-bold text-white">{m.away_team?.name}</p>
                  </div>
                </div>

                <div className="flex items-center justify-center gap-4 mt-3 text-xs text-white/40">
                  <span className="flex items-center gap-1">
                    <Clock size={11} /> {new Date(m.kickoff_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                  <span className="flex items-center gap-1">
                    <MapPin size={11} /> {new Date(m.kickoff_at).toLocaleDateString([], { month: 'short', day: 'numeric' })}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
