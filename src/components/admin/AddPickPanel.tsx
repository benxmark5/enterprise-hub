'use client';

import { useState } from 'react';
import { Target, Loader2, CheckCircle } from 'lucide-react';

type Props = {
  fixtureId: string;
  homeTeam: string;
  awayTeam: string;
  onSaved?: () => void;
};

const PICK_TYPES = [
  { value: '1x2', label: '1X2 (Match Result)' },
  { value: 'over_under', label: 'Over / Under Goals' },
  { value: 'btts', label: 'Both Teams To Score' },
];

const VALUES_BY_TYPE: Record<string, { value: string; label: string }[]> = {
  '1x2': [
    { value: 'home', label: 'Home Win' },
    { value: 'draw', label: 'Draw' },
    { value: 'away', label: 'Away Win' },
  ],
  over_under: [
    { value: 'over_2.5', label: 'Over 2.5 Goals' },
    { value: 'under_2.5', label: 'Under 2.5 Goals' },
  ],
  btts: [
    { value: 'yes', label: 'Both Teams To Score' },
    { value: 'no', label: 'Not Both To Score' },
  ],
};

export default function AddPickPanel({ fixtureId, homeTeam, awayTeam, onSaved }: Props) {
  const [pickType, setPickType] = useState('1x2');
  const [pickValue, setPickValue] = useState('home');
  const [odds, setOdds] = useState('');
  const [confidence, setConfidence] = useState('');
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const values = VALUES_BY_TYPE[pickType] || [];

  const handleTypeChange = (t: string) => {
    setPickType(t);
    const nextValues = VALUES_BY_TYPE[t] || [];
    setPickValue(nextValues[0]?.value || '');
  };

  const handleSave = async () => {
    setErr(null);
    setSaving(true);
    try {
      const res = await fetch('/api/admin/intelligence/predictions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fixture_id: fixtureId,
          pick_type: pickType,
          pick_value: pickValue,
          odds: odds ? Number(odds) : null,
          confidence: confidence ? Number(confidence) : null,
          note: note || null,
        }),
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Save failed');
      }
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
      onSaved?.();
    } catch (e: any) {
      setErr(e.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="p-5 bg-indigo-500/[0.03] border border-indigo-500/20 rounded-xl space-y-3">
      <div className="flex items-center gap-2 mb-1">
        <Target size={16} className="text-indigo-400" />
        <h4 className="text-xs font-bold uppercase tracking-wider text-indigo-300">
          Add Prediction
        </h4>
      </div>
      <p className="text-xs text-white/40">
        {homeTeam} vs {awayTeam}
      </p>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <label className="block text-xs text-white/60">
          Market
          <select
            value={pickType}
            onChange={e => handleTypeChange(e.target.value)}
            className="form-input mt-1"
          >
            {PICK_TYPES.map(t => (
              <option key={t.value} value={t.value}>{t.label}</option>
            ))}
          </select>
        </label>

        <label className="block text-xs text-white/60">
          Selection
          <select
            value={pickValue}
            onChange={e => setPickValue(e.target.value)}
            className="form-input mt-1"
          >
            {values.map(v => (
              <option key={v.value} value={v.value}>{v.label}</option>
            ))}
          </select>
        </label>

        <label className="block text-xs text-white/60">
          Odds (optional)
          <input
            type="number"
            step="0.01"
            min="1"
            value={odds}
            onChange={e => setOdds(e.target.value)}
            placeholder="e.g. 1.75"
            className="form-input mt-1"
          />
        </label>

        <label className="block text-xs text-white/60">
          Confidence % (optional)
          <input
            type="number"
            min="0"
            max="100"
            value={confidence}
            onChange={e => setConfidence(e.target.value)}
            placeholder="e.g. 70"
            className="form-input mt-1"
          />
        </label>
      </div>

      <label className="block text-xs text-white/60">
        Note (optional)
        <textarea
          value={note}
          onChange={e => setNote(e.target.value)}
          rows={2}
          className="form-input mt-1"
          placeholder="Reasoning for this pick..."
        />
      </label>

      {err && (
        <div className="p-2 bg-red-500/10 border border-red-500/30 rounded text-xs text-red-300">
          {err}
        </div>
      )}

      <button
        onClick={handleSave}
        disabled={saving || !pickValue}
        className="flex items-center gap-2 px-4 py-2 bg-indigo-500 hover:bg-indigo-400 text-white rounded-lg text-xs font-bold transition disabled:opacity-50"
      >
        {saving ? (
          <Loader2 size={14} className="animate-spin" />
        ) : saved ? (
          <CheckCircle size={14} />
        ) : (
          <Target size={14} />
        )}
        {saving ? 'Saving...' : saved ? 'Saved' : 'Save Prediction'}
      </button>
    </div>
  );
}
