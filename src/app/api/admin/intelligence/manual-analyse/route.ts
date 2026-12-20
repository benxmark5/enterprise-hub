import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { assertAdmin } from '@/lib/auth/assert-admin';

export async function POST(req: Request) {
  try {
    await assertAdmin();
    const { fixtureId, home_prob, draw_prob, away_prob, confidence_score, analysis_text, risk_factors } = await req.json();

    if (!fixtureId) return NextResponse.json({ error: 'fixtureId required' }, { status: 400 });

    const { error } = await supabaseAdmin.from('sports_ai_analysis').insert({
      fixture_id: fixtureId,
      home_prob,
      draw_prob,
      away_prob,
      confidence_score,
      analysis_text: JSON.stringify(analysis_text || { match_overview: 'Manual entry' }),
      model_id: 'manual',
      risk_factors: risk_factors || 'Manual input',
    });

    if (error) throw error;
    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
