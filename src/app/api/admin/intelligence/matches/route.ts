import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { assertAdmin } from '@/lib/auth/assert-admin';

export async function GET() {
  try {
    await assertAdmin();
    
    const now = new Date().toISOString();

    const { data: matches, error } = await supabaseAdmin
      .from('sports_fixtures')
      .select(`
        id, kickoff_at, status, score_home, score_away,
        home_team:sports_teams!home_team_id(name, logo_url),
        away_team:sports_teams!away_team_id(name, logo_url),
        sports_ai_analysis(
          home_prob, draw_prob, away_prob, confidence_score, 
          analysis_text, model_id, created_at
        )
      `)
      .gte('kickoff_at', now)          // <-- ONLY upcoming
      .order('kickoff_at', { ascending: true })
      .limit(50);

    if (error) throw error;
    return NextResponse.json({ matches: matches || [] });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 401 });
  }
}
