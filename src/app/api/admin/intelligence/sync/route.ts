import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { assertAdmin } from '@/lib/auth/assert-admin';
import axios from 'axios';

const BASE_URL = 'https://v3.football.api-sports.io';
const API_KEY = process.env.API_FOOTBALL_KEY;

export async function POST(req: Request) {
  try {
    await assertAdmin();

    const { data: settings } = await supabaseAdmin.from('sports_engine_settings').select('status').limit(1).single();
    if (settings?.status !== 'running') {
      return NextResponse.json({ error: 'Engine is not running' }, { status: 400 });
    }

    await supabaseAdmin.from('sports_automation_logs').insert({
      job_type: 'fixture_scan',
      status: 'info',
      message: 'Starting manual fixture discovery scan for TODAY...',
    });

    // Fetch TODAY's date
    const today = new Date().toISOString().split('T')[0];
    
    console.log(`[Sync Route] Calling API-Football for date: ${today}`);
    
    const res = await axios.get(`${BASE_URL}/fixtures?date=${today}`, {
      headers: { 'x-apisports-key': API_KEY },
      timeout: 15000,
    });

    await supabaseAdmin.from('sports_api_usage').insert({
      provider: 'api-football',
      endpoint: 'fixtures',
      status_code: res.status,
    });

    if (res.status !== 200) throw new Error(`API-Football error: ${res.statusText}`);

    const fixtures = res.data.response || [];
    let processedCount = 0;

    for (const f of fixtures) {
      const { data: leagueData } = await supabaseAdmin.from('sports_leagues').upsert({
        provider_id: f.league.id, name: f.league.name, country: f.league.country, logo_url: f.league.logo,
      }, { onConflict: 'provider_id' }).select('id').single();

      const { data: homeTeam } = await supabaseAdmin.from('sports_teams').upsert({
        provider_id: f.teams.home.id, name: f.teams.home.name, logo_url: f.teams.home.logo,
      }, { onConflict: 'provider_id' }).select('id').single();

      const { data: awayTeam } = await supabaseAdmin.from('sports_teams').upsert({
        provider_id: f.teams.away.id, name: f.teams.away.name, logo_url: f.teams.away.logo,
      }, { onConflict: 'provider_id' }).select('id').single();

      if (leagueData && homeTeam && awayTeam) {
        await supabaseAdmin.from('sports_fixtures').upsert({
          provider_id: f.fixture.id,
          league_id: leagueData.id,
          home_team_id: homeTeam.id,
          away_team_id: awayTeam.id,
          kickoff_at: f.fixture.date,
          status: f.fixture.status.short === 'NS' ? 'scheduled' : ['1H', '2H', 'HT', 'ET', 'P'].includes(f.fixture.status.short) ? 'live' : 'finished',
          score_home: f.goals.home ?? 0,
          score_away: f.goals.away ?? 0,
          updated_at: new Date().toISOString(),
        }, { onConflict: 'provider_id' });
        processedCount++;
      }
    }

    await supabaseAdmin.from('sports_automation_logs').insert({
      job_type: 'fixture_scan',
      status: 'success',
      message: `Successfully processed ${processedCount} fixtures for today (${today}).`,
    });

    return NextResponse.json({ success: true, count: processedCount });
  } catch (err: any) {
    await supabaseAdmin.from('sports_automation_logs').insert({
      job_type: 'fixture_scan', status: 'error', message: err.message || 'Unknown error during scan',
    });
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
