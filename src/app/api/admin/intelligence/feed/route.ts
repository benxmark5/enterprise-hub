import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { assertAdmin } from '@/lib/auth/assert-admin';
import { parseRawInput, pseudoProviderId } from '@/lib/intelligence/parser';

export async function POST(req: Request) {
  try {
    await assertAdmin();
    const { rawData } = await req.json();

    if (!rawData || typeof rawData !== 'string' || rawData.trim().length < 5) {
      return NextResponse.json({ error: 'Please paste some raw match data.' }, { status: 400 });
    }

    const { matches, format } = parseRawInput(rawData);

    if (matches.length === 0) {
      return NextResponse.json(
        { error: 'Could not detect any matches. Please check your format.' },
        { status: 400 }
      );
    }

    await supabaseAdmin.from('sports_automation_logs').insert({
      job_type: 'data_feeder',
      status: 'info',
      message: `Manual feeder parsed ${matches.length} matches via "${format}" parser.`,
    });

    let insertedCount = 0;
    const errors: string[] = [];

    for (const m of matches) {
      try {
        if (!m.kickoff_at) {
          throw new Error('Missing kickoff date/time');
        }

        // 1. League: match by name, else insert
        const leagueName = m.competition || 'Unknown League';
        const countryName = m.country || 'International';

        let { data: leagueData } = await supabaseAdmin
          .from('sports_leagues')
          .select('id')
          .eq('name', leagueName)
          .limit(1)
          .maybeSingle();

        if (!leagueData) {
          const { data: newLeague, error: leagueErr } = await supabaseAdmin
            .from('sports_leagues')
            .insert({
              provider_id: pseudoProviderId({ home_team: leagueName, away_team: countryName, kickoff_at: null }),
              name: leagueName,
              country: countryName,
              logo_url: null,
            })
            .select('id')
            .single();
          if (leagueErr) throw leagueErr;
          leagueData = newLeague;
        }

        // 2. Home team
        let { data: homeTeam } = await supabaseAdmin
          .from('sports_teams')
          .select('id')
          .eq('name', m.home_team)
          .limit(1)
          .maybeSingle();

        if (!homeTeam) {
          const { data: newTeam, error: teamErr } = await supabaseAdmin
            .from('sports_teams')
            .insert({
              provider_id: pseudoProviderId({ home_team: m.home_team, away_team: '', kickoff_at: null }),
              name: m.home_team,
              logo_url: m.home_logo_url || null,
            })
            .select('id')
            .single();
          if (teamErr) throw teamErr;
          homeTeam = newTeam;
        }

        // 3. Away team
        let { data: awayTeam } = await supabaseAdmin
          .from('sports_teams')
          .select('id')
          .eq('name', m.away_team)
          .limit(1)
          .maybeSingle();

        if (!awayTeam) {
          const { data: newTeam, error: teamErr } = await supabaseAdmin
            .from('sports_teams')
            .insert({
              provider_id: pseudoProviderId({ home_team: m.away_team, away_team: '', kickoff_at: null }),
              name: m.away_team,
              logo_url: m.away_logo_url || null,
            })
            .select('id')
            .single();
          if (teamErr) throw teamErr;
          awayTeam = newTeam;
        }

        // 4. Fixture — deterministic provider_id so re-pasting the same match doesn't duplicate
        const { error: fixtureErr } = await supabaseAdmin
          .from('sports_fixtures')
          .upsert(
            {
              provider_id: pseudoProviderId(m),
              league_id: leagueData.id,
              home_team_id: homeTeam.id,
              away_team_id: awayTeam.id,
              kickoff_at: m.kickoff_at,
              venue: m.venue || null,
              status: 'scheduled',
              score_home: 0,
              score_away: 0,
            },
            { onConflict: 'provider_id' }
          );

        if (fixtureErr) throw fixtureErr;
        insertedCount++;
      } catch (err: any) {
        errors.push(`${m.home_team || '?'} vs ${m.away_team || '?'}: ${err.message}`);
      }
    }

    await supabaseAdmin.from('sports_automation_logs').insert({
      job_type: 'data_feeder',
      status: insertedCount > 0 ? 'success' : 'error',
      message: `Manual feeder complete: ${insertedCount} inserted, ${errors.length} failed.`,
    });

    return NextResponse.json({
      success: true,
      format,
      insertedCount,
      errors,
      parsedMatches: matches,
    });
  } catch (err: any) {
    console.error('[Feeder Error]', err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
