'use client';

import { useState, useEffect } from 'react';
import { BrainCircuit, Loader2, RefreshCw, BarChart2, ShieldAlert, Cpu, Save, Pencil } from 'lucide-react';
import AddPickPanel from '@/components/admin/AddPickPanel';

type Match = {
  id: string;
  kickoff_at: string;
  status: string;
  home_team: { name: string; logo_url: string };
  away_team: { name: string; logo_url: string };
  sports_ai_analysis: Array<{
    home_prob: number;
    draw_prob: number;
    away_prob: number;
    confidence_score: number;
    analysis_text: string;
    model_id: string;
  }>;
};

export default function MatchAnalysisPage() {
  const [matches, setMatches] = useState<Match[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedMatch, setSelectedMatch] = useState<Match | null>(null);
  const [mode, setMode] = useState<'manual' | 'ai'>('manual');

  const loadMatches = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/intelligence/matches', { cache: 'no-store' });
      const data = await res.json();
      if (data.matches) {
        setMatches(data.matches);
        if (!selectedMatch && data.matches.length > 0) {
          const firstAnalysed = data.matches.find((m: Match) => m.sports_ai_analysis?.length > 0);
          setSelectedMatch(firstAnalysed || data.matches[0]);
        } else if (selectedMatch) {
          const updated = data.matches.find((m: Match) => m.id === selectedMatch.id);
          if (updated) setSelectedMatch(updated);
        }
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadMatches(); }, []);

  return (
    <div className="space-y-6 max-w-[1400px] mx-auto h-[calc(100vh-100px)] flex flex-col">
      <div className="flex items-center justify-between shrink-0">
        <div>
          <h1 className="text-2xl font-black text-white flex items-center gap-3">
            <BrainCircuit className="text-indigo-400" />
            Match Analysis
          </h1>
          <p className="text-sm text-white/40 mt-1">
            Manual entry or AI-powered analysis — both save to the same table.
          </p>
        </div>
        <button onClick={loadMatches} className="flex items-center gap-2 px-4 py-2 bg-white/5 hover:bg-white/10 rounded-xl text-sm font-bold transition">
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
            {loading && matches.length === 0 ? (
              <div className="flex justify-center p-10"><Loader2 className="animate-spin text-indigo-400" /></div>
            ) : (
              matches.map(m => {
                const hasAnalysis = m.sports_ai_analysis && m.sports_ai_analysis.length > 0;
                const model = hasAnalysis ? m.sports_ai_analysis[0].model_id : null;
                return (
                  <button
                    key={m.id}
                    onClick={() => setSelectedMatch(m)}
                    className={`w-full text-left p-3 rounded-xl transition border ${
                      selectedMatch?.id === m.id ? 'bg-indigo-500/20 border-indigo-500/40' : 'bg-transparent border-transparent hover:bg-white/5'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs text-white/40">
                        {new Date(m.kickoff_at).toLocaleDateString([], { month: 'short', day: 'numeric' })} · {new Date(m.kickoff_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                      {hasAnalysis ? (
                        <span className="text-[10px] font-bold uppercase text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded">
                          {model === 'manual' ? 'Manual' : 'AI'}
                        </span>
                      ) : (
                        <span className="text-[10px] font-bold uppercase text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded">Pending</span>
                      )}
                    </div>
                    <p className="font-bold text-sm text-white truncate">{m.home_team?.name}</p>
                    <p className="font-bold text-sm text-white truncate">{m.away_team?.name}</p>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Details */}
        <div className="w-2/3 glass-card flex flex-col overflow-hidden">
          {!selectedMatch ? (
            <div className="flex-1 flex flex-col items-center justify-center text-white/30">
              <BrainCircuit size={48} className="mb-4 opacity-50" />
              <p>Select a match to view or add analysis</p>
            </div>
          ) : selectedMatch.sports_ai_analysis &&
              selectedMatch.sports_ai_analysis.length > 0 &&
              selectedMatch.sports_ai_analysis[0] ? (
            <AnalysisView
              match={selectedMatch}
              analysis={selectedMatch.sports_ai_analysis[0]}
              onReanalyse={() => {
                // Toggle back to form — clear analysis status so user can pick manual or AI
                setMode('manual');
                // We keep the analysis; user can just edit values by switching to form.
                // For now, re-analyse triggers reload after save.
              }}
            />
          ) : (
            <>
              {/* Tabs */}
              <div className="flex border-b border-white/10">
                <button
                  onClick={() => setMode('manual')}
                  className={`flex-1 py-3 text-xs font-bold uppercase tracking-wider transition ${
                    mode === 'manual'
                      ? 'text-indigo-400 border-b-2 border-indigo-500'
                      : 'text-white/40 hover:text-white/70'
                  }`}
                >
                  <Pencil size={14} className="inline mr-2" />
                  Manual Entry
                </button>
                <button
                  onClick={() => setMode('ai')}
                  className={`flex-1 py-3 text-xs font-bold uppercase tracking-wider transition ${
                    mode === 'ai'
                      ? 'text-indigo-400 border-b-2 border-indigo-500'
                      : 'text-white/40 hover:text-white/70'
                  }`}
                >
                  <Cpu size={14} className="inline mr-2" />
                  AI Analysis
                </button>
              </div>

              <div className="p-4">
                <AddPickPanel
                  fixtureId={selectedMatch.id}
                  homeTeam={selectedMatch.home_team?.name || ''}
                  awayTeam={selectedMatch.away_team?.name || ''}
                />
              </div>
              {mode === 'manual' ? (
                <ManualEntry match={selectedMatch} onSaved={loadMatches} />
              ) : (
                <AiEntry match={selectedMatch} onSaved={loadMatches} />
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function ManualEntry({ match, onSaved }: { match: Match, onSaved: () => void }) {
  const [homeProb, setHomeProb] = useState('40');
  const [drawProb, setDrawProb] = useState('30');
  const [awayProb, setAwayProb] = useState('30');
  const [confidence, setConfidence] = useState('70');
  const [overview, setOverview] = useState('');
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const handleSave = async () => {
    const sum = Number(homeProb) + Number(drawProb) + Number(awayProb);
    if (Math.abs(sum - 100) > 0.5) {
      setErr(`Probabilities must sum to 100. Currently: ${sum}`);
      return;
    }
    setErr(null);
    setSaving(true);
    try {
      const res = await fetch('/api/admin/intelligence/manual-analyse', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fixtureId: match.id,
          home_prob: Number(homeProb),
          draw_prob: Number(drawProb),
          away_prob: Number(awayProb),
          confidence_score: Number(confidence),
          analysis_text: { match_overview: overview || 'Manual analysis' },
        }),
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Save failed');
      }
      onSaved();
    } catch (e: any) {
      setErr(e.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex-1 overflow-y-auto p-6 space-y-4">
      <h2 className="text-xl font-black text-white">
        {match.home_team.name} vs {match.away_team.name}
      </h2>
      <p className="text-xs text-white/40 mb-4">
        Enter your manual probability analysis. No Gemini call. Saved instantly.
      </p>

      <div className="grid grid-cols-3 gap-3">
        <label className="block text-xs text-white/60">
          Home Win %
          <input
            type="number"
            value={homeProb}
            onChange={e => setHomeProb(e.target.value)}
            className="form-input mt-1"
          />
        </label>
        <label className="block text-xs text-white/60">
          Draw %
          <input
            type="number"
            value={drawProb}
            onChange={e => setDrawProb(e.target.value)}
            className="form-input mt-1"
          />
        </label>
        <label className="block text-xs text-white/60">
          Away Win %
          <input
            type="number"
            value={awayProb}
            onChange={e => setAwayProb(e.target.value)}
            className="form-input mt-1"
          />
        </label>
      </div>

      <label className="block text-xs text-white/60 mt-4">
        Confidence (0-100)
        <input
          type="number"
          value={confidence}
          onChange={e => setConfidence(e.target.value)}
          className="form-input mt-1"
        />
      </label>

      <label className="block text-xs text-white/60 mt-4">
        Overview text
        <textarea
          value={overview}
          onChange={e => setOverview(e.target.value)}
          rows={4}
          className="form-input mt-1"
          placeholder="Type your manual reasoning..."
        />
      </label>

      {err && (
        <div className="p-3 bg-red-500/10 border border-red-500/30 rounded-xl text-sm text-red-300">
          {err}
        </div>
      )}

      <button
        onClick={handleSave}
        disabled={saving}
        className="mt-4 flex items-center gap-2 px-6 py-3 bg-indigo-500 hover:bg-indigo-400 text-white rounded-xl font-bold transition disabled:opacity-50"
      >
        {saving ? <Loader2 className="animate-spin" size={18} /> : <Save size={18} />}
        {saving ? 'Saving...' : 'Save Manual Analysis'}
      </button>
    </div>
  );
}

function AiEntry({ match, onSaved }: { match: Match, onSaved: () => void }) {
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const handleRun = async () => {
    setErr(null);
    setLoading(true);
    try {
      const res = await fetch('/api/admin/intelligence/analyse', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fixtureId: match.id }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error('Analysis temporarily unavailable. Please try again shortly.');
      }
      onSaved();
    } catch (e: any) {
      setErr(e.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex-1 flex flex-col items-center justify-center text-center p-8">
      <ShieldAlert size={48} className="mb-4 text-indigo-400/50" />
      <h3 className="text-lg font-bold text-white mb-2">AI-Powered Analysis</h3>
      <p className="text-sm text-white/40 max-w-md mb-6">
        Generate a detailed statistical report for this fixture.
      </p>
      {err && (
        <div className="p-3 mb-4 bg-red-500/10 border border-red-500/30 rounded-xl text-sm text-red-300 max-w-md">
          {err}
        </div>
      )}
      <button
        onClick={handleRun}
        disabled={loading}
        className="flex items-center gap-2 px-6 py-3 bg-indigo-500 hover:bg-indigo-400 text-white rounded-xl font-bold transition disabled:opacity-50"
      >
        {loading ? <Loader2 className="animate-spin" size={18} /> : <Cpu size={18} />}
        {loading ? 'Analysing...' : 'Analyse This Match Now'}
      </button>
    </div>
  );
}

function AnalysisView({ match, analysis, onReanalyse }: { match: Match, analysis: any, onReanalyse: () => void }) {
  if (!analysis) {
    return <div className="p-6 text-red-400">Analysis data missing.</div>;
  }

  let parsed: any = {};
  try {
    parsed = JSON.parse(analysis.analysis_text);
  } catch (e) {
    parsed = { match_overview: analysis.analysis_text };
  }

  return (
    <div className="flex-1 overflow-y-auto p-6 space-y-6">
      <div className="text-center pb-6 border-b border-white/10">
        <h2 className="text-2xl font-black text-white">
          {match.home_team?.name} <span className="text-white/30 text-lg mx-2">vs</span> {match.away_team?.name}
        </h2>
        <p className="text-xs text-white/40 mt-2">
          Model: <span className="text-indigo-400 font-mono">{analysis.model_id}</span> · Confidence:{' '}
          <span className="text-emerald-400 font-bold">{analysis.confidence_score}%</span>
        </p>
      </div>

      <AddPickPanel
        fixtureId={match.id}
        homeTeam={match.home_team?.name || ''}
        awayTeam={match.away_team?.name || ''}
      />

      <div>
        <h3 className="text-xs font-bold uppercase tracking-wider text-white/50 mb-4 flex items-center gap-2">
          <BarChart2 size={14} /> Win Probabilities
        </h3>
        <div className="flex h-4 rounded-full overflow-hidden mb-2">
          <div style={{ width: `${analysis.home_prob}%` }} className="bg-blue-500" />
          <div style={{ width: `${analysis.draw_prob}%` }} className="bg-white/20" />
          <div style={{ width: `${analysis.away_prob}%` }} className="bg-purple-500" />
        </div>
        <div className="flex justify-between text-sm font-bold">
          <span className="text-blue-400">Home {analysis.home_prob}%</span>
          <span className="text-white/40">Draw {analysis.draw_prob}%</span>
          <span className="text-purple-400">Away {analysis.away_prob}%</span>
        </div>
      </div>

      <div className="space-y-4">
        <AnalysisBlock title="Match Overview" text={parsed.match_overview} />
        <AnalysisBlock title="Home Team" text={parsed.home_team_analysis} />
        <AnalysisBlock title="Away Team" text={parsed.away_team_analysis} />
        <AnalysisBlock title="Head-to-Head" text={parsed.historical_comparison} />
        <AnalysisBlock title="Goals Analysis" text={parsed.goals_analysis} />
      </div>

      {parsed.risk_factors && (
        <div className="p-4 bg-red-500/10 border border-red-500/20 rounded-xl">
          <h3 className="text-xs font-bold uppercase tracking-wider text-red-400 mb-2 flex items-center gap-2">
            <ShieldAlert size={14} /> Risk Factors
          </h3>
          <p className="text-sm text-white/70">{parsed.risk_factors}</p>
        </div>
      )}
    </div>
  );
}

function AnalysisBlock({ title, text }: { title: string, text?: string }) {
  if (!text) return null;
  return (
    <div className="p-4 bg-white/[0.02] border border-white/5 rounded-xl">
      <h4 className="text-xs font-bold uppercase tracking-wider text-indigo-400 mb-1">{title}</h4>
      <p className="text-sm text-white/70 leading-relaxed">{text}</p>
    </div>
  );
}


