import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { assertAdmin } from '@/lib/auth/assert-admin';

export async function GET() {
  try {
    await assertAdmin();
    const now = new Date().toISOString();

    const { data: settings } = await supabaseAdmin
      .from('sports_engine_settings')
      .select('*')
      .limit(1)
      .single();

    const { count: totalFixtures } = await supabaseAdmin
      .from('sports_fixtures')
      .select('*', { count: 'exact', head: true })
      .gte('kickoff_at', now);

    const { count: pendingAnalysis } = await supabaseAdmin
      .from('sports_fixtures')
      .select('*', { count: 'exact', head: true })
      .eq('status', 'scheduled')
      .gte('kickoff_at', now);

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
      },
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 401 });
  }
}
