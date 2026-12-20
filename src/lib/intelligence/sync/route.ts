import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { assertAdmin } from '@/lib/auth/assert-admin';
import axios from 'axios';

const BASE_URL = 'https://v3.football.api-sports.io';
const API_KEY = process.env.API_FOOTBALL_KEY;

export async function POST() {
  try {
    await assertAdmin();

    // 1. Verify Engine is Running
    const { data: settings } = await supabaseAdmin
      .from('sports_engine_settings')
      .select('status')
      .limit(1)
      .single();

    if (settings?.status !== 'running') {
      return NextResponse.json({ error: 'Engine is not running' }, { status: 400 });
    }

    // 2. Log the start of the scan
    await supabaseAdmin.from('sports_automation_logs').insert({
      job_type: 'fixture_scan',
      status: 'info',
      message: 'Starting manual fixture discovery scan...',
    });

    // 3. Fetch fixtures for today from API-Football
    const today = new Date().toISOString().split('T')[0]; // YYYY-MM-DD
    const res = await axios.get(`${BASE_URL}/fixtures?date=${today}`, {
      headers: { 'x-apisports-key': API_KEY },
    });

    // 4. Log API Usage
    await supabaseAdmin.from('sports_api_usage').insert({
      provider: 'api-football',
      endpoint: 'fixtures',
      status_code: res.status,
    });

    if (res.status !== 200) {
      throw new Error(`API-Football error: ${res.statusText}`);
    }

    const fixtures = res.data.response;
    let processedCount = 0;

    // 5. Process and Upsert Data
    for (const f of fixtures) {
      // Upsert League
      const { data: leagueData } = await supabaseAdmin
        .from('sports_leagues')
        .upsert({
          provider_id: f.league.id,
          name: f.league.name,
          country: f.league.country,
          logo_url: f.league.logo,
        }, { onConflict: 'provider_id' })
        .select('id')
        .single();

      // Upsert Home Team
      const { data: homeTeam } = await supabaseAdmin
        .from('sports_teams')
        .upsert({
          provider_id: f.teams.home.id,
          name: f.teams.home.name,
          logo_url: f.teams.home.logo,
        }, { onConflict: 'provider_id' })
        .select('id')
        .single();

      // Upsert Away Team
      const { data: awayTeam } = await supabaseAdmin
        .from('sports_teams')
        .upsert({
          provider_id: f.teams.away.id,
          name: f.teams.away.name,
          logo_url: f.teams.away.logo,
        }, { onConflict: 'provider_id' })
        .select('id')
        .single();

      if (leagueData && homeTeam && awayTeam) {
        // Upsert Fixture
        await supabaseAdmin
          .from('sports_fixtures')
          .upsert({
            provider_id: f.fixture.id,
            league_id: leagueData.id,
            home_team_id: homeTeam.id,
            away_team_id: awayTeam.id,
            kickoff_at: f.fixture.date,
            status: f.fixture.status.short === 'NS' ? 'scheduled' : 
                    ['1H', '2H', 'HT', 'ET', 'P'].includes(f.fixture.status.short) ? 'live' : 'finished',
            score_home: f.goals.home ?? 0,
            score_away: f.goals.away ?? 0,
            updated_at: new Date().toISOString(),
          }, { onConflict: 'provider_id' });
        
        processedCount++;
      }
    }

    // 6. Log success
    await supabaseAdmin.from('sports_automation_logs').insert({
      job_type: 'fixture_scan',
      status: 'success',
      message: `Successfully processed ${processedCount} fixtures for ${today}.`,
    });

    return NextResponse.json({ success: true, count: processedCount });

  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown error during scan';

    // Log error to DB if possible
    await supabaseAdmin.from('sports_automation_logs').insert({
      job_type: 'fixture_scan',
      status: 'error',
      message,
    });
    return NextResponse.json({ error: message }, { status: 500 });
  }
}