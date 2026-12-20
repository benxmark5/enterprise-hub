import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { assertAdmin } from '@/lib/auth/assert-admin';
import { ai, ANALYSIS_PROMPT } from '@/lib/intelligence/gemini/prompt';

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export async function POST(req: Request) {
  try {
    await assertAdmin();
    const body = await req.json().catch(() => ({}));
    const specificFixtureId = body.fixtureId;

    const now = new Date().toISOString();
    let query = supabaseAdmin
      .from('sports_fixtures')
      .select(`
        id, kickoff_at,
        home_team:sports_teams!home_team_id(name),
        away_team:sports_teams!away_team_id(name),
        sports_ai_analysis!fixture_id(id)
      `)
      .eq('status', 'scheduled')
      .is('sports_ai_analysis', null);

    if (specificFixtureId) {
      // Admin explicitly clicked this one — analyse it regardless of date
      query = query.eq('id', specificFixtureId);
    } else {
      // Batch mode — only upcoming
      query = query.gte('kickoff_at', now).order('kickoff_at', { ascending: true }).limit(2);
    }

    const { data: fixtures, error: fetchErr } = await query;

    if (fetchErr) throw fetchErr;
    if (!fixtures || fixtures.length === 0) {
      return NextResponse.json({ message: 'No pending fixtures found.' }, { status: 404 });
    }

    let processedCount = 0;
    let failedCount = 0;

    for (const fixture of fixtures) {
      const homeTeam = (Array.isArray(fixture.home_team) ? fixture.home_team[0] : fixture.home_team) as { name?: string } | null | undefined;
      const awayTeam = (Array.isArray(fixture.away_team) ? fixture.away_team[0] : fixture.away_team) as { name?: string } | null | undefined;
      const homeName = homeTeam?.name || 'Unknown';
      const awayName = awayTeam?.name || 'Unknown';

      try {
        console.log(`[AI] Analyzing ${homeName} vs ${awayName}...`);
        
        const prompt = ANALYSIS_PROMPT
          .replace('{home_team}', homeName)
          .replace('{away_team}', awayName)
          .replace('{kickoff}', new Date(fixture.kickoff_at).toLocaleString());

        const response = await ai.models.generateContent({
          model: 'gemini-3.8-flash',
          contents: prompt,
          config: { responseMimeType: "application/json" }
        });

        const responseText = response.text;
        if (!responseText) throw new Error('Gemini returned empty response');

        const analysisData = JSON.parse(responseText);

        await supabaseAdmin.from('sports_ai_analysis').insert({
          fixture_id: fixture.id,
          home_prob: analysisData.probabilities.home_win,
          draw_prob: analysisData.probabilities.draw,
          away_prob: analysisData.probabilities.away_win,
          confidence_score: analysisData.confidence_score,
          analysis_text: JSON.stringify(analysisData),
          model_id: 'gemini-3.8-flash',
          risk_factors: analysisData.risk_factors,
        });

        processedCount++;
        if (!specificFixtureId) await sleep(5000);

      } catch (err: unknown) {
        const errorMessage = err instanceof Error ? err.message : String(err);
        console.error(`[AI Error] ${fixture.id}:`, errorMessage);
        failedCount++;
        await supabaseAdmin.from('sports_automation_logs').insert({
          job_type: 'ai_analysis',
          status: 'error',
          message: `Failed ${homeName} vs ${awayName}: ${errorMessage}`,
        });
      }
    }

    await supabaseAdmin.from('sports_automation_logs').insert({
      job_type: 'ai_analysis',
      status: 'success',
      message: `Analysis complete: ${processedCount} analysed, ${failedCount} failed.`,
    });

    return NextResponse.json({ success: true, processed: processedCount, failed: failedCount });

  } catch (err: unknown) {
    console.error('[AI Error]', err);
    const errorMessage = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: errorMessage }, { status: 500 });
  }
}
