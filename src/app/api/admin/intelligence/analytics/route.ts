import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { assertAdmin } from '@/lib/auth/assert-admin';

export async function GET() {
  try {
    await assertAdmin();
    const now = new Date().toISOString();

    const { count: totalFixtures } = await supabaseAdmin
      .from('sports_fixtures').select('*', { count: 'exact', head: true }).gte('kickoff_at', now);

    const { count: analysedCount } = await supabaseAdmin
      .from('sports_ai_analysis').select('*', { count: 'exact', head: true });

    const { count: liveCount } = await supabaseAdmin
      .from('sports_fixtures').select('*', { count: 'exact', head: true }).eq('status', 'live').gte('kickoff_at', now);

    const { count: finishedCount } = await supabaseAdmin
      .from('sports_fixtures').select('*', { count: 'exact', head: true }).eq('status', 'finished').gte('kickoff_at', now);

    const { data: preds } = await supabaseAdmin
      .from('sports_predictions').select('result, confidence');

    const correct = (preds || []).filter(p => p.result === 'correct').length;
    const incorrect = (preds || []).filter(p => p.result === 'incorrect').length;
    const pending = (preds || []).filter(p => p.result === 'pending').length;
    const decided = correct + incorrect;
    const accuracy = decided === 0 ? 0 : Math.round((correct / decided) * 100);

    const { data: leagueData } = await supabaseAdmin
      .from('sports_fixtures').select('league_id, sports_leagues(name)').gte('kickoff_at', now);

    const leagueCounts: Record<string, number> = {};
    for (const row of leagueData || []) {
      const name = (row as any).sports_leagues?.name || 'Unknown';
      leagueCounts[name] = (leagueCounts[name] || 0) + 1;
    }
    const fixturesByLeague = Object.entries(leagueCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8)
      .map(([name, value]) => ({ name, value }));

    const { data: analyses } = await supabaseAdmin
      .from('sports_ai_analysis').select('home_prob, draw_prob, away_prob');

    let homeStrong = 0, drawStrong = 0, awayStrong = 0;
    for (const a of analyses || []) {
      const h = Number(a.home_prob), d = Number(a.draw_prob), w = Number(a.away_prob);
      const max = Math.max(h, d, w);
      if (max === h) homeStrong++;
      else if (max === d) drawStrong++;
      else awayStrong++;
    }

    const accuracySplit = [
      { name: 'Correct', value: correct },
      { name: 'Incorrect', value: incorrect },
      { name: 'Pending', value: pending },
    ];

    const { data: fixtureDates } = await supabaseAdmin
      .from('sports_fixtures').select('kickoff_at').gte('kickoff_at', now);
    const dayCounts: Record<string, number> = {};
    const today = new Date();
    for (let i = 13; i >= 0; i--) {
      const d = new Date(today); d.setDate(d.getDate() - i);
      dayCounts[d.toISOString().slice(0, 10)] = 0;
    }
    for (const f of fixtureDates || []) {
      const day = (f.kickoff_at || '').slice(0, 10);
      if (day in dayCounts) dayCounts[day]++;
    }
    const fixturesPerDay = Object.entries(dayCounts).map(([day, fixtures]) => ({
      day: day.slice(5), fixtures,
    }));

    const buckets = [
      { label: '0-40', correct: 0, incorrect: 0 },
      { label: '41-60', correct: 0, incorrect: 0 },
      { label: '61-80', correct: 0, incorrect: 0 },
      { label: '81-100', correct: 0, incorrect: 0 },
    ];
    for (const p of preds || []) {
      if (p.confidence == null) continue;
      let idx = 0;
      if (p.confidence > 80) idx = 3;
      else if (p.confidence > 60) idx = 2;
      else if (p.confidence > 40) idx = 1;
      if (p.result === 'correct') buckets[idx].correct++;
      else if (p.result === 'incorrect') buckets[idx].incorrect++;
    }
    const accuracyByConfidence = buckets.map(b => ({
      label: b.label,
      accuracy: b.correct + b.incorrect === 0 ? 0 : Math.round((b.correct / (b.correct + b.incorrect)) * 100),
      total: b.correct + b.incorrect,
    }));

    return NextResponse.json({
      kpi: {
        totalFixtures: totalFixtures || 0,
        analysed: analysedCount || 0,
        live: liveCount || 0,
        finished: finishedCount || 0,
        predictions: { total: (preds || []).length, correct, incorrect, pending, accuracy },
      },
      charts: {
        fixturesByLeague,
        outcomeSplit: [
          { name: 'Home Win', value: homeStrong },
          { name: 'Draw', value: drawStrong },
          { name: 'Away Win', value: awayStrong },
        ],
        accuracySplit,
        fixturesPerDay,
        accuracyByConfidence,
      },
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 401 });
  }
}
