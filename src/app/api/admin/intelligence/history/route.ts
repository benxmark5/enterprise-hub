import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { assertAdmin } from '@/lib/auth/assert-admin';

// GET — list upcoming fixtures with any stored H2H/form
export async function GET() {
  try {
    await assertAdmin();
    const now = new Date().toISOString();

    const { data, error } = await supabaseAdmin
      .from('sports_fixtures')
      .select(`
        id, kickoff_at, status,
        home_team:sports_teams!home_team_id(name, logo_url),
        away_team:sports_teams!away_team_id(name, logo_url),
        sports_leagues!league_id(name),
        sports_head_to_head(*)
      `)
      .gte('kickoff_at', now)
      .order('kickoff_at', { ascending: true })
      .limit(50);

    if (error) throw error;
    return NextResponse.json({ fixtures: data || [] });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 401 });
  }
}

// POST — save H2H for a fixture
export async function POST(req: Request) {
  try {
    await assertAdmin();
    const body = await req.json();
    const {
      fixture_id, home_wins, draws, away_wins, total_goals, btts_matches, sample_size_note
    } = body;

    if (!fixture_id) {
      return NextResponse.json({ error: 'fixture_id is required' }, { status: 400 });
    }

    const total_matches = Number(home_wins || 0) + Number(draws || 0) + Number(away_wins || 0);

    const { data, error } = await supabaseAdmin
      .from('sports_head_to_head')
      .upsert(
        {
          fixture_id,
          home_wins: Number(home_wins || 0),
          draws: Number(draws || 0),
          away_wins: Number(away_wins || 0),
          total_matches,
          total_goals: Number(total_goals || 0),
          btts_matches: Number(btts_matches || 0),
          sample_size_note: sample_size_note || null,
          source: 'manual',
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'fixture_id' }
      )
      .select()
      .single();

    if (error) throw error;
    return NextResponse.json({ success: true, h2h: data });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
