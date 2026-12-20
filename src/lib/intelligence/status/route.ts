import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { assertAdmin } from '@/lib/auth/assert-admin';

export async function GET() {
  try {
    await assertAdmin();

    // 1. Get Engine Settings
    const { data: settings } = await supabaseAdmin
      .from('sports_engine_settings')
      .select('*')
      .limit(1)
      .single();

    // 2. Get Stats (Fixtures, Analyses)
    const { count: totalFixtures } = await supabaseAdmin
      .from('sports_fixtures')
      .select('*', { count: 'exact', head: true });

    const { count: pendingAnalysis } = await supabaseAdmin
      .from('sports_fixtures')
      .select('*', { count: 'exact', head: true })
      .eq('status', 'scheduled')
      .is('id', null) // In a real scenario, you'd join to find missing analyses. For now, we count scheduled.
      // We'll refine this query in Stage 5.

    // 3. API Usage (Last 24h)
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const { count: apiCalls } = await supabaseAdmin
      .from('sports_api_usage')
      .select('*', { count: 'exact', head: true })
      .gte('created_at', yesterday.toISOString());

    return NextResponse.json({
      settings: settings || { status: 'stopped', mode: 'manual' },
      stats: {
        totalFixtures: totalFixtures || 0,
        pendingAnalysis: pendingAnalysis || 0,
        apiCalls: apiCalls || 0,
      }
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 401 });
  }
}