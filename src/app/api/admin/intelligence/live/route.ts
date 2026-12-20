import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { assertAdmin } from '@/lib/auth/assert-admin';

export async function GET() {
  try {
    await assertAdmin();
    const { data, error } = await supabaseAdmin
      .from('sports_fixtures')
      .select(`
        id, kickoff_at, status, score_home, score_away,
        home_team:sports_teams!home_team_id(name, logo_url),
        away_team:sports_teams!away_team_id(name, logo_url),
        sports_leagues!league_id(name, country)
      `)
      .eq('status', 'live')
      .order('kickoff_at', { ascending: true })
      .limit(100);

    if (error) throw error;
    return NextResponse.json({ live: data || [] });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 401 });
  }
}
