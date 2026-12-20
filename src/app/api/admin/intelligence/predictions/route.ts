import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { assertAdmin } from '@/lib/auth/assert-admin';

// GET /api/admin/intelligence/predictions
// Returns all predictions joined with fixture data
export async function GET() {
  try {
    await assertAdmin();
    const { data, error } = await supabaseAdmin
      .from('sports_predictions')
      .select(`
        id, pick_type, pick_value, odds, confidence, note, result,
        created_at, verified_at,
        fixture:sports_fixtures(
          id, kickoff_at, status, score_home, score_away,
          home_team:sports_teams!home_team_id(name),
          away_team:sports_teams!away_team_id(name)
        )
      `)
      .order('created_at', { ascending: false })
      .limit(200);

    if (error) throw error;
    return NextResponse.json({ predictions: data || [] });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 401 });
  }
}

// POST /api/admin/intelligence/predictions
// Body: { fixture_id, pick_type, pick_value, odds?, confidence?, note? }
export async function POST(req: Request) {
  try {
    await assertAdmin();
    const body = await req.json();
    const { fixture_id, pick_type, pick_value, odds, confidence, note } = body;

    if (!fixture_id || !pick_type || !pick_value) {
      return NextResponse.json({ error: 'fixture_id, pick_type and pick_value are required' }, { status: 400 });
    }

    const { data, error } = await supabaseAdmin
      .from('sports_predictions')
      .upsert(
        { fixture_id, pick_type, pick_value, odds: odds ?? null, confidence: confidence ?? null, note: note ?? null },
        { onConflict: 'fixture_id,pick_type' }
      )
      .select()
      .single();

    if (error) throw error;
    return NextResponse.json({ success: true, prediction: data });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

// PATCH /api/admin/intelligence/predictions
// Body: { id, result: 'pending' | 'correct' | 'incorrect' | 'void' }
export async function PATCH(req: Request) {
  try {
    await assertAdmin();
    const { id, result } = await req.json();
    if (!id || !['pending', 'correct', 'incorrect', 'void'].includes(result)) {
      return NextResponse.json({ error: 'Invalid id or result' }, { status: 400 });
    }
    const { error } = await supabaseAdmin
      .from('sports_predictions')
      .update({ result, verified_at: result === 'pending' ? null : new Date().toISOString() })
      .eq('id', id);
    if (error) throw error;
    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
